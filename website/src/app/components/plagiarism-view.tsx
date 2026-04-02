import { useEffect, useState } from 'react';
import { Play, Upload, X } from 'lucide-react';
import { HelpButton } from './help-button';
import { ComparisonReport } from '@/app/types/comparison';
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
  const [assignments, setAssignments] = useState<{assignment_id: number;assignment_key: string;assignment_name: string;}[]>([]);
  const [useStoredSubmissions, setUseStoredSubmissions] = useState(true);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; file: File }>>([]);
  const [boilerplateZip, setBoilerplateZip] = useState<File | null>(null);
  const [assignmentLanguage, setAssignmentLanguage] = useState<'java' | 'c' | 'cpp'>('java');
  const [assignmentKey, setAssignmentKey] = useState('');
  const [suppressBoilerplate, setSuppressBoilerplate] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // const handleAssignmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   const selectedKey = e.target.value;
  //   setAssignmentKey(selectedKey);
  // };

  useEffect(() => {
    if (!selectedCourse) return;

    fetch(apiUrl(`/assignments?course_id=${encodeURIComponent(selectedCourse)}`))
    
      .then(res => res.json())
      .then(data => {
        setAssignments(data);

        if (data.length > 0) {
          setAssignmentKey(data[0].assignment_key); // default select
        }
      })
      .catch(err => {
        console.error("Failed to load assignments", err);
      });
  }, [selectedCourse]);

  // Available assignments from current year (2026)
  const currentYearAssignments = [
    { id: '1', name: 'Assignment 1' },
    { id: '2', name: 'Assignment 2' },
    { id: '3', name: 'Assignment 3' },
    { id: '4', name: 'Assignment 4' },
    { id: '5', name: 'Assignment 5' },
  ];

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files).filter(file => {
        // Only accept .zip files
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
    // Reset the input so the same file can be uploaded again if removed
    event.target.value = '';
  };

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

// Connecting the plagiarism upload page to the database (sending files to app.py "plagiarism-upload" route).
const handleStartComparison = async () => {
  if (!useStoredSubmissions && uploadedFiles.length !== 1) {
    alert("Please upload exactly one assignment repository .zip file.");
    return;
  }

  if (!assignmentKey.trim()) {
    alert("Please provide an assignment key.");
    return;
  }

  setIsRunning(true);

  try {
    const formData = new FormData();

    if (!useStoredSubmissions && uploadedFiles[0]?.file) {
      formData.append("repoZip", uploadedFiles[0].file);
    }
    formData.append("assignmentLanguage", assignmentLanguage);
    formData.append("assignmentKey", assignmentKey.trim());
    formData.append("suppressBoilerplate", String(suppressBoilerplate));
    if (suppressBoilerplate && boilerplateZip) {
      formData.append("boilerplateZip", boilerplateZip);
    }

    const response = await fetch(apiUrl('/comparison-report'), {
      method: "POST",
      body: formData,
      credentials: 'include',
    });

    const result: ComparisonReport | { error?: string; failed_count?: number; failed_submissions?: Array<{ reason?: string }> } = await response.json();

    if (!response.ok) {
      throw new Error((result as { error?: string }).error || "Comparison failed");
    }

    if (!isComparisonReport(result)) {
      const fallback = result as { failed_count?: number; failed_submissions?: Array<{ reason?: string }> };
      const reasons = (fallback.failed_submissions || [])
        .map((item) => item.reason)
        .filter(Boolean)
        .slice(0, 3)
        .join('\n- ');
      const detail = reasons ? `\nTop failure reasons:\n- ${reasons}` : '';
      alert(`Upload finished but no comparison report was returned.${detail}\n\nThis usually means invalid student zip contents or a backend endpoint mismatch.`);
      return;
    }

    onReportReady(result);
    alert("Report generated. Opening Code Comparison view.");

  } catch (error) {
    console.error(error);
    alert("Upload failed. Please try again.");
  } finally {
    setIsRunning(false);
  }
};

  return (
    <div className="size-full bg-[#cc0000] p-6 overflow-auto relative">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-[#fffdde] mb-6">
          Plagiarism Detection - {selectedCourse}
        </h2>

        <div className="bg-[#fffdde] rounded-lg p-8 space-y-8">
          {/* Current Year Assignment Selection */}
          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">
              Select Current Year Assignment (2026)
            </h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              This is the main assignment that will be checked for plagiarism.
            </p>
            <select
              value={assignmentKey}
              onChange={(e) => setAssignmentKey(e.target.value)}
              className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg bg-[#fffdde] text-[#1a1a1a]"
            >
              {assignments.map((assignment) => (
                <option
                  key={assignment.assignment_id}
                  value={assignment.assignment_key}
                >
                  {assignment.assignment_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Comparison Source</h3>
            <label className="flex items-center gap-3 cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={useStoredSubmissions}
                onChange={(e) => {
                  setUseStoredSubmissions(e.target.checked);
                  if (e.target.checked) {
                    setUploadedFiles([]);
                  }
                }}
                className="w-5 h-5 text-[#cc0000] border-[#cc0000]"
              />
              <span className="text-[#1a1a1a] font-medium">Use submissions already stored in database for this assignment</span>
            </label>
            <p className="text-[#1a1a1a]/70">
              Leave this enabled for the normal professor workflow after due date. Disable it only when you want to ingest a new outer repository zip.
            </p>
          </div>

          {/* Past Assignments File Upload */}
          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Upload Assignment Repository ZIP</h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              Optional ingestion mode: upload one outer .zip that contains one .zip per student submission.
            </p>

            {/* File Upload Area */}
            <div className="mb-4">
              <label
                htmlFor="file-upload"
                className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg transition-colors ${
                  useStoredSubmissions
                    ? 'border-[#999] bg-[#f7f5e5] opacity-70 cursor-not-allowed'
                    : 'border-[#cc0000] cursor-pointer bg-[#f0edce] hover:bg-[#e0ddbe]'
                }`}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload size={32} className="text-[#cc0000] mb-2" />
                  <p className="text-[#1a1a1a] font-semibold mb-1">Click to upload assignment repository .zip</p>
                  <p className="text-[#1a1a1a]/60 text-sm">
                    One file only. It should contain student zip submissions.
                  </p>
                </div>
                <input
                  id="file-upload"
                  type="file"
                  accept=".zip"
                  disabled={useStoredSubmissions}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* List of Uploaded Files */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-[#1a1a1a] mb-2">Uploaded Repository ZIP:</h4>
                {uploadedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-[#f0edce] rounded-lg p-3"
                  >
                    <span className="text-[#1a1a1a] font-medium">
                      {file.name}
                    </span>
                    <button
                      onClick={() => handleRemoveFile(index)}
                      className="p-1 hover:bg-[#e0ddbe] rounded transition-colors"
                      title="Remove"
                    >
                      <X size={20} className="text-[#cc0000]" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {uploadedFiles.length === 0 && !useStoredSubmissions && (
              <p className="text-[#1a1a1a]/50 italic">
                No repository zip uploaded yet.
              </p>
            )}
            {useStoredSubmissions && (
              <p className="text-[#1a1a1a]/70 italic">
                Using stored submissions from database. No upload needed.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Assignment Language (one language per assignment)</h3>
            <p className="text-[#1a1a1a]/70 mb-4">Only files from this language are analyzed.</p>
            <div className="flex gap-6">
              {[
                { id: 'java', label: 'Java (.java)' },
                { id: 'c', label: 'C (.c/.h)' },
                { id: 'cpp', label: 'C++ (.cpp/.hpp/.h)' },
              ].map((option) => (
                <label key={option.id} className="flex items-center gap-2 cursor-pointer text-[#1a1a1a]">
                  <input
                    type="radio"
                    name="assignment-language"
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

          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Assignment Key</h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              A label for this upload (example: CS103-A1). Use the same key later to download this repository again.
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
                title="Download the repository ZIP previously uploaded under this assignment key"
              >
                Download Uploaded ZIP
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
              <p className="text-[#1a1a1a] font-semibold">Upload starter code .zip (optional)</p>
              <p className="text-[#1a1a1a]/60 text-sm">Include the files students were given as starter/template code.</p>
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
            {boilerplateZip && (
              <p className="text-[#1a1a1a]/80 mt-2 text-sm">Starter code selected: {boilerplateZip.name}</p>
            )}
          </div>

          {/* Start Comparison Button */}
          <button
            onClick={handleStartComparison}
            disabled={isRunning}
            className="w-full bg-[#cc0000] text-[#fffdde] py-4 rounded-lg font-semibold text-xl
              hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center gap-3"
          >
            {isRunning ? (
              <>
                <div className="w-5 h-5 border-2 border-[#fffdde] border-t-transparent rounded-full animate-spin" />
                Running Plagiarism Detection...
              </>
            ) : (
              <>
                <Play size={24} />
                Start Plagiarism Detection
              </>
            )}
          </button>

          {isRunning && (
            <p className="text-center text-[#1a1a1a]/70 text-sm">
              This may take several minutes depending on class size and number of files...
            </p>
          )}
        </div>
      </div>

      <HelpButton
        title="Plagiarism Detection Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              The Plagiarism Detection tool helps you identify potential code similarities across student submissions. Here's how to use it:
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Current Year Assignment</h3>
                <p>Select the assignment from 2026 that you want to check for plagiarism. This will be the main set of submissions analyzed.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Comparison Source</h3>
                <p>Use stored submissions for the selected assignment (recommended) or disable that option to ingest a new outer zip.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Starter Code Filter</h3>
                <p>Upload boilerplate/starter code and enable suppression to reduce false positives from template files.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Start Detection</h3>
                <p>Click the "Start Plagiarism Detection" button to begin the comparison process. The system will analyze code similarities and provide a detailed report.</p>
              </div>
            </div>
            <div className="bg-[#f0edce] p-4 rounded-lg mt-4">
              <p className="text-sm"><strong>Note:</strong> In normal professor workflow, submissions are read from the database for the selected assignment key.</p>
            </div>
          </div>
        }
      />
    </div>
  );
}