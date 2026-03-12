import { createBrowserRouter, Navigate, useNavigate } from "react-router";
import { HomePage } from "./components/home-page";
import { StudentView } from "./components/student-view";
import { TeacherSignIn } from "./components/teacher-signin";
import { TeacherRegistration } from "./components/teacher-registration";
import { TeacherPortal } from "./components/teacher-portal";

// Wrapper components to use React Router navigation
function HomePageWrapper() {
  const navigate = useNavigate();
  return (
    <HomePage 
      onStudentSignIn={() => navigate("/student")}
      onTeacherSignIn={() => navigate("/teacher/signin")}
    />
  );
}

function StudentViewWrapper() {
  const navigate = useNavigate();
  return (
    <StudentView 
      onSignOut={() => navigate("/")}
    />
  );
}

function TeacherSignInWrapper() {
  const navigate = useNavigate();
  return (
    <TeacherSignIn 
      onBack={() => navigate("/")}
      onSignIn={() => navigate("/teacher/portal")}
      onCreateAccount={() => navigate("/teacher/register")}
    />
  );
}

function TeacherRegistrationWrapper() {
  const navigate = useNavigate();
  return (
    <TeacherRegistration 
      onBack={() => navigate("/teacher/signin")}
      onRegistrationComplete={() => navigate("/teacher/signin")}
    />
  );
}

function TeacherPortalWrapper() {
  const navigate = useNavigate();
  return (
    <TeacherPortal 
      onSignOut={() => navigate("/")}
    />
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <HomePageWrapper />,
  },
  {
    path: "/student",
    element: <StudentViewWrapper />,
  },
  {
    path: "/teacher/signin",
    element: <TeacherSignInWrapper />,
  },
  {
    path: "/teacher/register",
    element: <TeacherRegistrationWrapper />,
  },
  {
    path: "/teacher/portal",
    element: <TeacherPortalWrapper />,
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);