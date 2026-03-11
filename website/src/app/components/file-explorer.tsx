import { useState } from 'react';
import { useDrag } from 'react-dnd';
import { ChevronRight, ChevronDown, Folder, File, FolderOpen, AlertTriangle, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { CS101_ASSIGNMENTS, getPlagiarismSeverity } from '../utils/assignment-files';

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  plagiarismScore?: number;
}

interface FileItemProps {
  node: FileNode;
  level: number;
  onFileSelect: (fileName: string) => void;
  parentPath?: string;
  showPlagiarismIcons?: boolean;
}

const FileItem = ({ node, level, onFileSelect, parentPath = '', showPlagiarismIcons = false }: FileItemProps) => {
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

  // Get plagiarism icon and color
  const getPlagiarismIcon = (score?: number) => {
    if (!score) return null;
    const severity = getPlagiarismSeverity(score);
    
    switch (severity) {
      case 'safe':
        return <CheckCircle size={16} className="text-green-600" />;
      case 'low':
        return <Info size={16} className="text-blue-500" />;
      case 'medium':
        return <AlertCircle size={16} className="text-yellow-600" />;
      case 'high':
        return <AlertTriangle size={16} className="text-red-600" />;
    }
  };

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
        
        <span className="text-[#1a1a1a] text-sm flex-1">{node.name}</span>
        
        {/* Show plagiarism icon for files */}
        {showPlagiarismIcons && node.type === 'file' && node.plagiarismScore !== undefined && (
          <span className="flex-shrink-0" title={`${node.plagiarismScore.toFixed(2)}% similarity`}>
            {getPlagiarismIcon(node.plagiarismScore)}
          </span>
        )}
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
              showPlagiarismIcons={showPlagiarismIcons}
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
  onAssignmentChange?: (assignment: string) => void;
}

export function FileExplorer({ onFileSelect, selectedCourse = 'CS101', selectedAssignment = '1', onAssignmentChange }: FileExplorerProps) {
  // File tree data - only for CS101 assignment 1, use the actual assignment files
  const fileTree: FileNode[] = selectedCourse === 'CS101' && selectedAssignment === '1'
    ? CS101_ASSIGNMENTS.map(assignment => ({
        name: `${assignment.student} - ${assignment.name}`,
        type: 'file' as const,
        plagiarismScore: assignment.plagiarismScore,
      }))
    : [];

  const assignments = ['1', '2', '3'];

  return (
    <div className="h-full bg-[#fffdde] flex flex-col">
      <div className="px-4 py-2 text-xs text-[#1a1a1a] uppercase tracking-wider border-b border-[#f0edce] flex-shrink-0">
        Explorer - {selectedCourse}
      </div>
      
      {/* Assignment Dropdown */}
      {(selectedCourse === 'CS101' || selectedCourse === 'CS201') && (
        <div className="px-4 py-2 border-b border-[#f0edce] flex-shrink-0">
          <label className="text-xs text-[#1a1a1a] mb-1 block">Assignment</label>
          <select
            value={selectedAssignment}
            onChange={(e) => onAssignmentChange?.(e.target.value)}
            className="w-full px-2 py-1 text-sm bg-[#fffdde] text-[#1a1a1a] border border-[#cc0000] rounded focus:outline-none focus:ring-1 focus:ring-[#cc0000]"
          >
            {assignments.map((assignment) => (
              <option key={assignment} value={assignment}>
                Assignment {assignment}
              </option>
            ))}
          </select>
        </div>
      )}
      
      <div className="flex-1">
        <div className="py-2">
          {fileTree.length > 0 ? (
            fileTree.map((node, index) => (
              <FileItem 
                key={index} 
                node={node} 
                level={0} 
                onFileSelect={onFileSelect}
                showPlagiarismIcons={selectedCourse === 'CS101' && selectedAssignment === '1'}
              />
            ))
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-[#1a1a1a]/50 text-sm italic">
                No submissions for Assignment {selectedAssignment}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}