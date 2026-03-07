import { useState } from 'react';
import { HomePage } from '@/app/components/home-page';
import { StudentView } from '@/app/components/student-view';
import { TeacherPortal } from '@/app/components/teacher-portal';

type ViewType = 'home' | 'student' | 'teacher';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');

  const handleStudentSignIn = () => {
    setCurrentView('student');
  };

  const handleTeacherSignIn = () => {
    setCurrentView('teacher');
  };

  const handleSignOut = () => {
    setCurrentView('home');
  };

  return (
    <div className="size-full">
      {currentView === 'home' && (
        <HomePage 
          onStudentSignIn={handleStudentSignIn}
          onTeacherSignIn={handleTeacherSignIn}
        />
      )}
      {currentView === 'student' && (
        <StudentView onSignOut={handleSignOut} />
      )}
      {currentView === 'teacher' && (
        <TeacherPortal onSignOut={handleSignOut} />
      )}
    </div>
  );
}