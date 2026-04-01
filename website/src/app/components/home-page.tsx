import { GraduationCap, BookOpen } from 'lucide-react';
import { HelpButton } from './help-button';

interface HomePageProps {
  onStudentSignIn: () => void;
  onTeacherSignIn: () => void;
}

export function HomePage({ onStudentSignIn, onTeacherSignIn }: HomePageProps) {
  return (
    <div className="size-full bg-[#cc0000] flex items-center justify-center relative">
      <div className="max-w-4xl w-full px-8">
        <h1 className="text-5xl font-bold text-[#fffdde] text-center mb-4">
          Code Submission Portal
        </h1>
        <p className="text-xl text-[#fffdde]/80 text-center mb-12">
          Select your role to continue
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Student Sign In */}
          <button
            onClick={onStudentSignIn}
            className="group bg-[#fffdde] rounded-lg p-8 hover:bg-[#f0edce] transition-all duration-200 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-[#cc0000] flex items-center justify-center group-hover:bg-[#dd1111] transition-colors">
                <GraduationCap size={40} className="text-[#fffdde]" />
              </div>
              <h2 className="text-2xl font-bold text-[#1a1a1a]">Student</h2>
              <p className="text-[#1a1a1a]/70 text-center">
                Upload your assignment using your assignment key
              </p>
            </div>
          </button>

          {/* Teacher Sign In */}
          <button
            onClick={onTeacherSignIn}
            className="group bg-[#fffdde] rounded-lg p-8 hover:bg-[#f0edce] transition-all duration-200 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-[#cc0000] flex items-center justify-center group-hover:bg-[#dd1111] transition-colors">
                <BookOpen size={40} className="text-[#fffdde]" />
              </div>
              <h2 className="text-2xl font-bold text-[#1a1a1a]">Teacher</h2>
              <p className="text-[#1a1a1a]/70 text-center">
                Sign in to review submissions and run plagarism detection
              </p>
            </div>
          </button>
        </div>
      </div>

      <HelpButton
        title="Home Page Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              Welcome to the Code Submission Portal! This is the main entry point where you choose your role:
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Student Portal</h3>
                <p>Click the Student button to access the submission interface where you can upload your assignment files. Students can only submit .zip files containing .c, .cpp, or .java code files.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Teacher Portal</h3>
                <p>Click the Teacher button to access the comprehensive teacher dashboard with tools for plagiarism detection, code comparison, assignment management, and class settings.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}