import { useState, useRef, useEffect } from 'react';
import { useDrop } from 'react-dnd';
import { getAssignmentContent } from '../utils/assignment-files';

interface CodeEditorProps {
  fileName: string;
  contentOverride?: string;
  initialContent?: string;
  onFileDrop?: (fileName: string) => void;
  editorId?: string;
  assignmentDropdown?: React.ReactNode;
  readOnly?: boolean;
  otherFileName?: string; // For plagiarism detection
  highlightedLines?: number[]; // Lines to highlight from other editor
  onLineClick?: (lineNumber: number) => void; // When a plagiarized line is clicked
  plagiarizedLines?: number[]; // Lines that are plagiarized in this file
  blockHighlights?: Record<number, number>; // line -> block id for colorized matching blocks
  matchIntensity?: 'high' | 'medium' | 'low';
}

// Move this function outside the component to avoid initialization issues
const getDefaultContent = (fileName: string) => {
  // Extract student number and assignment number from file name
  // Format: "Student X - Assignment Y.zip"
  const studentMatch = fileName.match(/Student (\d+)/);
  const assignmentMatch = fileName.match(/Assignment (\d+)/);
  
  const studentNum = studentMatch ? studentMatch[1] : '1';
  const assignmentNum = assignmentMatch ? assignmentMatch[1] : '1';

  // Generate different content based on student number
  const contentVariations = [
    `import { useState } from 'react';

export default function Calculator() {
  const [value, setValue] = useState(0);
  
  const add = () => setValue(value + 1);
  const subtract = () => setValue(value - 1);
  const reset = () => setValue(0);
  
  return <div>Calculator Value: {value}</div>;
}`,
    `import { useState } from 'react';

export default function Calculator() {
  const [num, setNum] = useState(0);
  
  function increment() { setNum(num + 1); }
  function decrement() { setNum(num - 1); }
  function clear() { setNum(0); }
  
  return <div>Current: {num}</div>;
}`,
    `import { useState } from 'react';

export default function Calculator() {
  const [result, setResult] = useState(0);
  
  return (
    <div>
      <p>Result: {result}</p>
      <button onClick={() => setResult(result + 1)}>Add</button>
      <button onClick={() => setResult(result - 1)}>Subtract</button>
    </div>
  );
}`,
    `import { useState } from 'react';

export default function Calculator() {
  const [count, setCount] = useState(0);
  
  const handleAdd = () => setCount(count + 1);
  const handleSubtract = () => setCount(count - 1);
  const handleReset = () => setCount(0);
  
  return <div>Total: {count}</div>;
}`,
    `import { useState } from 'react';

export default function Calculator() {
  const [value, setValue] = useState(0);
  
  return (
    <div>
      <h1>Value: {value}</h1>
      <button onClick={() => setValue(v => v + 1)}>Plus</button>
      <button onClick={() => setValue(v => v - 1)}>Minus</button>
      <button onClick={() => setValue(0)}>Clear</button>
    </div>
  );
}`,
  ];

  const contentIndex = (parseInt(studentNum) - 1) % contentVariations.length;
  
  return `// ${fileName}\n// Student ${studentNum} - Assignment ${assignmentNum}\n\n${contentVariations[contentIndex]}`;
};

