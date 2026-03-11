// Assignment file contents for CS101
// Force re-import by using explicit paths
import BakeryContent from '../../imports/Bakery.txt?raw';
import CounterSimulationContent from '../../imports/CounterSimulation.txt?raw';
import ModernBakeryContent from '../../imports/ModernBakery.txt?raw';
import ReactiveBakeryContent from '../../imports/ReactiveBakery.txt?raw';
import StoreSimulationContent from '../../imports/StoreSimulation.txt?raw';

// Debug: Log file contents to verify imports are correct
console.log('=== FILE IMPORT VERIFICATION ===');
console.log('BakeryContent first line:', BakeryContent.split('\n')[0]);
console.log('CounterSimulationContent first line:', CounterSimulationContent.split('\n')[0]);
console.log('ModernBakeryContent first line:', ModernBakeryContent.split('\n')[0]);
console.log('ReactiveBakeryContent first line:', ReactiveBakeryContent.split('\n')[0]);
console.log('StoreSimulationContent first line:', StoreSimulationContent.split('\n')[0]);
console.log('================================');

export interface AssignmentFile {
  name: string;
  content: string;
  student: string;
  plagiarismScore: number; // Highest similarity percentage with other submissions
}

export const CS101_ASSIGNMENTS: AssignmentFile[] = [
  {
    name: 'Bakery.java',
    content: BakeryContent,
    student: 'Student 1',
    plagiarismScore: 6.22 // vs StoreSimulation.java
  },
  {
    name: 'CounterSimulation.java',
    content: CounterSimulationContent,
    student: 'Student 2',
    plagiarismScore: 6.80 // vs StoreSimulation.java
  },
  {
    name: 'ReactiveBakery.java',
    content: ReactiveBakeryContent,
    student: 'Student 3',
    plagiarismScore: 1.12 // vs ModernBakery.java
  },
  {
    name: 'ModernBakery.java',
    content: ModernBakeryContent,
    student: 'Student 4',
    plagiarismScore: 1.71 // vs Bakery.java
  },
  {
    name: 'StoreSimulation.java',
    content: StoreSimulationContent,
    student: 'Student 5',
    plagiarismScore: 6.80 // vs CounterSimulation.java
  }
];

export function getAssignmentContent(fileName: string): string {
  const assignment = CS101_ASSIGNMENTS.find(a => 
    fileName.includes(a.name) || fileName.includes(a.student)
  );
  
  return assignment?.content || `// File not found: ${fileName}`;
}

export function getAssignmentByStudent(studentName: string): AssignmentFile | undefined {
  return CS101_ASSIGNMENTS.find(a => a.student === studentName);
}

export function getPlagiarismSeverity(score: number): 'safe' | 'low' | 'medium' | 'high' {
  if (score < 1) return 'safe';
  if (score < 3) return 'low';
  if (score < 5) return 'medium';
  return 'high';
}