import { useEffect, useState } from 'react';
import { Plus, Search, BookOpen, Calendar, Edit2, LogOut as LeaveIcon, X } from 'lucide-react';
import { apiUrl } from '../utils/api';

interface Course {
  id: string;
  code: string;
  name: string;
  semester: string;
  year: string;
  instructor: string;
}

interface EnrolledCourse {
  id: string;
  code: string;
  name: string;
  semester: string;
  year: string;
}

interface TeacherWelcomeProps {
  onCourseSelect: (courseId: string) => void;
  teacherName: string;
  onSignOut: () => void;
}

export function TeacherWelcome({ onCourseSelect, teacherName, onSignOut }: TeacherWelcomeProps) {
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('fall');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCourse, setEditingCourse] = useState<string | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editYear, setEditYear] = useState('');
  

  // Available courses that teacher can join
  const [myCourses, setMyCourses] = useState<EnrolledCourse[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);

  useEffect(() => {
    fetch(apiUrl("/my_courses"), { credentials: "include" })
      .then(r => r.json())
      .then(setMyCourses);

    fetch(apiUrl("/available_courses"), { credentials: "include" })
      .then(r => r.json())
      .then(setAvailableCourses);
  }, []);

  

  // Generate year options (current year and next 5 years)
  const currentYear = 2026;
  const yearOptions = Array.from({ length: 6 }, (_, i) => (currentYear + i).toString());

  // Filter courses by search query and exclude already enrolled courses
  const filteredCourses = availableCourses.filter(course => {
    const isEnrolled = myCourses.some(ec => ec.id === course.id);
    const matchesSearch =
      course.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.name.toLowerCase().includes(searchQuery.toLowerCase());
    return !isEnrolled && matchesSearch;
  });

  const refreshAll = async () => {
    const [myRes, availRes] = await Promise.all([
      fetch(apiUrl("/my_courses"), { credentials: "include" }),
      fetch(apiUrl("/available_courses"), { credentials: "include" }),
    ]);

    setMyCourses(await myRes.json());
    setAvailableCourses(await availRes.json());
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!courseName.trim() || !courseCode.trim()) {
      alert("Fill all fields");
      return;
    }

    try {
      const response = await fetch(apiUrl("/create_course"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          course_name: courseName,
          course_code: courseCode,
          semester: selectedSemester.charAt(0).toUpperCase() + selectedSemester.slice(1),
          year: parseInt(selectedYear),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        console.error(result);
        alert("Failed to create course");
        return;
      }

      await refreshAll();

    } catch (err) {
      console.error(err);
      alert("Server error");
    }
  };

  

  const handleJoinCourse = async (course: Course) => {
    try {
      await fetch(apiUrl("/join_course"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ course_id: course.id }),
      });

      // refresh from backend
      await refreshAll();

    } catch (err) {
      console.error(err);
      alert("Failed to join course");
    }
  };

  const handleStartEdit = (course: EnrolledCourse) => {
    setEditingCourse(course.id);
    setEditCode(course.code);
    setEditName(course.name);
    setEditSemester(course.semester.toLowerCase());
    setEditYear(course.year);
  };

  const handleSaveEdit = async (courseId: string) => {
    try {
      await fetch(apiUrl("/update_course"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          course_id: courseId,
          code: editCode,
          name: editName,
          semester: editSemester,
          year: editYear,
        }),
      });

      await refreshAll();   // ✅ needed
      setEditingCourse(null);

    } catch (err) {
      console.error(err);
      alert("Failed to update course");
    }
  };

  const handleCancelEdit = () => {
    setEditingCourse(null);
    setEditCode('');
    setEditName('');
    setEditSemester('');
    setEditYear('');
  };

  const handleLeaveCourse = async (courseId: string) => {
    if (!confirm("Leave this course?")) return;

    try {
      await fetch(apiUrl("/leave_course"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ course_id: courseId }),
      });

      await refreshAll();

    } catch (err) {
      console.error(err);
      alert("Failed to leave course");
    }
  };

  return (
    <div className="size-full bg-[#cc0000] flex flex-col overflow-auto">
      {/* Header Banner */}
      <div className="bg-[#6D0808] px-6 py-8 border-b border-[#ee2222] rounded-b-[40px]">
        <div className="relative max-w-6xl mx-auto">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-[#fffdde] mb-2">Welcome!</h1>
            <p className="text-[#fffdde]/80">Select a course to access the Teacher Portal</p>
          </div>
          <button
            onClick={onSignOut}
            className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-2 bg-[#fffdde] text-[#1a1a1a] rounded hover:bg-[#f0edce] transition-colors"
          >
            <LeaveIcon size={18} />
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex-1 px-8 py-8 max-w-6xl w-full mx-auto">
        {/* Current Courses Section - Always show */}
        <div className="mb-8 bg-[#fffdde] rounded-lg p-6 shadow-lg">
          <h2 className="text-2xl font-bold text-[#cc0000] mb-4">Current Courses</h2>
          {myCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCourses.map(course => (
                <div
                  key={course.id}
                  className="border-2 border-[#cc0000]/20 rounded-lg p-4 hover:border-[#cc0000] transition-colors"
                >
                  {editingCourse === course.id ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[#1a1a1a] font-semibold mb-1 text-sm">Course Code</label>
                        <input
                          type="text"
                          value={editCode}
                          onChange={(e) => setEditCode(e.target.value)}
                          className="w-full px-3 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[#1a1a1a] font-semibold mb-1 text-sm">Course Name</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[#1a1a1a] font-semibold mb-1 text-sm">Semester</label>
                        <div className="grid grid-cols-2 gap-2">
                          {['fall', 'winter', 'spring', 'summer'].map((semester) => (
                            <label
                              key={semester}
                              className={`flex items-center gap-2 px-3 py-2 border-2 rounded-lg cursor-pointer transition-colors text-sm ${
                                editSemester === semester
                                  ? 'border-[#cc0000] bg-[#cc0000]/10'
                                  : 'border-[#cc0000]/20 hover:border-[#cc0000]/40'
                              }`}
                            >
                              <input
                                type="radio"
                                name="editSemester"
                                value={semester}
                                checked={editSemester === semester}
                                onChange={(e) => setEditSemester(e.target.value)}
                                className="w-3 h-3 accent-[#cc0000]"
                              />
                              <span className="text-[#1a1a1a] font-medium capitalize">{semester}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#1a1a1a] font-semibold mb-1 text-sm">Year</label>
                        <select
                          value={editYear}
                          onChange={(e) => setEditYear(e.target.value)}
                          className="w-full px-3 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-sm"
                        >
                          {yearOptions.map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => handleSaveEdit(course.id)}
                          className="flex-1 bg-[#cc0000] text-[#fffdde] px-3 py-2 rounded-lg font-semibold hover:bg-[#dd1111] transition-colors text-sm"
                        >
                          Save
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="flex-1 bg-[#1a1a1a] text-[#fffdde] px-3 py-2 rounded-lg font-semibold hover:bg-[#2a2a2a] transition-colors text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mb-3">
                        <h3 className="font-bold text-[#cc0000] text-lg">{course.code}</h3>
                        <p className="text-[#1a1a1a] font-medium">{course.name}</p>
                        <div className="flex items-center gap-2 text-sm text-[#1a1a1a]/70 mt-1">
                          <Calendar size={14} />
                          <span>{course.semester} {course.year}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onCourseSelect(course.code)}
                          className="flex-1 bg-[#cc0000] text-[#fffdde] px-4 py-2 rounded-lg font-semibold hover:bg-[#dd1111] transition-colors"
                        >
                          View Course
                        </button>
                        <button
                          onClick={() => handleStartEdit(course)}
                          className="bg-[#cc0000] text-[#fffdde] px-3 py-2 rounded-lg hover:bg-[#dd1111] transition-colors"
                          title="Edit Course"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleLeaveCourse(course.id)}
                          className="bg-[#cc0000] text-[#fffdde] px-3 py-2 rounded-lg hover:bg-[#dd1111] transition-colors"
                          title="Leave Course"
                        >
                          <LeaveIcon size={16} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[#1a1a1a]/60">
              <BookOpen size={48} className="mx-auto mb-4 text-[#cc0000]/40" />
              <p className="text-lg">You are not part of a course. Create a new one, or join an existing one below!</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Create New Course Section */}
          <div className="bg-[#fffdde] rounded-lg p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-[#cc0000] rounded-lg">
                <Plus className="text-[#fffdde]" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-[#cc0000]">Create New Course</h2>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-[#1a1a1a] font-semibold mb-2">Course Code</label>
                <input
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="e.g., CS301"
                  className="w-full px-4 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-black"
                  required
                />
              </div>

              <div>
                <label className="block text-[#1a1a1a] font-semibold mb-2">Course Name</label>
                <input
                  type="text"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="e.g., Advanced Programming"
                  className="w-full px-4 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-black"
                  required
                />
              </div>

              <div>
                <label className="block text-[#1a1a1a] font-semibold mb-2">Semester</label>
                <div className="grid grid-cols-2 gap-3">
                  {['fall', 'winter', 'spring', 'summer'].map((semester) => (
                    <label
                      key={semester}
                      className={`flex items-center gap-2 px-4 py-3 border-2 rounded-lg cursor-pointer transition-colors ${
                        selectedSemester === semester
                          ? 'border-[#cc0000] bg-[#cc0000]/10'
                          : 'border-[#cc0000]/20 hover:border-[#cc0000]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="semester"
                        value={semester}
                        checked={selectedSemester === semester}
                        onChange={(e) => setSelectedSemester(e.target.value)}
                        className="w-4 h-4 accent-[#cc0000]"
                      />
                      <span className="text-[#1a1a1a] font-medium capitalize">{semester}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#1a1a1a] font-semibold mb-2">Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full px-3 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-sm text-black"
                >
                  {yearOptions.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-[#cc0000] text-[#fffdde] px-6 py-3 rounded-lg font-semibold hover:bg-[#dd1111] transition-colors"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCourseCode('');
                    setCourseName('');
                    setSelectedSemester('fall');
                    setSelectedYear('2026');
                  }}
                  className="flex-1 bg-[#1a1a1a] text-[#fffdde] px-6 py-3 rounded-lg font-semibold hover:bg-[#2a2a2a] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>

          {/* Join Existing Course Section */}
          <div className="bg-[#fffdde] rounded-lg p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-[#cc0000] rounded-lg">
                <BookOpen className="text-[#fffdde]" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-[#cc0000]">Join Existing Course</h2>
            </div>

            <div className="space-y-4">
              <p className="text-[#1a1a1a]">Search and join courses available in your institution.</p>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#cc0000]/50" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by course name or code..."
                  className="w-full pl-10 pr-4 py-2 border-2 border-[#cc0000]/20 rounded-lg outline-none focus:border-[#cc0000] transition-colors text-black"
                />
              </div>

              {/* Available Courses List */}
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {filteredCourses.length > 0 ? (
                  filteredCourses.map((course) => (
                    <div
                      key={course.id}
                      className="border-2 border-[#cc0000]/20 rounded-lg p-4 hover:border-[#cc0000] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="font-bold text-[#cc0000] text-lg">{course.code}</h3>
                          <p className="text-[#1a1a1a] font-medium mb-2">{course.name}</p>
                          <div className="flex items-center gap-2 text-sm text-[#1a1a1a]/70">
                            <Calendar size={14} />
                            <span>{course.semester} {course.year}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleJoinCourse(course)}
                          className="bg-[#cc0000] text-[#fffdde] px-4 py-2 rounded-lg font-semibold hover:bg-[#dd1111] transition-colors whitespace-nowrap"
                        >
                          Join Course
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-[#1a1a1a]/50">
                    <p>No courses found matching "{searchQuery}"</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-[#fffdde] rounded-lg p-6 shadow-lg">
          <h3 className="text-xl font-bold text-[#cc0000] mb-3">Getting Started</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[#1a1a1a]">
            <div>
              <div className="font-semibold mb-1">1. Create or Join</div>
              <p className="text-sm">Create a new course or join an existing one to get started.</p>
            </div>
            <div>
              <div className="font-semibold mb-1">2. Access Portal</div>
              <p className="text-sm">Once joined, you'll access the Teacher Portal with all tools.</p>
            </div>
            <div>
              <div className="font-semibold mb-1">3. Manage Students</div>
              <p className="text-sm">Review submissions, detect plagiarism, and manage assignments.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}