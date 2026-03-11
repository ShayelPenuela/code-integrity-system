import { useState, useEffect } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FileExplorer } from '@/app/components/file-explorer';
import { CodeEditor } from '@/app/components/code-editor';
import { HelpButton } from './help-button';
import { CS101_ASSIGNMENTS, getPlagiarismSeverity } from '../utils/assignment-files';
import { getPlagiarizedLines, getMatchingLines, getSimilarityScore } from '../utils/plagiarism-data';
import { AlertTriangle, CheckCircle, AlertCircle, Info } from 'lucide-react';

interface CodeComparisonViewProps {
  selectedCourse: string;
  selectedAssignment: string;
}

export function CodeComparisonView({ selectedCourse, selectedAssignment }: CodeComparisonViewProps) {
  // For CS101, use actual assignment files
  const isCS101 = selectedCourse === 'CS101';
  const isCS201 = selectedCourse === 'CS201';
  
  // Track which assignment is being viewed in the explorer
  const [explorerAssignment, setExplorerAssignment] = useState('1');
  
  const [selectedFile1, setSelectedFile1] = useState(
    isCS101 && explorerAssignment === '1'
      ? `${CS101_ASSIGNMENTS[0].student} - ${CS101_ASSIGNMENTS[0].name}`
      : ''
  );
  const [selectedFile2, setSelectedFile2] = useState(
    isCS101 && explorerAssignment === '1'
      ? `${CS101_ASSIGNMENTS[1].student} - ${CS101_ASSIGNMENTS[1].name}`
      : ''
  );

  // Track highlighted lines for each editor
  const [highlightedLines1, setHighlightedLines1] = useState<number[]>([]);
  const [highlightedLines2, setHighlightedLines2] = useState<number[]>([]);

  // Clear selected files when course changes
  useEffect(() => {
    setSelectedFile1('');
    setSelectedFile2('');
    setExplorerAssignment('1');
    setHighlightedLines1([]);
    setHighlightedLines2([]);
  }, [selectedCourse]);

  // Clear highlights when files change
  useEffect(() => {
    setHighlightedLines1([]);
    setHighlightedLines2([]);
  }, [selectedFile1, selectedFile2]);

  const assignments = ['1', '2', '3', '4', '5'];

  // Update selected files when explorer assignment changes
  const handleExplorerAssignmentChange = (newAssignment: string) => {
    setExplorerAssignment(newAssignment);
    // Clear the split screens when switching assignments
    if (isCS101 && newAssignment === '1') {
      setSelectedFile1(`${CS101_ASSIGNMENTS[0].student} - ${CS101_ASSIGNMENTS[0].name}`);
      setSelectedFile2(`${CS101_ASSIGNMENTS[1].student} - ${CS101_ASSIGNMENTS[1].name}`);
    } else {
      setSelectedFile1('');
      setSelectedFile2('');
    }
    setHighlightedLines1([]);
    setHighlightedLines2([]);
  };

  // Handle line click in editor 1
  const handleLineClick1 = (lineNumber: number) => {
    const matchingLines = getMatchingLines(selectedFile1, selectedFile2, lineNumber);
    setHighlightedLines2(matchingLines);
    setHighlightedLines1([lineNumber]);
  };

  // Handle line click in editor 2
  const handleLineClick2 = (lineNumber: number) => {
    const matchingLines = getMatchingLines(selectedFile2, selectedFile1, lineNumber);
    setHighlightedLines1(matchingLines);
    setHighlightedLines2([lineNumber]);
  };

  // Get plagiarized lines for each file
  const plagiarizedLines1 = selectedFile1 && selectedFile2 
    ? getPlagiarizedLines(selectedFile1, selectedFile2)
    : [];
  const plagiarizedLines2 = selectedFile1 && selectedFile2
    ? getPlagiarizedLines(selectedFile2, selectedFile1)
    : [];

  // Get similarity score between the two files
  const similarityScore = selectedFile1 && selectedFile2 
    ? getSimilarityScore(selectedFile1, selectedFile2)
    : null;

  // Get severity and styling for similarity score
  const getSimilarityDisplay = (score: number) => {
    const severity = getPlagiarismSeverity(score === 100 ? 0 : score);
    
    let bgColor = '';
    let textColor = 'text-white';
    let icon = null;
    let label = '';

    if (score === 100) {
      bgColor = 'bg-purple-600';
      label = 'Identical Files';
    } else {
      switch (severity) {
        case 'safe':
          bgColor = 'bg-green-600';
          textColor = 'text-white';
          icon = <CheckCircle size={20} />;
          label = 'Safe';
          break;
        case 'low':
          bgColor = 'bg-blue-500';
          textColor = 'text-white';
          icon = <Info size={20} />;
          label = 'Low Similarity';
          break;
        case 'medium':
          bgColor = 'bg-yellow-600';
          textColor = 'text-white';
          icon = <AlertCircle size={20} />;
          label = 'Medium Similarity';
          break;
        case 'high':
          bgColor = 'bg-red-600';
          textColor = 'text-white';
          icon = <AlertTriangle size={20} />;
          label = 'High Similarity';
          break;
      }
    }

    return { bgColor, textColor, icon, label };
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="size-full bg-[#cc0000] relative">
        <PanelGroup direction="horizontal">
          {/* Left Sidebar - File Explorer */}
          <Panel defaultSize={20} minSize={15} maxSize={40}>
            <FileExplorer 
              onFileSelect={setSelectedFile1} 
              selectedCourse={selectedCourse} 
              selectedAssignment={explorerAssignment}
              onAssignmentChange={handleExplorerAssignmentChange}
            />
          </Panel>
          
          <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />
          
          {/* Right Side - Split Editor */}
          <Panel defaultSize={80} minSize={60}>
            <div className="h-full flex flex-col relative">
              <PanelGroup direction="horizontal" className="flex-1">
                {/* Left Editor */}
                <Panel defaultSize={50} minSize={30}>
                  <CodeEditor 
                    fileName={selectedFile1}
                    readOnly={true}
                    onFileDrop={setSelectedFile1}
                    assignmentDropdown={
                      isCS101 && explorerAssignment === '1' ? (
                        <select
                          value={selectedFile1}
                          onChange={(e) => setSelectedFile1(e.target.value)}
                          className="bg-[#fffdde] text-[#1a1a1a] px-3 py-1 rounded border-none outline-none cursor-pointer text-sm"
                        >
                          {CS101_ASSIGNMENTS.map((assignment) => {
                            const displayName = `${assignment.student} - ${assignment.name}`;
                            return (
                              <option key={displayName} value={displayName}>
                                {displayName}
                              </option>
                            );
                          })}
                        </select>
                      ) : selectedFile1 ? (
                        <span className="text-[#fffdde]">{selectedFile1}</span>
                      ) : (
                        <span className="text-[#fffdde]">No file selected</span>
                      )
                    }
                    highlightedLines={highlightedLines1}
                    onLineClick={handleLineClick1}
                    plagiarizedLines={plagiarizedLines1}
                  />
                </Panel>

                <PanelResizeHandle className="w-[1px] bg-[#ee2222] hover:bg-[#ff4444] transition-colors" />

                {/* Right Editor */}
                <Panel defaultSize={50} minSize={30}>
                  <CodeEditor 
                    fileName={selectedFile2}
                    readOnly={true}
                    onFileDrop={setSelectedFile2}
                    assignmentDropdown={
                      isCS101 && explorerAssignment === '1' ? (
                        <select
                          value={selectedFile2}
                          onChange={(e) => setSelectedFile2(e.target.value)}
                          className="bg-[#fffdde] text-[#1a1a1a] px-3 py-1 rounded border-none outline-none cursor-pointer text-sm"
                        >
                          {CS101_ASSIGNMENTS.map((assignment) => {
                            const displayName = `${assignment.student} - ${assignment.name}`;
                            return (
                              <option key={displayName} value={displayName}>
                                {displayName}
                              </option>
                            );
                          })}
                        </select>
                      ) : selectedFile2 ? (
                        <span className="text-[#fffdde]">{selectedFile2}</span>
                      ) : (
                        <span className="text-[#fffdde]">No file selected</span>
                      )
                    }
                    highlightedLines={highlightedLines2}
                    onLineClick={handleLineClick2}
                    plagiarizedLines={plagiarizedLines2}
                  />
                </Panel>
              </PanelGroup>

              {/* Similarity Score Bar - positioned above the status bars */}
              {similarityScore !== null && (() => {
                const display = getSimilarityDisplay(similarityScore);
                return (
                  <div className={`absolute bottom-[25px] left-0 right-0 ${display.bgColor} ${display.textColor} py-2 px-4 flex items-center justify-center gap-2 text-sm font-semibold z-10 h-[34px]`}>
                    {display.icon && <span className="flex-shrink-0">{display.icon}</span>}
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{similarityScore.toFixed(2)}%</span>
                      <span className="uppercase tracking-wider">{display.label}</span>
                    </div>
                  </div>
                );
              })()}
            </div>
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
                  <p>On the left sidebar, you'll find a file explorer showing all student submissions. Click on any student's folder to browse their submitted files. Use the assignment dropdown to switch between different assignments.</p>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Plagiarism Detection</h3>
                  <p className="mb-2">The system automatically detects and highlights plagiarized code between submissions:</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm">
                    <li><strong>Red-highlighted lines:</strong> Lines with high similarity to the other file</li>
                    <li><strong>Click on a red line:</strong> Automatically highlights and scrolls to matching lines in the other editor</li>
                    <li><strong>Yellow-highlighted lines:</strong> Lines currently selected as matches</li>
                    <li><strong>Status bar:</strong> Shows the total count of plagiarized lines detected</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Plagiarism Indicators</h3>
                  <p className="mb-2">Files in the explorer display color-coded icons indicating their similarity level with other submissions:</p>
                  <div className="bg-[#f0edce] p-3 rounded space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-green-600 flex-shrink-0">✓</span>
                      <span><strong>Green Check:</strong> Safe (&lt;1% similarity)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-blue-500 flex-shrink-0">ⓘ</span>
                      <span><strong>Blue Info:</strong> Low (1-3% similarity)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-600 flex-shrink-0">⚠</span>
                      <span><strong>Yellow Warning:</strong> Medium (3-5% similarity)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-red-600 flex-shrink-0">🛑</span>
                      <span><strong>Red Alert:</strong> High (&gt;5% similarity)</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">File Selection</h3>
                  <p>Each editor panel has its own dropdown at the top. You can independently select different submissions for each panel, allowing you to compare different students' work side-by-side. You can also drag files from the explorer and drop them into either editor panel.</p>
                </div>
                <div>
                  <h3 className="font-bold text-lg mb-1">Resizable Panels</h3>
                  <p>Drag the vertical dividers between panels to resize them. This gives you flexibility to focus on one section or view multiple sections equally.</p>
                </div>
              </div>
            </div>
          }
        />
      </div>
    </DndProvider>
  );
}