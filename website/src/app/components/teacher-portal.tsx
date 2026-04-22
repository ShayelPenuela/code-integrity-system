import { useEffect, useState } from 'react';
import { LogOut, FileText, Settings, ClipboardList, Shield, FlaskConical, ArrowLeft } from 'lucide-react';
import { CodeComparisonView } from '@/app/components/code-comparison-view';
import { AssignmentsView } from '@/app/components/assignments-view';
import { ClassSettings } from '@/app/components/class-settings';
import { PlagiarismView } from '@/app/components/plagiarism-view';
import { ExternalInvestigationView } from '@/app/components/external-investigation-view';
import { ComparisonReport } from '@/app/types/comparison';

interface TeacherPortalProps {
  onSignOut: () => void;
  onBack: () => void;
}

type TabType = 'plagiarism' | 'external' | 'comparison' | 'assignments' | 'settings';

export function TeacherPortal({ onSignOut, onBack }: TeacherPortalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('plagiarism');
  const [selectedCourse, setSelectedCourse] = useState('CS103');
  const [selectedAssignment, setSelectedAssignment] = useState('1');
  const [comparisonReport, setComparisonReport] = useState<ComparisonReport | null>(null);

  const [courses, setCourses] = useState<{ id: string; name: string }[]>([]);

  const tabs = [
    { id: 'plagiarism' as TabType, label: 'Plagiarism Detection', icon: Shield },
    { id: 'external' as TabType, label: 'External Investigation', icon: FlaskConical },
    { id: 'comparison' as TabType, label: 'Code Comparison', icon: FileText },
    { id: 'assignments' as TabType, label: 'Assignments', icon: ClipboardList },
    { id: 'settings' as TabType, label: 'Class Settings', icon: Settings },
  ];

  useEffect(() => {
    fetch("https://unliquescent-helen-snowier.ngrok-free.dev/get_courses")
      .then(res => res.json())
      .then(data => {
        setCourses(data);

        // Optional: auto-select first course
        if (data.length > 0) {
          setSelectedCourse(data[0].id);
        }
      })
      .catch(err => {
        console.error("Failed to fetch courses:", err);
      });
  }, []);

  return (
    <div className="size-full bg-[#cc0000] flex flex-col">
      {/* Header */}
      <div className="bg-[#6D0808] px-6 py-4 border-b border-[#ee2222]">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-[#fffdde]">Teacher Portal</h1>
          <button
            onClick={onSignOut}
            className="flex items-center gap-2 px-4 py-2 bg-[#fffdde] text-[#1a1a1a] rounded hover:bg-[#f0edce] transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>

        {/* Back button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#fffdde] hover:text-[#fffdde]/80 mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          <span>Back to Portal</span>
        </button>

        {/* Course Selector */}
        <div className="flex items-center gap-4">
          <label className="text-[#fffdde] font-semibold">Course:</label>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="bg-[#fffdde] text-[#1a1a1a] px-4 py-2 rounded border-none outline-none cursor-pointer"
          >
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-[#dd1111] px-6 border-b border-[#ee2222]">
        <div className="flex gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 font-semibold transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-[#fffdde] bg-[#cc0000]'
                    : 'text-[#fffdde]/70 hover:text-[#fffdde] hover:bg-[#ee2222]'
                }`}
              >
                <Icon size={18} />
                {tab.label}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#fffdde]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'plagiarism' && (
          <PlagiarismView
            selectedCourse={selectedCourse}
            selectedAssignment={selectedAssignment}
            onReportReady={(report) => {
              setComparisonReport(report);
              setActiveTab('comparison');
            }}
          />
        )}
        {activeTab === 'external' && (
          <ExternalInvestigationView
            selectedCourse={selectedCourse}
            onReportReady={(report) => {
              setComparisonReport(report);
              setActiveTab('comparison');
            }}
          />
        )}
        {activeTab === 'comparison' && (
          <CodeComparisonView
            selectedCourse={selectedCourse}
            selectedAssignment={selectedAssignment}
            report={comparisonReport}
          />
        )}
        {activeTab === 'assignments' && <AssignmentsView selectedCourse={selectedCourse} selectedAssignment={selectedAssignment} />}
        {activeTab === 'settings' && <ClassSettings selectedCourse={selectedCourse} />}
      </div>
    </div>
  );
}