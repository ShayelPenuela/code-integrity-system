import { useState } from 'react';
import { Upload, LogOut, FileText } from 'lucide-react';
import { HelpButton } from './help-button';

interface StudentViewProps {
  onSignOut: () => void;
}

export function StudentView({ onSignOut }: StudentViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submittedFiles, setSubmittedFiles] = useState<string[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [assignmentCode, setAssignmentCode] = useState('');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleSubmit = () => {
    if (selectedFile && firstName && lastName && studentNumber && assignmentCode) {
      setSubmittedFiles([...submittedFiles, selectedFile.name]);
      setSelectedFile(null);
    }
  };

  return (
    <div className="size-full bg-[#cc0000] flex flex-col relative">
      {/* Header */}
      <div className="bg-[#dd1111] px-6 py-4 flex items-center justify-between border-b border-[#ee2222]">
        <h1 className="text-2xl font-bold text-[#fffdde]">Student Portal</h1>
        <button
          onClick={onSignOut}
          className="flex items-center gap-2 px-4 py-2 bg-[#fffdde] text-[#1a1a1a] rounded hover:bg-[#f0edce] transition-colors"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-2xl w-full">
          <div className="bg-[#fffdde] rounded-lg p-8 shadow-lg">
            <h2 className="text-3xl font-bold text-[#1a1a1a] mb-6">Submit Assignment</h2>
            
            {/* File Upload Area */}
            <div className="mb-6">
              <label className="block text-[#1a1a1a] mb-2 font-semibold">
                Select Zip File to Submit
              </label>
              <div className="border-2 border-dashed border-[#cc0000] rounded-lg p-8 text-center">
                <Upload size={48} className="mx-auto mb-4 text-[#cc0000]" />
                <input
                  type="file"
                  onChange={handleFileSelect}
                  className="block w-full text-sm text-[#1a1a1a]
                    file:mr-4 file:py-2 file:px-4
                    file:rounded file:border-0
                    file:bg-[#cc0000] file:text-[#fffdde]
                    hover:file:bg-[#dd1111] file:cursor-pointer"
                  accept=".zip"
                />
                {selectedFile && (
                  <p className="mt-4 text-[#1a1a1a]">
                    Selected: <span className="font-semibold">{selectedFile.name}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Student Information Fields */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-[#1a1a1a] mb-2 font-semibold">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="block w-full text-sm text-[#1a1a1a] p-2 border border-[#cc0000] rounded"
                />
              </div>

              <div>
                <label className="block text-[#1a1a1a] mb-2 font-semibold">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="block w-full text-sm text-[#1a1a1a] p-2 border border-[#cc0000] rounded"
                />
              </div>

              <div>
                <label className="block text-[#1a1a1a] mb-2 font-semibold">
                  Student Number
                </label>
                <input
                  type="text"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  className="block w-full text-sm text-[#1a1a1a] p-2 border border-[#cc0000] rounded"
                />
              </div>

              <div>
                <label className="block text-[#1a1a1a] mb-2 font-semibold">
                  Assignment Code
                </label>
                <input
                  type="text"
                  value={assignmentCode}
                  onChange={(e) => setAssignmentCode(e.target.value)}
                  className="block w-full text-sm text-[#1a1a1a] p-2 border border-[#cc0000] rounded"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={!selectedFile || !firstName || !lastName || !studentNumber || !assignmentCode}
              className="w-full bg-[#cc0000] text-[#fffdde] py-3 rounded-lg font-semibold
                hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Submit Assignment
            </button>

            {/* Submitted Files List */}
            {submittedFiles.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#f0edce]">
                <h3 className="text-xl font-bold text-[#1a1a1a] mb-4">Submitted Files</h3>
                <div className="space-y-2">
                  {submittedFiles.map((fileName, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-3 bg-[#f0edce] rounded"
                    >
                      <FileText size={18} className="text-[#cc0000]" />
                      <span className="text-[#1a1a1a]">{fileName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <HelpButton
        title="Student Portal Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              The Student Portal allows you to submit your assignment files to your teacher. Here's how to use it:
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">File Upload</h3>
                <p>Click on the upload area to select a .zip file containing your assignment. Only .zip files with .c, .cpp, or .java code files are accepted.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Student Information</h3>
                <p>Fill in all required fields: First Name, Last Name, Student Number, and Assignment Code. All fields must be completed before submission.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Submission</h3>
                <p>Once you've selected a file and filled in all information, click the "Submit Assignment" button. Your submitted files will appear in the list below.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Sign Out</h3>
                <p>Use the "Sign Out" button in the top right corner to return to the home page.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}