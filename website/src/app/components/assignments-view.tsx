import { useState, Fragment, useEffect } from 'react';
import { Plus, Copy, Check, ArrowLeft, ChevronDown, ChevronRight, Calendar, Trash2 } from 'lucide-react';
import { HelpButton } from './help-button';
import { apiUrl } from '../utils/api';

interface AssignmentsViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

const getCreateAssignmentEndpoint = (selectedCourse: string) => {
  return apiUrl(`/create_assignment?course_code=${encodeURIComponent(selectedCourse)}`);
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

export function AssignmentsView({ selectedCourse, selectedAssignment }: AssignmentsViewProps) {
  const [assignments, setAssignments] = useState<any[]>([]);

useEffect(() => {
  const fetchAssignments = async () => {
    try {
      const response = await fetch(
        apiUrl(`/assignments?course_code=${encodeURIComponent(selectedCourse)}`)
      );

      const data = await response.json();

      const formatted = data.map((a: any) => ({
        id: a.assignment_id?.toString() || a.id,
        name: a.assignment_name,
        code: a.assignment_key,
        allowedFiles: [a.file_type], // wrap in array
        createdDate: a.created_at?.split("T")[0],
        dueDate: a.due_date,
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
  const [newAssignmentDueDate, setNewAssignmentDueDate] = useState('');
  const [selectedFileType, setSelectedFileType] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  
  // Edit state for each field
  const [editName, setEditName] = useState('');
  const [editFileType, setEditFileType] = useState('c');
  const [editDueDate, setEditDueDate] = useState('');

  const handleFileTypeToggle = (fileType: string) => {
    if (selectedFileType === fileType) {
      setSelectedFileType('');
    } else {
      setSelectedFileType(fileType);
    }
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
          course_code: selectedCourse,
          due_date: newAssignmentDueDate,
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
        dueDate: newAssignmentDueDate,
        createdDate: new Date().toISOString().split('T')[0],
      };
      setAssignments(prev => [...prev, newAssignment]);
      
      setNewAssignmentName('');
      setSelectedFileType(null);
      setNewAssignmentDueDate('');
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

  const handleToggleRow = (id: string) => {
    if (expandedRow === id) {
      setExpandedRow(null);
    } else {
      const assignment = assignments.find(a => a.id === id);
      if (assignment) {
        setEditName(assignment.name);
        setEditFileType(assignment.allowedFiles[0]);
        setEditDueDate(assignment.dueDate);
        setExpandedRow(id);
      }
    }
  };

  const handleSaveChanges = async (id: string) => {
  if (!editName.trim() || !editFileType || !editDueDate) return;

  try {
    const response = await fetch(apiUrl(`/update_assignment/${id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assignment_name: editName,
        file_type: editFileType,
        due_date: editDueDate,
      }),
    });

    if (!response.ok) {
      alert("Failed to save changes to database");
      return;
    }

    // Success: Update the local list so the UI reflects the changes
    const updatedAssignments = assignments.map(a => {
      if (a.id === id) {
        return {
          ...a,
          name: editName,
          allowedFiles: [editFileType],
          dueDate: editDueDate,
        };
      }
      return a;
    });

    setAssignments(updatedAssignments);
    setExpandedRow(null); // Close the edit drawer

    } catch (err) {
      console.error("Update error:", err);
      alert("Network error while saving");
    }
  };

  const handleCancelEdit = () => {
    setExpandedRow(null);
    setEditName('');
    setEditFileType('c');
    setEditDueDate('');
  };

  const handleEditFileTypeToggle = (fileType: string) => {
    if (editFileType === fileType) {
      setEditFileType('');
    } else {
      setEditFileType(fileType);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
  try {
    const response = await fetch(apiUrl(`/delete_assignment/${id}`), {
      method: 'DELETE',
    });

    if (!response.ok) {
      alert("Failed to delete assignment from database");
      return;
    }

    // Only update local state if the DB deletion worked
    const updatedAssignments = assignments.filter(a => a.id !== id);
    setAssignments(updatedAssignments);
    
    } catch (err) {
      console.error("Delete error:", err);
      alert("Network error while deleting");
    }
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
                setSelectedFileType('c');
                setNewAssignmentDueDate('');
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
                    className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg text-[#1a1a1a]"
                    placeholder="e.g., Assignment 6"
                  />
                </div>

                <div>
                  <label className="block text-[#1a1a1a] font-semibold mb-3 text-lg">
                    Allowed File Type (select one)
                  </label>
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        checked={selectedFileType === 'c'}
                        onChange={() => handleFileTypeToggle('c')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.c</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        checked={selectedFileType === 'cpp'}
                        onChange={() => handleFileTypeToggle('cpp')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.cpp</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        checked={selectedFileType === 'java'}
                        onChange={() => handleFileTypeToggle('java')}
                        className="w-6 h-6 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium text-lg">.java</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[#1a1a1a] font-semibold mb-2 text-lg">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newAssignmentDueDate}
                    onChange={(e) => setNewAssignmentDueDate(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-lg text-[#1a1a1a]"
                  />
                </div>

                <button
                  onClick={handleCreateAssignment}
                  disabled={!newAssignmentName || !selectedFileType || !newAssignmentDueDate}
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
                    <th className="w-12 px-4 py-3"></th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Assignment</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Assignment Code</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Allowed Files</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Due Date</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-[#1a1a1a]">Created Date</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((assignment) => (
                    <Fragment key={assignment.id}>
                      {/* Main Row */}
                      <tr className="border-t border-[#f0edce] hover:bg-[#f0edce] transition-colors">
                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleToggleRow(assignment.id)}
                            className="p-1 hover:bg-[#e0ddbe] rounded transition-colors"
                          >
                            {expandedRow === assignment.id ? (
                              <ChevronDown size={20} className="text-[#cc0000]" />
                            ) : (
                              <ChevronRight size={20} className="text-[#cc0000]" />
                            )}
                          </button>
                        </td>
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
                        <td className="px-6 py-4 text-[#1a1a1a]">{assignment.dueDate}</td>
                        <td className="px-6 py-4 text-[#1a1a1a]">{assignment.createdDate}</td>
                      </tr>

                      {/* Expanded Edit Row */}
                      {expandedRow === assignment.id && (
                        <tr>
                          <td colSpan={6} className="bg-[#f0edce] px-4 py-6">
                            <div className="flex justify-center">
                              <div className="max-w-2xl w-full">
                                <h3 className="text-xl font-bold text-[#1a1a1a] mb-6 text-center">Edit Assignment</h3>
                                
                                <div className="space-y-6">
                                  {/* Edit Name */}
                                  <div>
                                    <label className="block text-[#1a1a1a] font-semibold mb-2 text-center">
                                      Assignment Name
                                    </label>
                                    <input
                                      type="text"
                                      value={editName}
                                      onChange={(e) => setEditName(e.target.value)}
                                      className="max-w-md mx-auto block px-4 py-2 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-center text-[#1a1a1a]"
                                      placeholder="Assignment name"
                                    />
                                  </div>

                                  {/* Edit File Types */}
                                  <div>
                                    <label className="block text-[#1a1a1a] font-semibold mb-3 text-center">
                                      Allowed File Type (select one)
                                    </label>
                                    <div className="flex gap-6 justify-center">
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="radio"
                                          checked={editFileType === 'c'}
                                          onChange={() => handleEditFileTypeToggle('c')}
                                          className="w-5 h-5 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                                        />
                                        <span className="text-[#1a1a1a] font-medium">.c</span>
                                      </label>
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="radio"
                                          checked={editFileType === 'cpp'}
                                          onChange={() => handleEditFileTypeToggle('cpp')}
                                          className="w-5 h-5 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                                        />
                                        <span className="text-[#1a1a1a] font-medium">.cpp</span>
                                      </label>
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="radio"
                                          checked={editFileType === 'java'}
                                          onChange={() => handleEditFileTypeToggle('java')}
                                          className="w-5 h-5 text-[#cc0000] border-[#cc0000] rounded focus:ring-[#cc0000]"
                                        />
                                        <span className="text-[#1a1a1a] font-medium">.java</span>
                                      </label>
                                    </div>
                                  </div>

                                  {/* Edit Due Date */}
                                  <div>
                                    <label className="block text-[#1a1a1a] font-semibold mb-2 text-center">
                                      Due Date
                                    </label>
                                    <input
                                      type="date"
                                      value={editDueDate}
                                      onChange={(e) => setEditDueDate(e.target.value)}
                                      className="w-48 mx-auto block px-4 py-2 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] text-center text-[#1a1a1a]"
                                    />
                                  </div>

                                  {/* Action Buttons */}
                                  <div className="flex items-center justify-center gap-3 pt-2">
                                    <button
                                      onClick={() => handleSaveChanges(assignment.id)}
                                      disabled={!editName.trim() || !editFileType || !editDueDate}
                                      className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                      Save Changes
                                    </button>
                                    <button
                                      onClick={handleCancelEdit}
                                      className="px-6 py-2 bg-gray-500 text-white rounded-lg font-semibold hover:bg-gray-600 transition-colors"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (confirm('Are you sure you want to delete this assignment? This action cannot be undone.')) {
                                          handleDeleteAssignment(assignment.id);
                                        }
                                      }}
                                      className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
                                    >
                                      <Trash2 size={16} />
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
                <p>The main table displays all assignments with their unique assignment codes, allowed file types (.c, .cpp, .java), due dates, and creation dates.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Expand to Edit</h3>
                <p>Click the arrow on the left side of any assignment row to expand it and see editing options. You can change the assignment name, modify allowed file types, and update the due date.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Assignment Codes</h3>
                <p>Each assignment has a unique 12-character code that students use when submitting. Click the copy icon next to any code to copy it to your clipboard for easy sharing with students.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Create New Assignment</h3>
                <p>Click the "Create New Assignment" button to start creating a new assignment. You'll need to provide an assignment name, select which file types students can submit (.c, .cpp, and/or .java files), and set a due date.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Saving Changes</h3>
                <p>After making edits in the expanded section, click "Save Changes" to update the assignment, or "Cancel" to discard your changes and collapse the row.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}