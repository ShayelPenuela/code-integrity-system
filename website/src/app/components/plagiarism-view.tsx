import { useState } from 'react';
import { Play, Upload, X } from 'lucide-react';
import { HelpButton } from './help-button';

interface PlagiarismViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

export function PlagiarismView({ selectedCourse, selectedAssignment }: PlagiarismViewProps) {
  const [currentYearAssignment, setCurrentYearAssignment] = useState('1');
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; file: File }>>([]);
  const [sendEmail, setSendEmail] = useState(true);
  const [isRunning, setIsRunning] = useState(false);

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
        // Check if file already exists
        const alreadyExists = uploadedFiles.some(f => f.name === file.name);
        if (alreadyExists) {
          alert(`${file.name} has already been uploaded.`);
          return false;
        }
        return true;
      });

      if (newFiles.length > 0) {
        setUploadedFiles([
          ...uploadedFiles,
          ...newFiles.map(file => ({ name: file.name, file }))
        ]);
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
  if (uploadedFiles.length === 0) {
    alert("Please upload at least one .zip file.");
    return;
  }

  setIsRunning(true);

  try {
    const formData = new FormData();

    uploadedFiles.forEach(({ file }) => {
      formData.append("files", file);
    });

    const response = await fetch("http://localhost:5000/plagiarism-upload", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Upload failed");
    }

    console.log(result);
    alert("Files uploaded successfully. Plagiarism detection started!");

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
              value={currentYearAssignment}
              onChange={(e) => setCurrentYearAssignment(e.target.value)}
              className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg bg-[#fffdde] text-[#1a1a1a]"
            >
              {currentYearAssignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.name}
                </option>
              ))}
            </select>
          </div>

          {/* Past Assignments File Upload */}
          <div>
            <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">
              (Optional): Upload Past Assignments to Compare Against
            </h3>
            <p className="text-[#1a1a1a]/70 mb-4">
              Upload .zip files containing past assignments to check for potential plagiarism.
            </p>

            {/* File Upload Area */}
            <div className="mb-4">
              <label
                htmlFor="file-upload"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[#cc0000] rounded-lg cursor-pointer bg-[#f0edce] hover:bg-[#e0ddbe] transition-colors"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload size={32} className="text-[#cc0000] mb-2" />
                  <p className="text-[#1a1a1a] font-semibold mb-1">
                    Click to upload .zip files
                  </p>
                  <p className="text-[#1a1a1a]/60 text-sm">
                    Only .zip files are accepted
                  </p>
                </div>
                <input
                  id="file-upload"
                  type="file"
                  accept=".zip"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* List of Uploaded Files */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-[#1a1a1a] mb-2">Uploaded Past Assignments:</h4>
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

            {uploadedFiles.length === 0 && (
              <p className="text-[#1a1a1a]/50 italic">
                No past assignments uploaded yet. Upload .zip files to compare against.
              </p>
            )}
          </div>

          {/* Email Notification Checkbox */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
              />
              <span className="text-[#1a1a1a] font-medium text-lg">
                Send me an email when the comparison is finished
              </span>
            </label>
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
              This may take several minutes depending on the number of submissions...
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
                <h3 className="font-bold text-lg mb-1">Upload Past Assignments (Optional)</h3>
                <p>Upload .zip files containing past year assignments to compare against. This helps detect if current students copied from previous years. You can upload multiple files, and each will be compared against the current submissions.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Email Notification</h3>
                <p>Check this box to receive an email when the plagiarism detection completes. Since the process can take several minutes, this allows you to continue other work.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Start Detection</h3>
                <p>Click the "Start Plagiarism Detection" button to begin the comparison process. The system will analyze code similarities and provide a detailed report.</p>
              </div>
            </div>
            <div className="bg-[#f0edce] p-4 rounded-lg mt-4">
              <p className="text-sm"><strong>Note:</strong> Files are not stored on the server. You must upload past assignments each time you run the detection.</p>
            </div>
          </div>
        }
      />
    </div>
  );
}