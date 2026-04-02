import { Save, Users, Calendar, BookOpen } from 'lucide-react';
import { HelpButton } from './help-button';
import { useState, useEffect } from 'react';

interface ClassSettingsProps {
  selectedCourse: string;
}

export function ClassSettings({ selectedCourse }: ClassSettingsProps) {
  const courseInfo = {
    CS103: {
      name: 'Introduction to Programming',
      semester: 'Spring 2026',
      students: 25,
      assignments: 8,
    },
    CS101: {
      name: 'Introduction to Programming',
      semester: 'Spring 2026',
      students: 25,
      assignments: 8,
    },
    CS201: {
      name: 'Data Structures',
      semester: 'Spring 2026',
      students: 20,
      assignments: 6,
    },
  };

  const info = courseInfo[selectedCourse as keyof typeof courseInfo] ?? {
    name: selectedCourse,
    semester: 'Spring 2026',
    students: 0,
    assignments: 0,
  };

  // Controlled form state that updates when course changes
  const [courseName, setCourseName] = useState(info.name);
  const [semester, setSemester] = useState(info.semester);

  // Update form fields when selectedCourse changes
  useEffect(() => {
    setCourseName(info.name);
    setSemester(info.semester);
  }, [selectedCourse, info.name, info.semester]);

  return (
    <div className="size-full bg-[#cc0000] p-6 overflow-auto relative">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold text-[#fffdde] mb-6">Class Settings</h2>

        {/* Course Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#fffdde] rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={20} className="text-[#cc0000]" />
              <span className="text-sm text-[#1a1a1a]/70">Course</span>
            </div>
            <p className="text-2xl font-bold text-[#cc0000]">{selectedCourse}</p>
          </div>

          <div className="bg-[#fffdde] rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar size={20} className="text-[#cc0000]" />
              <span className="text-sm text-[#1a1a1a]/70">Semester</span>
            </div>
            <p className="text-lg font-bold text-[#cc0000]">{info.semester}</p>
          </div>

          <div className="bg-[#fffdde] rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users size={20} className="text-[#cc0000]" />
              <span className="text-sm text-[#1a1a1a]/70">Students</span>
            </div>
            <p className="text-2xl font-bold text-[#cc0000]">{info.students}</p>
          </div>

          <div className="bg-[#fffdde] rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={20} className="text-[#cc0000]" />
              <span className="text-sm text-[#1a1a1a]/70">Assignments</span>
            </div>
            <p className="text-2xl font-bold text-[#cc0000]">{info.assignments}</p>
          </div>
        </div>

        {/* Settings Form */}
        <div className="bg-[#fffdde] rounded-lg p-6">
          <h3 className="text-xl font-bold text-[#1a1a1a] mb-6">Course Configuration</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-[#1a1a1a] font-semibold mb-2">
                Course Name
              </label>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="w-full px-4 py-2 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] bg-[#fffdde] text-[#1a1a1a]"
              />
            </div>

            <div>
              <label className="block text-[#1a1a1a] font-semibold mb-2">
                Semester
              </label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-4 py-2 border-2 border-[#cc0000] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#cc0000] bg-[#fffdde] text-[#1a1a1a]"
              />
            </div>

            <button
              className="w-full bg-[#cc0000] text-[#fffdde] py-3 rounded-lg font-semibold
                hover:bg-[#dd1111] transition-colors flex items-center justify-center gap-2"
            >
              <Save size={20} />
              Save Settings
            </button>
          </div>
        </div>
      </div>

      <HelpButton
        title="Class Settings Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              The Class Settings page allows you to view course information and configure course details. Here's what you can do:
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Course Overview Cards</h3>
                <p>At the top, you'll see four cards displaying key information about the selected course: the course code, current semester, total number of enrolled students, and the number of assignments created.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Course Configuration</h3>
                <p>The main form allows you to edit the course name and semester information. Make your changes in the text fields provided.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Course Name</h3>
                <p>Update the full name of the course (e.g., "Introduction to Programming" or "Data Structures").</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Semester</h3>
                <p>Specify the semester and year for this course offering (e.g., "Spring 2026").</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Save Settings</h3>
                <p>Click the "Save Settings" button at the bottom to save any changes you've made to the course configuration.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}