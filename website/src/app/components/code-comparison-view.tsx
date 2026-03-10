import { useState } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FileExplorer } from '@/app/components/file-explorer';
import { CodeEditor } from '@/app/components/code-editor';
import { HelpButton } from './help-button';

interface CodeComparisonViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

export function CodeComparisonView({ selectedCourse, selectedAssignment }: CodeComparisonViewProps) {
  const [selectedFile1, setSelectedFile1] = useState(`Student 1 - Assignment ${selectedAssignment}.zip`);
  const [selectedFile2, setSelectedFile2] = useState(`Student 2 - Assignment ${selectedAssignment}.zip`);
  const [assignment1, setAssignment1] = useState(selectedAssignment);
  const [assignment2, setAssignment2] = useState(selectedAssignment);

  const assignments = ['1', '2', '3', '4', '5'];

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="size-full bg-[#cc0000] relative">
        <PanelGroup direction="horizontal">
          {/* Left Sidebar - File Explorer */}
          <Panel defaultSize={20} minSize={15} maxSize={40}>
            <FileExplorer onFileSelect={setSelectedFile1} selectedCourse={selectedCourse} selectedAssignment={selectedAssignment} />
          </Panel>
          
          <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />
          
          {/* Right Side - Split Editor */}
          <Panel defaultSize={80} minSize={60}>
            <PanelGroup direction="horizontal">
              {/* Left Editor */}
              <Panel defaultSize={50} minSize={30}>
                <CodeEditor 
                  fileName={selectedFile1}
                  readOnly={true}
                  assignmentDropdown={
                    <select
                      value={assignment1}
                      onChange={(e) => {
                        setAssignment1(e.target.value);
                        setSelectedFile1(`Student 1 - Assignment ${e.target.value}.zip`);
                      }}
                      className="bg-[#fffdde] text-[#1a1a1a] px-3 py-1 rounded border-none outline-none cursor-pointer text-sm"
                    >
                      {assignments.map((assignment) => (
                        <option key={assignment} value={assignment}>
                          Student 1 - Assignment {assignment}.zip
                        </option>
                      ))}
                    </select>
                  }
                />
              </Panel>

              <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />

              {/* Right Editor */}
              <Panel defaultSize={50} minSize={30}>
                <CodeEditor 
                  fileName={selectedFile2}
                  readOnly={true}
                  assignmentDropdown={
                    <select
                      value={assignment2}
                      onChange={(e) => {
                        setAssignment2(e.target.value);
                        setSelectedFile2(`Student 2 - Assignment ${e.target.value}.zip`);
                      }}
                      className="bg-[#fffdde] text-[#1a1a1a] px-3 py-1 rounded border-none outline-none cursor-pointer text-sm"
                    >
                      {assignments.map((assignment) => (
                        <option key={assignment} value={assignment}>
                          Student 2 - Assignment {assignment}.zip
                        </option>
                      ))}
                    </select>
                  }
                />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>

        <HelpButton
          title="Code Comparison Help"
          content={
            <div className="space-y-4">
              <p className="text-lg leading-relaxed">
                The Code Comparison view allows you to review and compare student code submissions side-by-side. Here's how to use it:
              </p>
              <div className="space-y-3">
                <div>
                  <h3 className="font-bold text-lg mb-1">File Explorer</h3>
                  <p>On the left sidebar, you'll find a file explorer showing all student submissions. Click on any student's folder to browse their submitted files.</p>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Assignment Selection</h3>
                  <p>Each editor panel has its own assignment dropdown at the top. You can independently select different assignments for each panel, allowing you to compare submissions from different students or different assignments side-by-side.</p>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Resizable Panels</h3>
                  <p>Drag the vertical dividers between panels to resize them. This gives you flexibility to focus on one section or view multiple sections equally.</p>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Code Editors</h3>
                  <p>The two main panels display code files with syntax highlighting. The Explorer tab shows the file structure, and the Editor tab shows the selected file's content.</p>
                </div>
              </div>
            </div>
          }
        />
      </div>
    </DndProvider>
  );
}