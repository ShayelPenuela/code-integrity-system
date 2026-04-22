import { useEffect, useState } from 'react';
import { Play, Upload } from 'lucide-react';
import { HelpButton } from './help-button';
import { ComparisonReport } from '../types/comparison';
import { apiUrl } from '../utils/api';

interface PlagiarismViewProps {
  selectedCourse: string;
  selectedAssignment: string;
  onReportReady: (report: ComparisonReport) => void;
}

const isComparisonReport = (value: unknown): value is ComparisonReport => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { pairs?: unknown; generated_at?: unknown };
  return Array.isArray(candidate.pairs) && typeof candidate.generated_at === 'string';
};

export function PlagiarismView({ selectedCourse, selectedAssignment, onReportReady }: PlagiarismViewProps) {
  const [assignments, setAssignments] = useState<Array<{ assignment_id: number; assignment_key: string; assignment_name: string }>>([]);
  const [assignmentKey, setAssignmentKey] = useState('');
  const [suppressBoilerplate, setSuppressBoilerplate] = useState(false);
  const [boilerplateZip, setBoilerplateZip] = useState<File | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!selectedCourse) return;

    const loadAssignments = async () => {
      try {
        const res = await fetch(
          apiUrl(`/assignments?course_code=${encodeURIComponent(selectedCourse)}`),
          { credentials: 'include' }
        );

        const data = await res.json();

        // ✅ handle BOTH formats: array OR {assignments: []}
        const normalized = Array.isArray(data)
          ? data
          : data.assignments ?? [];

        setAssignments(normalized);

        // reset selection when course changes
        if (normalized.length === 0) {
          setAssignmentKey('');
          return;
        }

        const match = normalized.find(
          (a: { assignment_key: string }) =>
            a.assignment_key === selectedAssignment
        );

        setAssignmentKey(match?.assignment_key ?? normalized[0].assignment_key);
      } catch (err) {
        console.error('Failed to load assignments', err);
        setAssignments([]);
        setAssignmentKey('');
      }
    };

  loadAssignments();
}, [selectedCourse, selectedAssignment]);

  const handleStartComparison = async () => {
    if (!assignmentKey.trim()) {
      alert('Please provide an assignment key.');
      return;
    }

    setIsRunning(true);

    try {
      const formData = new FormData();
      formData.append('assignmentKey', assignmentKey.trim());
      formData.append('suppressBoilerplate', String(suppressBoilerplate));

      if (suppressBoilerplate && boilerplateZip) {
        formData.append('boilerplateZip', boilerplateZip);
      }

      const response = await fetch(apiUrl('/comparison-report'), {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const result: ComparisonReport | { error?: string; failed_count?: number; failed_submissions?: Array<{ reason?: string }> } = await response.json();

      if (!response.ok) {
        throw new Error((result as { error?: string }).error || 'Comparison failed');
      }

      if (!isComparisonReport(result)) {
        const fallback = result as { failed_count?: number; failed_submissions?: Array<{ reason?: string }> };
        const reasons = (fallback.failed_submissions || [])
          .map((item) => item.reason)
          .filter(Boolean)
          .slice(0, 3)
          .join('\n- ');
        const detail = reasons ? `\nTop failure reasons:\n- ${reasons}` : '';
        alert(`Comparison finished but no report was returned.${detail}`);
        return;
      }

      onReportReady(result);
      alert('Report generated. Opening Code Comparison view.');
    } catch (error) {
      console.error(error);
      alert('Comparison failed. Please try again.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="size-full bg-[#cc0000] p-6 overflow-auto relative">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-[#fffdde] mb-6">Plagiarism Detection - {selectedCourse}</h2>

        <div className="bg-[#fffdde] rounded-lg p-8 space-y-8">
          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Select Current Assignment</h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              The selected assignment controls the stored submissions and its language is resolved automatically.
            </p>
            <select
              value={assignmentKey}
              onChange={(e) => setAssignmentKey(e.target.value)}
              className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg bg-[#fffdde] text-[#1a1a1a]"
            >
              {assignments.map((assignment) => (
                <option key={assignment.assignment_id} value={assignment.assignment_key}>
                  {assignment.assignment_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Repository Download</h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              Use the selected assignment key to download the uploaded repository ZIP when you need a local copy.
            </p>
            <div className="flex gap-3 items-center">
              <input
                value={assignmentKey}
                onChange={(e) => setAssignmentKey(e.target.value)}
                placeholder="Example: CS103-A4"
                className="flex-1 px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg bg-[#fffdde] text-[#1a1a1a]"
              />
              <a
                href={apiUrl(`/export-repository?assignmentKey=${encodeURIComponent(assignmentKey.trim())}`)}
                target="_blank"
                rel="noreferrer"
                className={`px-4 py-3 rounded-lg font-semibold ${
                  assignmentKey.trim()
                    ? 'bg-[#cc0000] text-[#fffdde] hover:bg-[#dd1111]'
                    : 'bg-[#b97c7c] text-[#fffdde] pointer-events-none'
                }`}
              >
                Download ZIP
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Starter Code Filter (Optional)</h3>
            <label className="flex items-center gap-3 cursor-pointer mb-4">
              <input
                type="checkbox"
                checked={suppressBoilerplate}
                onChange={(e) => setSuppressBoilerplate(e.target.checked)}
                className="w-5 h-5 text-[#cc0000] border-[#cc0000]"
              />
              <span className="text-[#1a1a1a] font-medium">Ignore starter/template code when calculating similarity</span>
            </label>

            <label
              htmlFor="boilerplate-upload"
              className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg transition-colors ${
                suppressBoilerplate
                  ? 'border-[#cc0000] bg-[#f0edce] hover:bg-[#e0ddbe] cursor-pointer'
                  : 'border-[#999] bg-[#f7f5e5] opacity-70 cursor-not-allowed'
              }`}
            >
              <div className="flex flex-col items-center justify-center">
                <Upload size={32} className="text-[#cc0000] mb-2" />
                <p className="text-[#1a1a1a] font-semibold">Upload starter code .zip (optional)</p>
                <p className="text-[#1a1a1a]/60 text-sm">Include the files students were given as starter/template code.</p>
              </div>
              <input
                id="boilerplate-upload"
                type="file"
                accept=".zip"
                disabled={!suppressBoilerplate}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setBoilerplateZip(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {boilerplateZip && <p className="text-[#1a1a1a]/80 mt-2 text-sm">Starter code selected: {boilerplateZip.name}</p>}
          </div>

          <button
            onClick={handleStartComparison}
            disabled={isRunning}
            className="w-full bg-[#cc0000] text-[#fffdde] py-4 rounded-lg font-semibold text-xl hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {isRunning ? (
              <>
                <div className="w-5 h-5 border-2 border-[#fffdde] border-t-transparent rounded-full animate-spin" />
                Running Comparison...
              </>
            ) : (
              <>
                <Play size={24} />
                Run Plagiarism Detection
              </>
            )}
          </button>
        </div>
      </div>

      <HelpButton
        title="Plagiarism Detection Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              This view checks the selected assignment against the submissions already stored in the database.
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Current Assignment</h3>
                <p>Select the assignment to analyze. The backend uses the assignment record to infer the language.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Starter Code</h3>
                <p>Optionally upload boilerplate to reduce template-code noise in the report.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}