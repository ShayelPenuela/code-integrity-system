import { useState, useEffect } from 'react';
import { Plus, Copy, Check, ArrowLeft } from 'lucide-react';
import { HelpButton } from './help-button';

interface AssignmentsViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

const getCreateAssignmentEndpoint = (selectedCourse: string) => {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}/create_assignment?course_id=${selectedCourse}`;
  }
  return `https://unliquescent-helen-snowier.ngrok-free.dev/create_assignment?course_id=${selectedCourse}`;
};

// Function to generate a random 12-character code
const generateCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Initial assignments for CS101
const CS101_INITIAL_ASSIGNMENTS = [
  { id: '1', name: 'Assignment 1', code: 'ABC123XYZ789', allowedFiles: ['c', 'cpp'], createdDate: '2026-01-15' },
  { id: '2', name: 'Assignment 2', code: 'DEF456UVW012', allowedFiles: ['java'], createdDate: '2026-01-22' },
  { id: '3', name: 'Assignment 3', code: 'GHI789RST345', allowedFiles: ['c', 'cpp', 'java'], createdDate: '2026-01-29' },
  { id: '4', name: 'Assignment 4', code: 'JKL012MNO678', allowedFiles: ['cpp'], createdDate: '2026-02-05' },
  { id: '5', name: 'Assignment 5', code: 'PQR345STU901', allowedFiles: ['c', 'java'], createdDate: '2026-02-12' },
];

// Initial assignments for CS201
const CS201_INITIAL_ASSIGNMENTS = [
  { id: '1', name: 'Assignment 1', code: 'ZYX987WVU654', allowedFiles: ['java', 'cpp'], createdDate: '2026-01-20' },
  { id: '2', name: 'Assignment 2', code: 'TSR321QPO098', allowedFiles: ['cpp'], createdDate: '2026-02-03' },
  { id: '3', name: 'Assignment 3', code: 'NML765KJI432', allowedFiles: ['java'], createdDate: '2026-02-17' },
  { id: '4', name: 'Assignment 4', code: 'HGF210EDC987', allowedFiles: ['java', 'cpp'], createdDate: '2026-03-03' },
];

export function AssignmentsView({ selectedCourse }: AssignmentsViewProps) {
  const [assignments, setAssignments] = useState<any[]>([]);

useEffect(() => {
  const fetchAssignments = async () => {
    try {
      const response = await fetch(
        `https://unliquescent-helen-snowier.ngrok-free.dev/assignments?course_id=${selectedCourse}`
      );

      const data = await response.json();

      const formatted = data.map((a: any) => ({
        id: a.assignment_id?.toString() || a.id,
        name: a.assignment_name,
        code: a.assignment_key,
        allowedFiles: [a.file_type], // wrap in array
        createdDate: a.created_at?.split("T")[0],
      }));

      setAssignments(formatted);
    } catch (err) {
      console.error("Failed to fetch assignments:", err);
    }
  };

  fetchAssignments();
}, [selectedCourse]);

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newAssignmentName, setNewAssignmentName] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleFileTypeSelect = (fileType: string) => {
    setSelectedFileType(fileType);
  };

  const handleCreateAssignment = async () => {
    if (!newAssignmentName || !selectedFileType) return;

    const generatedCode = generateCode();

    try {
      const response = await fetch(getCreateAssignmentEndpoint(selectedCourse), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignment_name: newAssignmentName,
          assignment_key: generatedCode,
          created_at: new Date().toISOString(),
          file_type: selectedFileType,
          course_id: selectedCourse,
        }),
      });

      const result = await response.json();
      console.log(result);

      if (!response.ok) {
        alert("Failed to create assignment");
        return;
      }

      const newAssignment = {
        id: (assignments.length + 1).toString(),
        name: newAssignmentName,
        code: generatedCode,
        allowedFiles: [selectedFileType], // always an array
        createdDate: new Date().toISOString().split('T')[0],
      };
      setAssignments(prev => [...prev, newAssignment]);
      
      setNewAssignmentName('');
      setSelectedFileType(null);
      setIsCreatingNew(false);

    } catch (err) {
      console.error(err);
      alert("Network error");
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="size-full bg-[#cc0000] p-6 overflow-auto relative">
      <div className="max-w-6xl mx-auto">
        {isCreatingNew ? (
          <>
            <button
              onClick={() => {
                setIsCreatingNew(false);
                setNewAssignmentName('');
                setSelectedFileType(null);
              }}
              className="flex items-center gap-2 mb-6 text-[#fffdde] hover:text-[#f0edce] transition-colors"
            >
              <ArrowLeft size={20} />
              <span className="font-semibold">Back to Assignments</span>
            </button>

            <h2 className="text-3xl font-bold text-[#fffdde] mb-6">Create New Assignment</h2>

            <div className="bg-[#fffdde] rounded-lg p-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-[#1a1a1a] font-semibold mb-2 text-lg">Assignment Name</label>
                  <input
                    type="text"
                    value={newAssignmentName}
                    onChange={(e) => setNewAssignmentName(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg text-black"
                    placeholder="e.g., Assignment 6"
                  />
                </div>

                <div>
                  <label className="block text-[#1a1a1a] font-semibold mb-3 text-lg">Allowed File Types (select one)</label>
                  <div className="flex gap-6">
                    {['c', 'cpp', 'java'].map(ft => (
                      <label key={ft} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="file_type"
                          value={ft}
                          checked={selectedFileType === ft}
                          onChange={() => handleFileTypeSelect(ft)}
                          className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                        />
                        <span className="text-[#1a1a1a] font-medium text-lg">.{ft}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCreateAssignment}
                  disabled={!newAssignmentName || !selectedFileType}
                  className="w-full bg-[#cc0000] text-[#fffdde] py-4 rounded-lg font-semibold text-lg hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Assignment
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-[#fffdde]">Assignments - {selectedCourse}</h2>
              <button
                onClick={() => setIsCreatingNew(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#fffdde] text-[#1a1a1a] rounded-lg hover:bg-[#f0edce] transition-colors font-semibold"
              >
                <Plus size={20} />
                Create New Assignment
              </button>
            </div>

            <div className="bg-[#fffdde] rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-[#f0edce]">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Assignment</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Assignment Code</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Allowed Files</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Created Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0edce]">
                  {assignments.map((assignment) => (
                    <tr key={assignment.id} className="hover:bg-[#f0edce] transition-colors">
                      <td className="px-6 py-4 text-[#1a1a1a] font-medium">{assignment.name}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <code className="bg-[#f0edce] px-3 py-1 rounded text-[#cc0000] font-mono font-semibold">
                            {assignment.code}
                          </code>
                          <button
                            onClick={() => copyToClipboard(assignment.code)}
                            className="p-1 hover:bg-[#f0edce] rounded transition-colors"
                            title="Copy to clipboard"
                          >
                            {copiedCode === assignment.code ? (
                              <Check size={16} className="text-green-600" />
                            ) : (
                              <Copy size={16} className="text-[#cc0000]" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {assignment.allowedFiles.map((fileType: string) => (
                            <span
                              key={fileType}
                              className="bg-[#cc0000] text-[#fffdde] px-2 py-1 rounded text-xs font-semibold"
                            >
                              .{fileType}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#1a1a1a]">{assignment.createdDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <HelpButton
        title="Assignments Management Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              The Assignments Management page allows you to create and manage course assignments. Here's how to use it:
            </p>
            {/* ...rest of help content unchanged */}
          </div>
        }
      />
    </div>
  );
}