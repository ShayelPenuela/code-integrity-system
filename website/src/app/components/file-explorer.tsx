import { useState } from 'react';
import { useDrag } from 'react-dnd';
import { ChevronRight, ChevronDown, Folder, File, FolderOpen } from 'lucide-react';

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
}

interface FileItemProps {
  node: FileNode;
  level: number;
  onFileSelect: (fileName: string) => void;
  parentPath?: string;
}

const FileItem = ({ node, level, onFileSelect, parentPath = '' }: FileItemProps) => {
  const [isExpanded, setIsExpanded] = useState(level === 0);
  
  const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;

  const handleClick = () => {
    if (node.type === 'folder') {
      setIsExpanded(!isExpanded);
    } else {
      onFileSelect(fullPath);
    }
  };

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: 'FILE',
      item: { name: fullPath, type: node.type },
      canDrag: node.type === 'file',
      collect: (monitor) => ({
        isDragging: !!monitor.isDragging(),
      }),
    }),
    [fullPath, node.type]
  );

  return (
    <div>
      <div
        ref={node.type === 'file' ? drag : null}
        className="flex items-center gap-1 px-2 py-1 hover:bg-[#f0edce] cursor-pointer select-none"
        style={{ 
          paddingLeft: `${level * 16 + 8}px`,
          opacity: isDragging ? 0.5 : 1,
        }}
        onClick={handleClick}
      >
        {node.type === 'folder' && (
          <span className="text-[#1a1a1a] w-4 h-4 flex-shrink-0">
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        )}
        {node.type === 'file' && <span className="w-4 h-4 flex-shrink-0" />}
        
        <span className="text-[#1a1a1a] w-4 h-4 flex-shrink-0">
          {node.type === 'folder' ? (
            isExpanded ? <FolderOpen size={16} /> : <Folder size={16} />
          ) : (
            <File size={16} />
          )}
        </span>
        
        <span className="text-[#1a1a1a] text-sm">{node.name}</span>
      </div>
      
      {node.type === 'folder' && isExpanded && node.children && (
        <div>
          {node.children.map((child, index) => (
            <FileItem
              key={`${child.name}-${index}`}
              node={child}
              level={level + 1}
              onFileSelect={onFileSelect}
              parentPath={fullPath}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface FileExplorerProps {
  onFileSelect: (fileName: string) => void;
  selectedCourse?: string;
  selectedAssignment?: string;
}

export function FileExplorer({ onFileSelect, selectedCourse = 'CS101', selectedAssignment = '1' }: FileExplorerProps) {
  // File tree data - each student has one zip file for the selected assignment
  const fileTree: FileNode[] = [
    { name: `Student 1 - Assignment ${selectedAssignment}.zip`, type: 'file' },
    { name: `Student 2 - Assignment ${selectedAssignment}.zip`, type: 'file' },
    { name: `Student 3 - Assignment ${selectedAssignment}.zip`, type: 'file' },
    { name: `Student 4 - Assignment ${selectedAssignment}.zip`, type: 'file' },
    { name: `Student 5 - Assignment ${selectedAssignment}.zip`, type: 'file' },
  ];

  return (
    <div className="h-full bg-[#fffdde] overflow-auto">
      <div className="px-4 py-2 text-xs text-[#1a1a1a] uppercase tracking-wider border-b border-[#f0edce]">
        Explorer - {selectedCourse}
      </div>
      <div className="py-2">
        {fileTree.map((node, index) => (
          <FileItem key={index} node={node} level={0} onFileSelect={onFileSelect} />
        ))}
      </div>
    </div>
  );
}