export function CodeEditor({ 
  fileName, 
  contentOverride,
  initialContent = '', 
  onFileDrop, 
  editorId, 
  assignmentDropdown, 
  readOnly = false,
  otherFileName,
  highlightedLines = [],
  onLineClick,
  plagiarizedLines = [],
  blockHighlights = {},
  matchIntensity = 'high'
}: CodeEditorProps) {
  // Get the actual content for the file or use default
  const actualContent = getAssignmentContent(fileName);
  const [content, setContent] = useState(contentOverride || (actualContent !== `// File not found: ${fileName}` ? actualContent : initialContent));
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Update content when fileName changes
  const [currentFileName, setCurrentFileName] = useState(fileName);
  if (currentFileName !== fileName) {
    setCurrentFileName(fileName);
    if (contentOverride !== undefined) {
      setContent(contentOverride);
    } else {
      const newContent = getAssignmentContent(fileName);
      if (newContent !== `// File not found: ${fileName}`) {
        setContent(newContent);
      } else {
        setContent(getDefaultContent(fileName));
      }
    }
  }

  useEffect(() => {
    if (contentOverride !== undefined) {
      setContent(contentOverride);
    }
  }, [contentOverride]);

  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: 'FILE',
      drop: (item: { name: string; type: string }) => {
        if (item.type === 'file' && onFileDrop) {
          onFileDrop(item.name);
        }
      },
      collect: (monitor) => ({
        isOver: !!monitor.isOver(),
      }),
    }),
    [onFileDrop]
  );

  // Auto-scroll to highlighted lines
  useEffect(() => {
    if (highlightedLines.length > 0 && scrollContainerRef.current) {
      const firstHighlightedLine = Math.min(...highlightedLines);
      const lineElement = scrollContainerRef.current.querySelector(`[data-line="${firstHighlightedLine}"]`);
      if (lineElement) {
        lineElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedLines]);

  const lines = content.split('\n');
  const blockPalette = [
    '34, 197, 94',
    '59, 130, 246',
    '234, 179, 8',
    '239, 68, 68',
    '168, 85, 247',
    '14, 165, 233',
    '16, 185, 129',
    '249, 115, 22',
    '236, 72, 153',
    '132, 204, 22',
  ];
  const tintByIntensity = {
    high: 'rgba(239, 68, 68, 0.26)',
    medium: 'rgba(245, 158, 11, 0.24)',
    low: 'rgba(59, 130, 246, 0.20)',
  };

  return (
    <div className="h-full flex flex-col bg-[#fffdde]" ref={drop}>
      {/* Tab */}
      <div 
        className="flex items-center bg-[#ee2222] border-b border-[#dd1111] flex-shrink-0"
        style={{
          backgroundColor: isOver ? '#ff4444' : '#ee2222',
          transition: 'background-color 0.2s',
        }}
      >
        <div className="px-4 py-2 text-sm bg-[#dd1111] border-r border-[#cc0000]">
          {assignmentDropdown || (
            <span className="text-[#fffdde]">{fileName || 'No file selected'}</span>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-auto min-h-0">
        {fileName ? (
          <div 
            ref={scrollContainerRef}
            className="w-full h-full bg-[#fffdde]"
          >
            <div className="font-mono text-sm">
              {lines.map((line, index) => {
                const lineNumber = index + 1;
                const isPlagiarized = plagiarizedLines.includes(lineNumber);
                const isHighlighted = highlightedLines.includes(lineNumber);
                const blockId = blockHighlights[lineNumber] || 0;
                const blockColor = blockId > 0 ? tintByIntensity[matchIntensity] : '';
                const blockAccent = blockId > 0
                  ? `rgb(${blockPalette[(blockId - 1) % blockPalette.length]})`
                  : '';
                
                return (
                  <div
                    key={index}
                    data-line={lineNumber}
                    className={`flex hover:bg-[#f0edce] transition-colors ${
                      isPlagiarized ? 'cursor-pointer' : ''
                    } ${
                      isHighlighted ? 'bg-yellow-200 hover:bg-yellow-300' : ''
                    } ${
                      isPlagiarized && !isHighlighted && !blockId ? 'bg-red-50' : ''
                    }`}
                    onClick={() => {
                      if (isPlagiarized && onLineClick) {
                        onLineClick(lineNumber);
                      }
                    }}
                    style={{
                      lineHeight: '1.6',
                      backgroundColor: !isHighlighted && blockColor ? blockColor : undefined,
                      boxShadow: !isHighlighted && blockAccent ? `inset 3px 0 0 ${blockAccent}` : undefined,
                    }}
                  >
                    {/* Line number */}
                    <div 
                      className={`flex-shrink-0 w-12 px-2 text-right select-none border-r ${
                        isPlagiarized 
                          ? 'bg-red-100 text-red-700 border-red-300' 
                          : isHighlighted
                          ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
                          : 'bg-[#f0edce] text-[#1a1a1a]/50 border-[#e0ddbe]'
                      }`}
                      style={{
                        backgroundColor: !isHighlighted && blockColor ? blockColor : undefined,
                        boxShadow: !isHighlighted && blockAccent ? `inset 3px 0 0 ${blockAccent}` : undefined,
                      }}
                    >
                      {lineNumber}
                    </div>
                    {/* Line content */}
                    <div className="flex-1 px-4 py-0">
                      <pre className="text-[#1a1a1a] m-0 whitespace-pre-wrap break-all">
                        {line || ' '}
                      </pre>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <p className="text-[#1a1a1a]/50 text-lg italic">No file selected</p>
          </div>
        )}
      </div>
      
      {/* Status bar */}
      <div className="flex items-center justify-between px-4 py-1 bg-[#ee2222] text-[#fffdde] text-xs flex-shrink-0">
        <div className="flex items-center gap-4">
          <span>Lines: {lines.length}</span>
          <span>UTF-8</span>
          {plagiarizedLines.length > 0 && (
            <span className="bg-red-700 px-2 py-0.5 rounded">
              {plagiarizedLines.length} plagiarized {plagiarizedLines.length === 1 ? 'line' : 'lines'}
            </span>
          )}
        </div>
        <span>{fileName ? content.length : 0} characters</span>
      </div>
    </div>
  );
}