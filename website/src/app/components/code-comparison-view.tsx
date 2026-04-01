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

export function CodeComparisonView({ selectedCourse, selectedAssignment, report }: CodeComparisonViewProps) {
  const [showRealIdentity, setShowRealIdentity] = useState(false);
  const [selectedPairId, setSelectedPairId] = useState<string>('');
  const [selectedMatchedFileIndex, setSelectedMatchedFileIndex] = useState(0);
  const [minimumSimilarity, setMinimumSimilarity] = useState(0);
  const [topN, setTopN] = useState(50);

  useEffect(() => {
    if (!report) return;
    setMinimumSimilarity(0);
    setTopN(50);
    setSelectedPairId('');
    setSelectedMatchedFileIndex(0);
  }, [report?.generated_at]);

  const filteredPairs = useMemo(() => {
    if (!report) return [];
    const thresholded = report.pairs.filter((pair) => pair.similarity >= minimumSimilarity);
    return topN > 0 ? thresholded.slice(0, topN) : thresholded;
  }, [report, minimumSimilarity, topN]);

  const evidenceSummary = useMemo(() => {
    if (!report || report.pairs.length === 0) {
      return { average: 0, highRisk: 0, visible: 0, totalBlocks: 0 };
    }
    const average = report.pairs.reduce((acc, pair) => acc + pair.similarity, 0) / report.pairs.length;
    const highRisk = report.pairs.filter((pair) => pair.similarity >= 60).length;
    const totalBlocks = filteredPairs.reduce((acc, pair) => {
      const pairBlocks = pair.matched_file_pairs.reduce((fileAcc, filePair) => fileAcc + filePair.block_count, 0);
      return acc + pairBlocks;
    }, 0);
    return {
      average,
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

  const selectedFileIntensity = selectedFilePair ? similarityBucket(selectedFilePair.similarity) : 'low';

  const leftBlockMap = selectedFilePair ? toLineBlockMap(selectedFilePair.left.line_block_map) : {};
  const rightBlockMap = selectedFilePair ? toLineBlockMap(selectedFilePair.right.line_block_map) : {};

  const leftPlagiarizedLines = Object.keys(leftBlockMap).map((x) => Number(x));
  const rightPlagiarizedLines = Object.keys(rightBlockMap).map((x) => Number(x));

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
                        setMinimumSimilarity(60);
                        setTopN(50);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#cc0000] text-[#fffdde] font-semibold"
                    >
                      High Risk Only (&gt;=60%)
                    </button>
                    <button
                      onClick={() => {
                        setMinimumSimilarity(60);
                        setTopN(20);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#8f0000] text-[#fffdde] font-semibold"
                    >
                      Top 20 High Risk
                    </button>
                    <button
                      onClick={() => {
                        setMinimumSimilarity(30);
                        setTopN(100);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#b85c00] text-[#fffdde] font-semibold"
                    >
                      Medium+ (&gt;=30%)
                    </button>
                    <button
                      onClick={() => {
                        setMinimumSimilarity(0);
                        setTopN(50);
                      }}
                      className="px-2 py-1 text-xs rounded bg-[#f0edce] border border-[#cc0000] text-[#1a1a1a] font-semibold"
                    >
                      Reset Filters
                    </button>
                  </div>
                  <label className="block text-xs text-[#1a1a1a]/70">
                    Minimum Similarity: {minimumSimilarity}%
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={minimumSimilarity}
                    onChange={(e) => setMinimumSimilarity(Number(e.target.value))}
                    className="w-full"
                  />
                  <label className="block text-xs text-[#1a1a1a]/70">Top N Pairs</label>
                  <select
                    value={topN}
                    onChange={(e) => setTopN(Number(e.target.value))}
                    className="w-full bg-[#f0edce] border border-[#cc0000] rounded px-2 py-1 text-sm"
                  >
                    {[10, 25, 50, 100, 0].map((count) => (
                      <option key={count} value={count}>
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
                    <div className="text-xs text-[#cc0000] font-bold mt-1">{pair.similarity.toFixed(2)}%</div>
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
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Selected Pair:</span>
                  {selectedPair ? (
                    <>
                      <span>
                        {(showRealIdentity ? selectedPair.student_a.real_id : selectedPair.student_a.hash_id)} vs{' '}
                        {(showRealIdentity ? selectedPair.student_b.real_id : selectedPair.student_b.hash_id)}
                      </span>
                      <span className="font-bold">{selectedPair.similarity.toFixed(2)}%</span>
                    </>
                  ) : (
                    <span>None</span>
                  )}
                </div>

                {selectedPair && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm">Matched files:</span>
                    <select
                      className="bg-[#fffdde] text-[#1a1a1a] px-2 py-1 rounded text-sm"
                      value={selectedMatchedFileIndex}
                      onChange={(e) => setSelectedMatchedFileIndex(Number(e.target.value))}
                    >
                      {selectedPair.matched_file_pairs.map((fp, i) => (
                        <option key={`${fp.file_a}-${fp.file_b}-${i}`} value={i}>
                          {fp.file_a}{' <-> '}{fp.file_b} ({fp.similarity.toFixed(2)}%)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="px-4 py-2 bg-[#f0edce] border-b border-[#e8e2b3] text-[#1a1a1a] flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <span>Visible pairs: {evidenceSummary.visible}</span>
                  <span>Class avg: {evidenceSummary.average.toFixed(2)}%</span>
                  <span>High risk ({'>=60%'}): {evidenceSummary.highRisk}</span>
                  <span>Visible matched blocks: {evidenceSummary.totalBlocks}</span>
                </div>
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

              <div className="px-4 py-2 bg-[#fff8d9] border-b border-[#e8e2b3] text-[#1a1a1a] text-xs">
                <div className="flex items-center gap-5 flex-wrap">
                  <span className="font-semibold">Block intensity legend:</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(239, 68, 68, 0.26)' }} />
                    High (&gt;=60%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(245, 158, 11, 0.24)' }} />
                    Medium (&gt;=30%)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-4 h-3 rounded border border-[#1a1a1a]/20" style={{ backgroundColor: 'rgba(59, 130, 246, 0.20)' }} />
                    Low (&lt;30%)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1a1a1a]/70">
                    <span className="w-1 h-3 rounded" style={{ backgroundColor: 'rgb(59, 130, 246)' }} />
                    Thin side stripe = unique matched block id
                  </span>
                </div>
                <div className="mt-1 text-[#1a1a1a]/80">
                  {report.suppress_boilerplate
                    ? `Boilerplate suppression is ON. ${report.boilerplate_ngrams_removed} boilerplate n-grams were excluded, so suppressed boilerplate will not appear as matched color blocks.`
                    : 'Boilerplate suppression is OFF. Shared skeleton/helper code can dominate matches. Upload a boilerplate zip and enable suppression for cleaner plagiarism signals.'}
                </div>
              </div>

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

                  <div className={`h-[34px] px-4 flex items-center justify-center gap-2 text-sm font-semibold ${severityBadge(selectedPair.similarity).className}`}>
                    {severityBadge(selectedPair.similarity).icon}
                    <span>{selectedPair.similarity.toFixed(2)}%</span>
                    <span>{severityBadge(selectedPair.similarity).label}</span>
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
