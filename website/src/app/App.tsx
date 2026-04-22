import { useState } from 'react';
import { HomePage } from '@/app/components/home-page';
import { StudentView } from '@/app/components/student-view';
import { TeacherPortal } from '@/app/components/teacher-portal';
import { TeacherSignIn } from '@/app/components/teacher-signin';
import { TeacherRegistration } from '@/app/components/teacher-registration';
import { TeacherWelcome } from '@/app/components/teacher-welcome';

type ViewType = 'home' | 'student' | 'teacher' | 'teacher-signin' | 'teacher-registration' | 'teacher-welcome';

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null); // New State

  const handleStudentSignIn = () => {
    setCurrentView('student');
  };

  const handleTeacherSignIn = () => {
    setCurrentView('teacher-signin');
  };

  const handleTeacherAuthenticated = () => {
    setCurrentView('teacher-welcome');
  };

  // Change the selected view to teacher
  const handleCourseSelected = (courseId: string) => {
    setSelectedCourseId(courseId); // Save the ID first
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
        <TeacherPortal 
          courseId={selectedCourseId} // Pass the ID as a prop
          onSignOut={handleSignOut} 
          onBack={handleTeacherAuthenticated}
        />
      )}
      
     {/* if the current view is teacher-welcome, then load TeacherWelcome. When the button linked to onCourseSelect is clicked, run handleCourseSelected*/}
      {currentView === 'teacher-welcome' && (
        <TeacherWelcome 
          onSignOut={handleSignOut} 
          onCourseSelect={handleCourseSelected}
        />
      )}
      
    </div>
  );
}