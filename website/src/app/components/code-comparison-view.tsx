import { useEffect, useMemo, useState } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { CodeEditor } from '@/app/components/code-editor';
import { HelpButton } from './help-button';
import { AlertTriangle, CheckCircle, Eye, EyeOff, Info } from 'lucide-react';
import { ComparisonPair, ComparisonReport, MatchedFilePair } from '@/app/types/comparison';

interface CodeComparisonViewProps {
  selectedCourse: string;
  selectedAssignment: string;
  report: ComparisonReport | null;
}

const severityBadge = (score: number) => {
  if (score >= 60) {
    return {
      icon: <AlertTriangle size={16} />,
      label: 'HIGH SIMILARITY',
      className: 'bg-red-700 text-white',
    };
  }
  if (score >= 30) {
    return {
      icon: <Info size={16} />,
      label: 'MEDIUM SIMILARITY',
      className: 'bg-yellow-600 text-white',
    };
  }
  return {
    icon: <CheckCircle size={16} />,
    label: 'LOW SIMILARITY',
    className: 'bg-blue-700 text-white',
  };
};

const toLineBlockMap = (raw: Record<string, number>) => {
  const map: Record<number, number> = {};
  Object.entries(raw || {}).forEach(([line, blockId]) => {
    const ln = Number(line);
    if (!Number.isNaN(ln)) {
      map[ln] = blockId;
    }
  });
  return map;
};

const similarityBucket = (score: number): 'high' | 'medium' | 'low' => {
  if (score >= 60) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
};

const riskScore = (score: { risk_score?: number; similarity: number }) => score.risk_score ?? score.similarity;

