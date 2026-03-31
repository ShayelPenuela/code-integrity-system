import { useState, useEffect } from 'react';
import { Plus, Copy, Check, ArrowLeft } from 'lucide-react';
import { HelpButton } from './help-button';

interface AssignmentsViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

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
  {
    id: '1',
    name: 'Assignment 1',
    code: 'ABC123XYZ789',
    allowedFiles: ['c', 'cpp'],
    createdDate: '2026-01-15',
  },
  {
    id: '2',
    name: 'Assignment 2',
    code: 'DEF456UVW012',
    allowedFiles: ['java'],
    createdDate: '2026-01-22',
  },
  {
    id: '3',
    name: 'Assignment 3',
    code: 'GHI789RST345',
    allowedFiles: ['c', 'cpp', 'java'],
    createdDate: '2026-01-29',
  },
  {
    id: '4',
    name: 'Assignment 4',
    code: 'JKL012MNO678',
    allowedFiles: ['cpp'],
    createdDate: '2026-02-05',
  },
  {
    id: '5',
    name: 'Assignment 5',
    code: 'PQR345STU901',
    allowedFiles: ['c', 'java'],
    createdDate: '2026-02-12',
  },
];

// Initial assignments for CS201
const CS201_INITIAL_ASSIGNMENTS = [
  {
    id: '1',
    name: 'Assignment 1',
    code: 'ZYX987WVU654',
    allowedFiles: ['java', 'cpp'],
    createdDate: '2026-01-20',
  },
  {
    id: '2',
    name: 'Assignment 2',
    code: 'TSR321QPO098',
    allowedFiles: ['cpp'],
    createdDate: '2026-02-03',
  },
  {
    id: '3',
    name: 'Assignment 3',
    code: 'NML765KJI432',
    allowedFiles: ['java'],
    createdDate: '2026-02-17',
  },
  {
    id: '4',
    name: 'Assignment 4',
    code: 'HGF210EDC987',
    allowedFiles: ['java', 'cpp'],
    createdDate: '2026-03-03',
  },
];

export function AssignmentsView({ selectedCourse, selectedAssignment }: AssignmentsViewProps) {
  // Use different assignments based on selected course
  const initialAssignments = selectedCourse === 'CS201' ? CS201_INITIAL_ASSIGNMENTS : CS101_INITIAL_ASSIGNMENTS;
  
  const [assignments, setAssignments] = useState(initialAssignments);

  // Update assignments when course changes
  useEffect(() => {
    const newAssignments = selectedCourse === 'CS201' ? CS201_INITIAL_ASSIGNMENTS : CS101_INITIAL_ASSIGNMENTS;
    setAssignments(newAssignments);
  }, [selectedCourse]);

  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newAssignmentName, setNewAssignmentName] = useState('');
  const [selectedFileTypes, setSelectedFileTypes] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [pastYearView, setPastYearView] = useState('2026');

  const handleFileTypeToggle = (fileType: string) => {
    if (selectedFileTypes.includes(fileType)) {
      setSelectedFileTypes(selectedFileTypes.filter(t => t !== fileType));
    } else {
      setSelectedFileTypes([...selectedFileTypes, fileType]);
    }
  };

  const handleCreateAssignment = () => {
    if (newAssignmentName && selectedFileTypes.length > 0) {
      const newAssignment = {
        id: (assignments.length + 1).toString(),
        name: newAssignmentName,
        code: generateCode(),
        allowedFiles: selectedFileTypes,
        createdDate: new Date().toISOString().split('T')[0],
      };
      setAssignments([...assignments, newAssignment]);
      setNewAssignmentName('');
      setSelectedFileTypes([]);
      setIsCreatingNew(false);
    }

    //sending a post for app.py to use course_id
    const submitData = async () => {
      const myValue = "Some Data"; // This is your const

      const response = await fetch('https://unliquescent-helen-snowier.ngrok-free.dev/create_assignment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ course_name: selectedCourse, assignment_name: newAssignmentName, file_type:  selectedFileTypes[0]}),
      });

      const result = await response.json();
      console.log(result);
    };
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
      
          // Create Assignment Page
          <>
            <button
              onClick={() => {
                setIsCreatingNew(false);
                setNewAssignmentName('');
                setSelectedFileTypes([]);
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
                  <label className="block text-[#1a1a1a] font-semibold mb-2 text-lg">
                    Assignment Name
                  </label>
                  <input
                    type="text"
                    value={newAssignmentName}
                    onChange={(e) => setNewAssignmentName(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg text-black"
                    placeholder="e.g., Assignment 6"
                  />
                </div>

                <div>
                  <label className="block text-[#1a1a1a] font-semibold mb-3 text-lg">
                    Allowed File Types (select at least one)
                  </label>
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="file_type"
                        checked={selectedFileTypes.includes('c')}
                        onChange={() => handleFileTypeToggle('c')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.c</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="file_type"
                        checked={selectedFileTypes.includes('cpp')}
                        onChange={() => handleFileTypeToggle('cpp')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.cpp</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="file_type"
                        checked={selectedFileTypes.includes('java')}
                        onChange={() => handleFileTypeToggle('java')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.java</span>
                    </label>
                  </div>
                </div>

                <button
                  onClick={handleCreateAssignment}
                  disabled={!newAssignmentName || selectedFileTypes.length === 0}
                  className="w-full bg-[#cc0000] text-[#fffdde] py-4 rounded-lg font-semibold text-lg
                    hover:bg-[#dd1111] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Assignment
                </button>
              </div>
            </div>
          </>
        ) : (
      
          // Assignments List Page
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

            {/* Assignments List */}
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
                          {assignment.allowedFiles.map((fileType) => (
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
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">View Assignments</h3>
                <p>The main table displays all assignments with their unique assignment codes, allowed file types (.c, .cpp, .java), and creation dates. You can switch between different years using the year selector dropdown.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Assignment Codes</h3>
                <p>Each assignment has a unique 12-character code that students use when submitting. Click the copy icon next to any code to copy it to your clipboard for easy sharing with students.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Create New Assignment</h3>
                <p>Click the "Create New Assignment" button to start creating a new assignment. You'll need to provide an assignment name and select which file types students can submit (.c, .cpp, and/or .java files).</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">File Type Selection</h3>
                <p>When creating an assignment, check the boxes for the file types you want to allow. You must select at least one file type before saving the assignment.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Saving Assignments</h3>
                <p>After entering the assignment details and selecting file types, click "Create Assignment" to generate the unique code and add it to your assignments list.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}