import { useState } from 'react';
import { useDrop } from 'react-dnd';

interface CodeEditorProps {
  fileName: string;
  initialContent?: string;
  onFileDrop?: (fileName: string) => void;
  editorId?: string;
  assignmentDropdown?: React.ReactNode;
  readOnly?: boolean;
}

export function CodeEditor({ fileName, initialContent = '', onFileDrop, editorId, assignmentDropdown, readOnly = false }: CodeEditorProps) {
  const [content, setContent] = useState(initialContent);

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

  const defaultContent = getDefaultContent(fileName);

  return (
    <div className="h-full flex flex-col bg-[#fffdde]" ref={drop}>
      {/* Tab */}
      <div 
        className="flex items-center bg-[#ee2222] border-b border-[#dd1111]"
        style={{
          backgroundColor: isOver ? '#ff4444' : '#ee2222',
          transition: 'background-color 0.2s',
        }}
      >
        <div className="px-4 py-2 text-sm bg-[#dd1111] border-r border-[#cc0000]">
          {assignmentDropdown || (
            <span className="text-[#fffdde]">{fileName}</span>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-auto">
        <textarea
          className="w-full h-full bg-[#fffdde] text-[#cc0000] p-4 font-mono text-sm resize-none outline-none"
          style={{ 
            lineHeight: '1.6',
            tabSize: 2,
          }}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
          readOnly={readOnly}
        />
      </div>
      
      {/* Status bar */}
      <div className="flex items-center justify-between px-4 py-1 bg-[#ee2222] text-[#fffdde] text-xs">
        <div className="flex items-center gap-4">
          <span>Ln 1, Col 1</span>
          <span>UTF-8</span>
        </div>
        <span>{content.length} characters</span>
      </div>
    </div>
  );
}