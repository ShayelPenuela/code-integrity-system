import { useState } from 'react';
import { ArrowLeft, Mail, Lock, AlertCircle } from 'lucide-react';
import { HelpButton } from './help-button';
import { apiUrl } from '../utils/api';

interface TeacherSignInProps {
  onBack: () => void;
  onSignIn: () => void;
  onCreateAccount: () => void;
}

export function TeacherSignIn({ onBack, onSignIn, onCreateAccount }: TeacherSignInProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError('');

  if (!email || !password) {
    setError('Please enter both email and password');
    return;
  }

  if (!email.includes('@')) {
    setError('Please enter a valid email address');
    return;
  }

  try {
    const response = await fetch("https://unliquescent-helen-snowier.ngrok-free.dev/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
      credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Login failed");
      return;
    }

    onSignIn(); // Only runs with valid login.

  } catch (err) {
    console.error(err);
    setError("Server error. Please try again.");
  }
};

  return (
    <div className="size-full bg-[#cc0000] flex flex-col relative">
      {/* Teacher Portal Banner */}
      <div className="bg-[#6D0808] py-4 px-8 shadow-md">
        <h2 className="text-2xl font-bold text-[#fffdde]">Teacher Portal</h2>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-md w-full px-8">
          {/* Back button */}
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-[#fffdde] hover:text-[#fffdde]/80 mb-8 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Home</span>
          </button>

          {/* Sign in form */}
          <div className="bg-[#fffdde] rounded-2xl p-8 shadow-xl">
            <h1 className="text-3xl font-bold text-[#1a1a1a] mb-2">Teacher Sign In</h1>
            <p className="text-[#1a1a1a]/70 mb-6">
              Access your teacher portal to manage assignments and review submissions
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email field */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="teacher@school.edu"
                  />
                </div>
              </div>

              {/* Password field */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="Enter your password"
                  />
                </div>
              </div>

              {/* Error message */}
              {error && (
                <div className="flex items-center gap-2 text-[#cc0000] bg-[#cc0000]/10 p-3 rounded-lg">
                  <AlertCircle size={18} />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              {/* Sign in button */}
              <button
                type="submit"
                className="w-full bg-[#cc0000] text-[#fffdde] py-3 rounded-lg font-medium hover:bg-[#dd1111] transition-colors"
              >
                Sign In
              </button>
            </form>

            {/* Create account link */}
            <div className="mt-6 pt-6 border-t-2 border-[#1a1a1a]/10 text-center">
              <p className="text-[#1a1a1a]/70 mb-3">Don't have an account?</p>
              <button
                onClick={onCreateAccount}
                className="w-full bg-[#fffdde] border-2 border-[#cc0000] text-[#cc0000] py-3 rounded-lg font-medium hover:bg-[#cc0000] hover:text-[#fffdde] transition-colors"
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      </div>

      <HelpButton
        title="Teacher Sign In Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              This page allows authorized teachers to sign in to the portal.
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Sign In</h3>
                <p>Enter your registered email address and password to access the teacher portal where you can manage assignments, review student submissions, and run plagiarism detection.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Create Account</h3>
                <p>If you're a new teacher, click the "Create Account" button to register. You'll need to provide your school email for verification.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Security</h3>
                <p>Make sure to use a strong password and keep your credentials secure. Never share your login information with students.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}