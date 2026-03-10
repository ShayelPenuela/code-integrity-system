import { useState } from 'react';
import { HomePage } from '@/app/components/home-page';
import { StudentView } from '@/app/components/student-view';
import { TeacherPortal } from '@/app/components/teacher-portal';
import { TeacherSignIn } from '@/app/components/teacher-signin';
import { TeacherRegistration } from '@/app/components/teacher-registration';

type ViewType = 'home' | 'student' | 'teacher' | 'teacher-signin' | 'teacher-registration';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');

  const handleStudentSignIn = () => {
    setCurrentView('student');
  };

  const handleTeacherSignIn = () => {
    setCurrentView('teacher-signin');
  };

  const handleTeacherAuthenticated = () => {
    setCurrentView('teacher');
  };

  const handleCreateAccount = () => {
    setCurrentView('teacher-registration');
  };

  const handleRegistrationComplete = () => {
    setCurrentView('teacher-signin');
  };

  const handleSignOut = () => {
    setCurrentView('home');
  };

  const handleBackToHome = () => {
    setCurrentView('home');
  };

  const handleBackToSignIn = () => {
    setCurrentView('teacher-signin');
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
      {currentView === 'teacher-signin' && (
        <TeacherSignIn 
          onBack={handleBackToHome}
          onSignIn={handleTeacherAuthenticated}
          onCreateAccount={handleCreateAccount}
        />
      )}
      {currentView === 'teacher-registration' && (
        <TeacherRegistration 
          onBack={handleBackToSignIn}
          onRegistrationComplete={handleRegistrationComplete}
        />
      )}
      {currentView === 'teacher' && (
        <TeacherPortal onSignOut={handleSignOut} />
      )}
    </div>
  );
}