const csvEscape = (value: string | number) => {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const scoreInterpretation = (risk: number) => {
  if (risk >= 85) {
    return {
      label: 'High-confidence match',
      detail: 'Multiple signals are aligned. This is the kind of result a TA should review first.',
    };
  }
  if (risk >= 70) {
    return {
      label: 'Strong match',
      detail: 'The code looks substantially related, with more than one signal supporting the match.',
    };
  }
  if (risk >= 50) {
    return {
      label: 'Moderate risk',
      detail: 'There is meaningful overlap, but the evidence is mixed and should be read with context.',
    };
  }
  if (risk >= 30) {
    return {
      label: 'Low-to-moderate risk',
      detail: 'Some shared structure exists, but this may still be normal template or helper reuse.',
    };
  }
  return {
    label: 'Low risk',
    detail: 'The overlap looks limited and is less likely to indicate copying on its own.',
  };
};

const explainSignalMix = (pair: { similarity: number; fingerprint_similarity: number; risk_breakdown?: { similarity_component: number; fingerprint_component: number; structure_component: number } }) => {
  const components = [
    { name: 'SIM', value: pair.similarity },
    { name: 'FP', value: pair.fingerprint_similarity },
    { name: 'STRUCT', value: pair.risk_breakdown?.structure_component ?? 0 },
  ];
  const strongest = components.reduce((best, current) => (current.value > best.value ? current : best), components[0]);
  return strongest.name;
};

export function CodeComparisonView({ selectedCourse, selectedAssignment, report }: CodeComparisonViewProps) {
  const [showRealIdentity, setShowRealIdentity] = useState(false);
  const [showScoreReport, setShowScoreReport] = useState(false);
  const [selectedPairId, setSelectedPairId] = useState<string>('');
  const [selectedMatchedFileIndex, setSelectedMatchedFileIndex] = useState(0);
  const [minimumRiskScore, setMinimumRiskScore] = useState(0);
  const [topN, setTopN] = useState(50);

  useEffect(() => {
    if (!report) return;
    setMinimumRiskScore(0);
    setTopN(50);
    setSelectedPairId('');
    setSelectedMatchedFileIndex(0);
    setShowScoreReport(false);
  }, [report?.generated_at]);

  const filteredPairs = useMemo(() => {
    if (!report) return [];
    const thresholded = report.pairs.filter((pair) => riskScore(pair) >= minimumRiskScore);
    return topN > 0 ? thresholded.slice(0, topN) : thresholded;
  }, [report, minimumRiskScore, topN]);

  const evidenceSummary = useMemo(() => {
    if (!report || report.pairs.length === 0) {
      return { averageRisk: 0, highRisk: 0, visible: 0, totalBlocks: 0 };
    }
    const averageRisk = report.pairs.reduce((acc, pair) => acc + riskScore(pair), 0) / report.pairs.length;
    const highRisk = report.pairs.filter((pair) => riskScore(pair) >= 60).length;
    const totalBlocks = filteredPairs.reduce((acc, pair) => {
      const pairBlocks = pair.matched_file_pairs.reduce((fileAcc, filePair) => fileAcc + filePair.block_count, 0);
      return acc + pairBlocks;
    }, 0);
    return {
      averageRisk,
      highRisk,
      visible: filteredPairs.length,
      totalBlocks,
    };
  }, [report, filteredPairs]);

  useEffect(() => {
    if (!report || filteredPairs.length === 0) {
      setSelectedPairId('');
      setSelectedMatchedFileIndex(0);
      return;
    }
    if (!filteredPairs.some((pair) => pair.pair_id === selectedPairId)) {
      setSelectedPairId(filteredPairs[0].pair_id);
      setSelectedMatchedFileIndex(0);
    }
  }, [report, filteredPairs, selectedPairId]);

  useEffect(() => {
    setSelectedMatchedFileIndex(0);
  }, [selectedPairId]);

  const selectedPair: ComparisonPair | null = useMemo(() => {
    if (filteredPairs.length === 0) return null;
    return filteredPairs.find((p) => p.pair_id === selectedPairId) || filteredPairs[0] || null;
  }, [filteredPairs, selectedPairId]);

  const selectedFilePair: MatchedFilePair | null = useMemo(() => {
    if (!selectedPair || selectedPair.matched_file_pairs.length === 0) return null;
    return selectedPair.matched_file_pairs[selectedMatchedFileIndex] || selectedPair.matched_file_pairs[0];
  }, [selectedPair, selectedMatchedFileIndex]);

  const selectedFileIntensity = selectedFilePair ? similarityBucket(riskScore(selectedFilePair)) : 'low';
  const selectedPairInterpretation = selectedPair ? scoreInterpretation(selectedPair.risk_score) : null;
  const selectedFileInterpretation = selectedFilePair ? scoreInterpretation(selectedFilePair.risk_score) : null;

  const leftBlockMap = selectedFilePair ? toLineBlockMap(selectedFilePair.left.line_block_map) : {};
  const rightBlockMap = selectedFilePair ? toLineBlockMap(selectedFilePair.right.line_block_map) : {};

  const leftPlagiarizedLines = Object.keys(leftBlockMap).map((x) => Number(x));
  const rightPlagiarizedLines = Object.keys(rightBlockMap).map((x) => Number(x));

  const downloadComparisonCsv = () => {
    if (!report || report.pairs.length === 0) {
      return;
    }

    const header = [
      'rank',
      'student_a',
      'student_b',
      'overall_score_percent',
      'top_file_a',
      'top_file_b',
      'top_file_score_percent',
      'matched_blocks',
      'interpretation',
    ];

    const rows = report.pairs.map((pair, index) => {
      const topFile = pair.matched_file_pairs[0];
      return [
        index + 1,
        pair.student_a.real_id || pair.student_a.hash_id,
        pair.student_b.real_id || pair.student_b.hash_id,
        riskScore(pair).toFixed(2),
        topFile?.file_a || '',
        topFile?.file_b || '',
        topFile ? riskScore(topFile).toFixed(2) : '',
        topFile?.block_count ?? 0,
        scoreInterpretation(riskScore(pair)).label,
      ];
    });

    const csv = [
      header.map(csvEscape).join(','),
      ...rows.map((row) => row.map(csvEscape).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const safeAssignment = (report.assignment_key || `${selectedCourse}_${selectedAssignment}`).replace(/[^a-zA-Z0-9_-]+/g, '_');
    anchor.href = url;
    anchor.download = `${safeAssignment}_comparison_summary.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const downloadDetailedCsv = () => {
    if (!report || report.pairs.length === 0) {
      return;
    }

    const header = [
      'pair_rank',
      'file_rank_within_pair',
      'student_a',
      'student_b',
      'pair_overall_score_percent',
      'file_a',
      'file_b',
      'file_score_percent',
      'matched_blocks',
      'text_overlap_component',
      'pattern_overlap_component',
      'block_overlap_component',
      'block_signal',
      'interpretation',
    ];

    const rows: Array<Array<string | number>> = [];
    report.pairs.forEach((pair, pairIndex) => {
      pair.matched_file_pairs.forEach((filePair, fileIndex) => {
        rows.push([
          pairIndex + 1,
          fileIndex + 1,
          pair.student_a.real_id || pair.student_a.hash_id,
          pair.student_b.real_id || pair.student_b.hash_id,
          riskScore(pair).toFixed(2),
          filePair.file_a,
          filePair.file_b,
          riskScore(filePair).toFixed(2),
          filePair.block_count,
          filePair.risk_breakdown.similarity_component.toFixed(2),
          filePair.risk_breakdown.fingerprint_component.toFixed(2),
          filePair.risk_breakdown.structure_component.toFixed(2),
          filePair.risk_breakdown.structure_signal.toFixed(2),
          scoreInterpretation(riskScore(filePair)).label,
        ]);
      });
    });

    const csv = [
      header.map(csvEscape).join(','),
      ...rows.map((row) => row.map(csvEscape).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const safeAssignment = (report.assignment_key || `${selectedCourse}_${selectedAssignment}`).replace(/[^a-zA-Z0-9_-]+/g, '_');
    anchor.href = url;
    anchor.download = `${safeAssignment}_comparison_detailed.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  if (!report) {
    return (
      <div className="size-full bg-[#cc0000] p-6">
        <div className="max-w-5xl mx-auto bg-[#fffdde] rounded-lg p-8 text-[#1a1a1a]">
          <h2 className="text-3xl font-bold mb-4">Code Comparison</h2>
          <p className="text-lg mb-2">No generated report yet.</p>
          <p className="text-[#1a1a1a]/70">
            Go to Plagiarism Detection, upload one assignment repository zip, choose assignment language, then click Start Plagiarism Detection.
          </p>
        </div>
      </div>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="size-full bg-[#cc0000] relative">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={25} minSize={18} maxSize={35}>
            <div className="h-full bg-[#fffdde] border-r border-[#ee2222] flex flex-col">
              <div className="px-4 py-3 border-b border-[#f0edce]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-[#1a1a1a]">Ranked Pairs</h3>
                  <button
                    onClick={() => setShowRealIdentity((s) => !s)}
                    className="text-xs px-2 py-1 rounded bg-[#cc0000] text-[#fffdde] flex items-center gap-1"
                  >
                    {showRealIdentity ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showRealIdentity ? 'Hide Names' : 'Reveal Names'}
                  </button>
                </div>
                <p className="text-xs text-[#1a1a1a]/60">
                  {selectedCourse} - Assignment {selectedAssignment} | Language: {report.assignment_language.toUpperCase()}
                </p>
                <p className="text-xs text-[#1a1a1a]/60">
                  Students: {report.total_students} | Pairs: {report.pairs.length}
                </p>
                <div className="mt-3 space-y-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setMinimumRiskScore(60);
                        setTopN(50);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#cc0000] text-[#fffdde] font-semibold"
                    >
                      High Risk Only (&gt;=60)
                    </button>
                    <button
                      onClick={() => {
                        setMinimumRiskScore(60);
                        setTopN(20);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#8f0000] text-[#fffdde] font-semibold"
                    >
                      Top 20 High Risk
                    </button>
                    <button
                      onClick={() => {
                        setMinimumRiskScore(30);
                        setTopN(100);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#b85c00] text-[#fffdde] font-semibold"
                    >
                      Medium+ (&gt;=30)
                    </button>
                    <button
                      onClick={() => {
                        setMinimumRiskScore(0);
                        setTopN(50);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a] font-semibold"
                    >
                      Reset Filters
                    </button>
                  </div>
                  <label className="block text-xs text-[#1a1a1a]/70">
                    Minimum score: {minimumRiskScore}%
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={minimumRiskScore}
                    onChange={(e) => setMinimumRiskScore(Number(e.target.value))}
                    className="w-full"
                  />
                  <label className="block text-xs text-[#1a1a1a]/70">Top N Pairs</label>
                  <select
                    value={topN}
                    onChange={(e) => setTopN(Number(e.target.value))}
                    className="w-full bg-[#fffdde] border border-[#cc0000] rounded px-2 py-1 text-sm text-[#1a1a1a]"
                  >
                    {[10, 25, 50, 100, 0].map((count) => (
                      <option
                        key={count}
                        value={count}
                        style={{ backgroundColor: '#fffdde', color: '#1a1a1a' }}
                      >
                        {count === 0 ? 'All' : count}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-auto">
                {filteredPairs.map((pair, idx) => (
                  <button
                    key={pair.pair_id}
                    onClick={() => {
                      setSelectedPairId(pair.pair_id);
                      setSelectedMatchedFileIndex(0);
                    }}
                    className={`w-full text-left px-3 py-2 border-b border-[#f0edce] hover:bg-[#f0edce] ${
                      selectedPair?.pair_id === pair.pair_id ? 'bg-[#f0edce]' : ''
                    }`}
                  >
                    <div className="text-xs text-[#1a1a1a]/60">#{idx + 1}</div>
                    <div className="font-semibold text-[#1a1a1a] text-sm leading-tight">
                      {(showRealIdentity ? pair.student_a.real_id : pair.student_a.hash_id)} vs{' '}
                      {(showRealIdentity ? pair.student_b.real_id : pair.student_b.hash_id)}
                    </div>
                    <div className="text-xs text-[#cc0000] font-bold mt-1">Overall score: {riskScore(pair).toFixed(2)}%</div>
                    <div className="text-[11px] text-[#1a1a1a]/70">{scoreInterpretation(riskScore(pair)).label}</div>
                  </button>
                ))}
                {filteredPairs.length === 0 && (
                  <div className="p-4 text-sm text-[#1a1a1a]/70">No pairs match current filter settings.</div>
                )}
              </div>
            </div>
          </Panel>

          <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />

          <Panel defaultSize={75} minSize={60}>
            <div className="h-full flex flex-col">
              <div className="px-4 py-2 bg-[#ee2222] border-b border-[#dd1111] text-[#fffdde] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">Selected Pair:</span>
                  {selectedPair ? (
                    <>
                      <span className="px-2 py-1 rounded-full bg-[#fffdde]/15 text-[#fffdde]">
                        {(showRealIdentity ? selectedPair.student_a.real_id : selectedPair.student_a.hash_id)} vs{' '}
                        {(showRealIdentity ? selectedPair.student_b.real_id : selectedPair.student_b.hash_id)}
                      </span>
                      <span className="px-2 py-1 rounded-full bg-[#fffdde] text-[#1a1a1a] font-bold">
                        Overall score {riskScore(selectedPair).toFixed(2)}%
                      </span>
                    </>
                  ) : (
                    <span>None</span>
                  )}
                </div>

                {selectedPair && (
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-full bg-[#fffdde]/20 text-[#fffdde] text-sm">Matched files</span>
                    <select
                      className="bg-[#fffdde] text-[#1a1a1a] px-2 py-1 rounded text-sm"
                      value={selectedMatchedFileIndex}
                      onChange={(e) => setSelectedMatchedFileIndex(Number(e.target.value))}
                    >
                      {selectedPair.matched_file_pairs.map((fp, i) => (
                        <option key={`${fp.file_a}-${fp.file_b}-${i}`} value={i}>
                          {fp.file_a}{' <-> '}{fp.file_b} (Overall score {riskScore(fp).toFixed(2)}%)
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => setShowScoreReport((s) => !s)}
                      className="px-2 py-1 rounded-full bg-[#fffdde] text-[#1a1a1a] text-xs font-semibold"
                    >
                      {showScoreReport ? 'Hide score report' : 'Show score report'}
                    </button>
                  </div>
                )}
              </div>

              {showScoreReport && selectedFilePair && (
                <div className="px-4 py-2 bg-[#fff8d9] border-b border-[#e8e2b3] text-[#1a1a1a] text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">Why this overall score:</span>
                    <span className="px-2 py-1 rounded-full bg-[#cc0000] text-[#fffdde] font-semibold">
                      Overall score {selectedFilePair.risk_score.toFixed(2)}%
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Text overlap {selectedFilePair.risk_breakdown.similarity_component.toFixed(2)}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Pattern overlap {selectedFilePair.risk_breakdown.fingerprint_component.toFixed(2)}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Block overlap {selectedFilePair.risk_breakdown.structure_component.toFixed(2)}
                    </span>
                    <span className="text-[#1a1a1a]/70">
                      block signal {selectedFilePair.risk_breakdown.structure_signal.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 text-[#1a1a1a]/80">
                    <span className="font-semibold">In simple terms:</span>{' '}
                    {selectedFileInterpretation?.label}. {selectedFileInterpretation?.detail}
                  </div>
                </div>
              )}

              <div className="px-4 py-2 bg-[#f0edce] border-b border-[#e8e2b3] text-[#1a1a1a] flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <span>Visible pairs: {evidenceSummary.visible}</span>
                  <span>Class avg score: {evidenceSummary.averageRisk.toFixed(2)}%</span>
                  <span>High risk ({'>=60'}): {evidenceSummary.highRisk}</span>
                  <span>Visible matched blocks: {evidenceSummary.totalBlocks}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={downloadComparisonCsv}
                    className="px-3 py-1 rounded bg-[#8f0000] text-[#fffdde] font-semibold"
                  >
                    Download Summary CSV
                  </button>
                  <button
                    onClick={downloadDetailedCsv}
                    className="px-3 py-1 rounded bg-[#6b0000] text-[#fffdde] font-semibold"
                  >
                    Download Detailed CSV
                  </button>
                  {report.assignment_key && (
                    <a
                      href={`http://localhost:5000/export-repository?assignmentKey=${encodeURIComponent(report.assignment_key)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 rounded bg-[#cc0000] text-[#fffdde] font-semibold"
                    >
                      Export Repository
                    </a>
                  )}
                </div>
              </div>

              <div className="px-4 py-2 bg-[#fff8d9] border-b border-[#e8e2b3] text-[#1a1a1a] text-xs">
                <div className="flex items-center gap-5 flex-wrap">
                  <span className="font-semibold">Color guide:</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(239, 68, 68, 0.26)' }} />
                    More concerning
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(245, 158, 11, 0.24)' }} />
                    Mixed evidence
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(59, 130, 246, 0.20)' }} />
                    Less concerning
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1a1a1a]/70">
                    <span className="w-1 h-3 rounded" style={{ backgroundColor: 'rgb(59, 130, 246)' }} />
                    Thin side stripe = one matched chunk of code
                  </span>
                </div>
                <div className="mt-1 text-[#1a1a1a]/80">
                  {report.suppress_boilerplate
                    ? `Boilerplate suppression is ON. ${report.boilerplate_ngrams_removed} boilerplate n-grams were excluded, so suppressed boilerplate will not appear as matched color blocks.`
                    : 'Boilerplate suppression is OFF. Shared skeleton/helper code can dominate matches. Upload a boilerplate zip and enable suppression for cleaner plagiarism signals.'}
                </div>
                <div className="mt-1 text-[#1a1a1a]/70">
                  The overall score combines copied text, repeated code patterns, and how many code chunks line up.
                </div>
              </div>

              {showScoreReport && selectedPair && (
                <div className="px-4 py-2 bg-[#fff8d9] border-b border-[#e8e2b3] text-[#1a1a1a] text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">Why this pair scores high:</span>
                    <span className="px-2 py-1 rounded-full bg-[#cc0000] text-[#fffdde] font-semibold">
                      Overall score {selectedPair.risk_score.toFixed(2)}%
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Text overlap {selectedPair.risk_breakdown.similarity_component.toFixed(2)}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Pattern overlap {selectedPair.risk_breakdown.fingerprint_component.toFixed(2)}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a]">
                      Block overlap {selectedPair.risk_breakdown.structure_component.toFixed(2)}
                    </span>
                    <span className="text-[#1a1a1a]/70">
                      block signal {selectedPair.risk_breakdown.structure_signal.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 text-[#1a1a1a]/80">
                    <span className="font-semibold">In simple terms:</span>{' '}
                    {selectedPairInterpretation?.label}. {selectedPairInterpretation?.detail}
                  </div>
                </div>
              )}

              {selectedPair && selectedFilePair ? (
                <>
                  <PanelGroup direction="horizontal" className="flex-1">
                    <Panel defaultSize={50} minSize={30}>
                      <CodeEditor
                        key={`left-${selectedPair.pair_id}-${selectedMatchedFileIndex}-${selectedFilePair.file_a}`}
                        fileName={selectedFilePair.file_a}
                        contentOverride={selectedFilePair.left.content}
                        readOnly
                        plagiarizedLines={leftPlagiarizedLines}
                        blockHighlights={leftBlockMap}
                        matchIntensity={selectedFileIntensity}
                        assignmentDropdown={<span className="text-[#fffdde]">{selectedFilePair.file_a}</span>}
                      />
                    </Panel>
                    <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />
                    <Panel defaultSize={50} minSize={30}>
                      <CodeEditor
                        key={`right-${selectedPair.pair_id}-${selectedMatchedFileIndex}-${selectedFilePair.file_b}`}
                        fileName={selectedFilePair.file_b}
                        contentOverride={selectedFilePair.right.content}
                        readOnly
                        plagiarizedLines={rightPlagiarizedLines}
                        blockHighlights={rightBlockMap}
                        matchIntensity={selectedFileIntensity}
                        assignmentDropdown={<span className="text-[#fffdde]">{selectedFilePair.file_b}</span>}
                      />
                    </Panel>
                  </PanelGroup>

                  <div className={`h-[34px] px-4 flex items-center justify-center gap-2 text-sm font-semibold ${severityBadge(riskScore(selectedPair)).className}`}>
                    {severityBadge(riskScore(selectedPair)).icon}
                    <span>Overall score {riskScore(selectedPair).toFixed(2)}%</span>
                    <span>{severityBadge(riskScore(selectedPair)).label}</span>
                    <span>| Blocks: {selectedFilePair.block_count}</span>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-[#fffdde] text-[#1a1a1a]/60">
                  No matched file pairs for selected students.
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>

        <HelpButton
          title="Code Comparison Help"
          content={
            <div className="space-y-3">
              <p>This view lists student pairs in descending order of similarity. Click a pair to open side-by-side code.</p>
              <p>The left panel defaults to hashed identities. Use Reveal Names to show student identifiers for professor review.</p>
              <p>Different colored blocks represent different matched regions. Same block color on both sides means the same match region.</p>
              <p>Use the matched files dropdown to switch between best-matching file pairs within the selected student pair.</p>
            </div>
          }
        />
      </div>
    </DndProvider>
  );
}
