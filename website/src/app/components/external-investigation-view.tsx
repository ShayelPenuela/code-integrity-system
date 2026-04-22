import { useEffect, useState } from 'react';
import { Play, Upload } from 'lucide-react';
import { HelpButton } from './help-button';
import { ComparisonReport } from '../types/comparison';
import { apiUrl } from '../utils/api';

interface ExternalInvestigationViewProps {
  selectedCourse: string;
  onReportReady: (report: ComparisonReport) => void;
}

const isComparisonReport = (value: unknown): value is ComparisonReport => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { pairs?: unknown; generated_at?: unknown };
  return Array.isArray(candidate.pairs) && typeof candidate.generated_at === 'string';
};

export function ExternalInvestigationView({ selectedCourse, onReportReady }: ExternalInvestigationViewProps) {
  const [assignments, setAssignments] = useState<Array<{ assignment_id: number; assignment_key: string; assignment_name: string }>>([]);
  const [compareAgainstAssignment, setCompareAgainstAssignment] = useState(true);
  const [targetAssignmentKey, setTargetAssignmentKey] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; file: File }>>([]);
  const [boilerplateZip, setBoilerplateZip] = useState<File | null>(null);
  const [assignmentLanguage, setAssignmentLanguage] = useState<'java' | 'c' | 'cpp'>('java');
  const [suppressBoilerplate, setSuppressBoilerplate] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!selectedCourse) return;

    fetch(apiUrl(`/assignments?course_code=${encodeURIComponent(selectedCourse)}`), { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        const normalized = Array.isArray(data) ? data : [];
        setAssignments(normalized);

        if (normalized.length > 0) {
          setTargetAssignmentKey(normalized[0].assignment_key);
        }
      })
      .catch((err) => {
        console.error('Failed to load assignments', err);
      });
  }, [selectedCourse]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files).filter((file) => {
        if (!file.name.endsWith('.zip')) {
          alert(`${file.name} is not a .zip file and will be skipped.`);
          return false;
        }
        return true;
      });

      if (newFiles.length > 0) {
        setUploadedFiles([{ name: newFiles[0].name, file: newFiles[0] }]);
      }
    }
    event.target.value = '';
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  const handleRunExternalComparison = async () => {
    if (uploadedFiles.length !== 1) {
      alert('Please upload exactly one external repository .zip file.');
      return;
    }

    if (compareAgainstAssignment && !targetAssignmentKey.trim()) {
      alert('Please select a target assignment.');
      return;
    }

    if (!compareAgainstAssignment && !assignmentLanguage) {
      alert('Please select a language for the external-only analysis.');
      return;
    }

    setIsRunning(true);

    try {
      const formData = new FormData();
      formData.append('externalRepoZip', uploadedFiles[0].file);
      formData.append('compareAgainstAssignment', String(compareAgainstAssignment));
      formData.append('suppressBoilerplate', String(suppressBoilerplate));

      if (compareAgainstAssignment) {
        formData.append('targetAssignmentKey', targetAssignmentKey.trim());
      } else {
        formData.append('assignmentLanguage', assignmentLanguage);
      }

      if (suppressBoilerplate && boilerplateZip) {
        formData.append('boilerplateZip', boilerplateZip);
      }

      const response = await fetch(apiUrl('/external-comparison-report'), {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      const result: ComparisonReport | { error?: string } = await response.json();

      if (!response.ok) {
        throw new Error((result as { error?: string }).error || 'External comparison failed');
      }

      if (!isComparisonReport(result)) {
        alert('External investigation finished but no valid report was returned.');
        return;
      }

      onReportReady(result);
      alert('External comparison report generated. Opening Code Comparison view.');
    } catch (error) {
      console.error(error);
      alert('External comparison failed. Please try again.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="size-full bg-[#cc0000] p-6 overflow-auto relative">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-[#fffdde] mb-6">External Investigation - {selectedCourse}</h2>

        <div className="bg-[#fffdde] rounded-lg p-8 space-y-8">
          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Investigation Mode</h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              Compare an external repository against the current assignment, or analyze the external repository by itself.
            </p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={compareAgainstAssignment}
                onChange={(e) => setCompareAgainstAssignment(e.target.checked)}
                className="w-5 h-5 text-[#cc0000] border-[#cc0000]"
              />
              <span className="text-[#1a1a1a] font-medium">Compare against current assignment</span>
            </label>
          </div>

          {compareAgainstAssignment ? (
            <div>
              <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Select Target Assignment</h3>
              <p className="text-[#1a1a1a]/70 mb-4">The external repository will be compared against every submission in this assignment.</p>
              <select
                value={targetAssignmentKey}
                onChange={(e) => setTargetAssignmentKey(e.target.value)}
                className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg bg-[#fffdde] text-[#1a1a1a]"
              >
                {assignments.map((assignment) => (
                  <option key={assignment.assignment_id} value={assignment.assignment_key}>
                    {assignment.assignment_name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">External-Only Language</h3>
              <p className="text-[#1a1a1a]/70 mb-4">Pick the language for the external repository before running the analysis.</p>
              <div className="flex gap-6 flex-wrap">
                {[
                  { id: 'java', label: 'Java (.java)' },
                  { id: 'c', label: 'C (.c/.h)' },
                  { id: 'cpp', label: 'C++ (.cpp/.hpp/.h)' },
                ].map((option) => (
                  <label key={option.id} className="flex items-center gap-2 cursor-pointer text-[#1a1a1a]">
                    <input
                      type="radio"
                      name="external-assignment-language"
                      value={option.id}
                      checked={assignmentLanguage === option.id}
                      onChange={() => setAssignmentLanguage(option.id as 'java' | 'c' | 'cpp')}
                      className="w-5 h-5 text-[#cc0000] border-[#cc0000]"
                    />
                    <span className="font-medium">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Upload External Repository ZIP</h3>
            <p className="text-[#1a1a1a]/70 mb-4">Upload one outer .zip file that contains one .zip per student submission.</p>

            <div className="mb-4">
              <label
                htmlFor="external-file-upload"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[#cc0000] rounded-lg cursor-pointer bg-[#f0edce] hover:bg-[#e0ddbe] transition-colors"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload size={32} className="text-[#cc0000] mb-2" />
                  <p className="text-[#1a1a1a] font-semibold mb-1">Click to upload external repository .zip</p>
                  <p className="text-[#1a1a1a]/60 text-sm">One file only. It should contain student zip submissions.</p>
                </div>
                <input id="external-file-upload" type="file" accept=".zip" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-[#1a1a1a] mb-2">Uploaded External Repository ZIP:</h4>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-[#f0edce] rounded-lg p-3">
                    <span className="text-[#1a1a1a] font-medium">{file.name}</span>
                    <button onClick={() => handleRemoveFile(index)} className="p-1 hover:bg-[#e0ddbe] rounded transition-colors" title="Remove">
                      <span className="text-[#cc0000] text-lg font-bold">×</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploadedFiles.length === 0 && <p className="text-[#1a1a1a]/50 italic">No external repository zip uploaded yet.</p>}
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
              htmlFor="external-boilerplate-upload"
              className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg transition-colors ${
                suppressBoilerplate
                  ? 'border-[#cc0000] bg-[#f0edce] hover:bg-[#e0ddbe] cursor-pointer'
                  : 'border-[#999] bg-[#f7f5e5] opacity-70 cursor-not-allowed'
              }`}
            >
              <div className="flex flex-col items-center justify-center">
                <Upload size={28} className="text-[#cc0000] mb-2" />
                <p className="text-[#1a1a1a] font-semibold">Upload starter code .zip (optional)</p>
                <p className="text-[#1a1a1a]/60 text-sm">Use this when you want to remove boilerplate from the report.</p>
              </div>
              <input
                id="external-boilerplate-upload"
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
            onClick={handleRunExternalComparison}
            disabled={isRunning}
            className="w-full bg-[#cc0000] text-[#fffdde] py-4 rounded-lg font-semibold text-xl hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {isRunning ? (
              <>
                <div className="w-5 h-5 border-2 border-[#fffdde] border-t-transparent rounded-full animate-spin" />
                Running External Investigation...
              </>
            ) : (
              <>
                <Play size={24} />
                Run External Investigation
              </>
            )}
          </button>
        </div>
      </div>

      <HelpButton
        title="External Investigation Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              This mode can compare an external repository against the current assignment or analyze the external repository by itself.
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Compare Against Assignment</h3>
                <p>Use the assignment as the baseline when you want cross-checking against your class submissions.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">External Only</h3>
                <p>Use this mode when you only need similarity inside the uploaded external repository.</p>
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