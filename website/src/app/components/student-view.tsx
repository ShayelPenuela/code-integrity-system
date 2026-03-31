import { useState } from 'react';
import { Upload, LogOut, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { HelpButton } from './help-button';
import { mockUploadStudentAssignment, uploadStudentAssignment } from '../utils/file-upload';
import ReCAPTCHA from "react-google-recaptcha";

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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const MAX_SIZE_MB = 2000; //2GB file limit
    const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024; //convert to bytes for computer to analyze

    if (file) {
      if (file.size > MAX_SIZE_BYTES) { //checks if file size is less more than limit. If so, send error and let them submit another file
        setUploadStatus('error');
        setUploadMessage(`File is too large. Max size is ${MAX_SIZE_MB}MB.`);
        event.target.value = ""; // Clears the selection
        return;
      }
      if (event.target.files && event.target.files[0]) {
        setSelectedFile(event.target.files[0]);
        setUploadStatus('idle');
        setUploadMessage('');
      }
    };
  }

  const handleSubmit = async () => {
    if (selectedFile && firstName && lastName && studentNumber && assignmentCode) {
      setIsUploading(true);
      setUploadProgress(0);
      setUploadStatus('idle');
      setUploadMessage('');

      try {
        // Use the mock upload function (replace with uploadStudentAssignment for production)
        const result = await uploadStudentAssignment(
          {
            file: selectedFile,
            firstName,
            lastName,
            studentNumber,
            assignmentCode,
          },
          (progress) => {
            setUploadProgress(progress);
          }
        );

        if (result.success) {
          setUploadStatus('success');
          setUploadMessage(result.message);
          setSubmittedFiles([...submittedFiles, selectedFile.name]);
          
          // Reset form
          setSelectedFile(null);
          setFirstName('');
          setLastName('');
          setStudentNumber('');
          setAssignmentCode('');
          
          // Reset file input
          const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
          if (fileInput) fileInput.value = '';
        } else {
          setUploadStatus('error');
          setUploadMessage(result.message);
        }
      } catch (error) {
        setUploadStatus('error');
        setUploadMessage(error instanceof Error ? error.message : 'Upload failed');
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="size-full bg-[#cc0000] flex flex-col relative overflow-y-auto">
      {/* Header */}
      <div className="bg-[#6D0808] px-6 py-4 flex items-center justify-between border-b border-[#ee2222]">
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
                Select Zip File to Submit (File Size Max: 2GB)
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

            {/* Upload Status */}
            {isUploading && (
              <div className="mb-6">
                <div className="flex items-center gap-2">
                  <Loader2 size={18} className="animate-spin text-[#cc0000]" />
                  <p className="text-[#1a1a1a]">Uploading...</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                  <div
                    className="bg-[#cc0000] h-2.5 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {uploadStatus === 'success' && (
              <div className="mb-6">
                <div className="flex items-center gap-2">
                  <CheckCircle size={18} className="text-[#00cc00]" />
                  <p className="text-[#1a1a1a]">{uploadMessage}</p>
                </div>
              </div>
            )}

            {uploadStatus === 'error' && (
              <div className="mb-6">
                <div className="flex items-center gap-2">
                  <AlertCircle size={18} className="text-[#cc0000]" />
                  <p className="text-[#1a1a1a]">{uploadMessage}</p>
                </div>
              </div>
            )}

            {/* ReCAPTCHA */}
            <div className="flex justify-center py-4">
          <ReCAPTCHA
            sitekey="6LcWy54sAAAAAOovBB8ynFgl0pVL4QC27vre1ra1"
            onChange={(token) => {
              console.log("Captcha Verified! Token:", token);
              // setCaptchaToken(token); <--- Save this to your state
            }}
          />
        </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={!selectedFile || !firstName || !lastName || !studentNumber || !assignmentCode || isUploading}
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