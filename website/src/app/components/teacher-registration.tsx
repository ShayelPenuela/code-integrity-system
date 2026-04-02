import { useState } from 'react';
import { ArrowLeft, Mail, Lock, User, Building, AlertCircle, CheckCircle } from 'lucide-react';
import { HelpButton } from './help-button';

interface TeacherRegistrationProps {
  onBack: () => void;
  onRegistrationComplete: () => void;
}

export function TeacherRegistration({ onBack, onRegistrationComplete }: TeacherRegistrationProps) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    schoolEmail: '',
    school: '',
    department: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.firstName || !formData.lastName) {
      setError('Please enter your full name');
      return;
    }

    if (!formData.email || !formData.email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    if (!formData.schoolEmail || !formData.schoolEmail.includes('@')) {
      setError('Please enter a valid school email address');
      return;
    }

    // Check if school email is from an educational institution
    const eduDomains = ['brocku.ca'];
    const hasEduDomain = eduDomains.some(domain => formData.schoolEmail.toLowerCase().includes(domain));
    if (!hasEduDomain) {
      setError('School email must be from an educational institution');
      return;
    }

    if (!formData.school) {
      setError('Please enter your school/institution name');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
    const response = await fetch("https://unliquescent-helen-snowier.ngrok-free.dev/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      schoolEmail: formData.schoolEmail,
      school: formData.school,
      department: formData.department,
      password: formData.password,
      })
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error || "Registration failed");
      return;
    }

    setSuccess(true);

    setTimeout(() => {
      onRegistrationComplete();
    }, 2000);

    // Need to test teacher registration with the actual database, and ensure this error does not occur.
    } catch (err) {
      setError("Server error. Please try again.");
      console.error(err);
    }
  };

  if (success) {
    return (
      <div className="size-full bg-[#cc0000] flex flex-col relative">
        {/* Teacher Portal Banner */}
        <div className="bg-[#fffdde] py-4 px-8 shadow-md">
          <h2 className="text-2xl font-bold text-[#1a1a1a]">Teacher Portal</h2>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="max-w-md w-full px-8">
            <div className="bg-[#fffdde] rounded-2xl p-8 shadow-xl text-center">
              <div className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={40} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-[#1a1a1a] mb-2">Registration Successful!</h2>
              <p className="text-[#1a1a1a]/70 mb-4">
                A verification email has been sent to <strong>{formData.schoolEmail}</strong>
              </p>
              <p className="text-sm text-[#1a1a1a]/60">
                Please check your inbox and verify your email address. Once verified, you can sign in to access the teacher portal.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="size-full bg-[#cc0000] flex flex-col relative">
      {/* Teacher Portal Banner */}
      <div className="bg-[#6D0808] py-4 px-8 shadow-md">
        <h2 className="text-2xl font-bold text-[#fffdde]">Teacher Portal</h2>
      </div>

      <div className="flex-1 overflow-y-auto py-8">
        <div className="max-w-2xl w-full px-8 mx-auto">
          {/* Back button */}
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-[#fffdde] hover:text-[#fffdde]/80 mb-8 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Sign In</span>
          </button>

          {/* Registration form */}
          <div className="bg-[#fffdde] rounded-2xl p-8 shadow-xl">
            <h1 className="text-3xl font-bold text-[#1a1a1a] mb-2">Create Teacher Account</h1>
            <p className="text-[#1a1a1a]/70 mb-6">
              Register for access to the teacher portal. Your school email will be used for verification.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                    First Name *
                  </label>
                  <div className="relative">
                    <User size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                    <input
                      id="firstName"
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => handleChange('firstName', e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                      placeholder="John"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                    Last Name *
                  </label>
                  <div className="relative">
                    <User size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                    <input
                      id="lastName"
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => handleChange('lastName', e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                      placeholder="Doe"
                    />
                  </div>
                </div>
              </div>

              {/* Primary email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="your.email@example.com"
                  />
                </div>
                <p className="text-xs text-[#1a1a1a]/60 mt-1">This will be your login email</p>
              </div>

              {/* School email */}
              <div>
                <label htmlFor="schoolEmail" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  School/Institution Email *
                </label>
                <div className="relative">
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="schoolEmail"
                    type="email"
                    value={formData.schoolEmail}
                    onChange={(e) => handleChange('schoolEmail', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="teacher@school.edu"
                  />
                </div>
                <p className="text-xs text-[#1a1a1a]/60 mt-1">Required for verification (must be .edu or institutional email)</p>
              </div>

              {/* School/Institution */}
              <div>
                <label htmlFor="school" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  School/Institution Name *
                </label>
                <div className="relative">
                  <Building size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="school"
                    type="text"
                    value={formData.school}
                    onChange={(e) => handleChange('school', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="University Name"
                  />
                </div>
              </div>

              {/* Department (optional) */}
              <div>
                <label htmlFor="department" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Department (Optional)
                </label>
                <div className="relative">
                  <Building size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="department"
                    type="text"
                    value={formData.department}
                    onChange={(e) => handleChange('department', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="Computer Science"
                  />
                </div>
              </div>

              {/* Password fields */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Password *
                </label>
                <div className="relative">
                  <Lock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="Must be at least 8 characters"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#1a1a1a] mb-2">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40" />
                  <input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border-2 border-[#1a1a1a]/20 rounded-lg focus:outline-none focus:border-[#cc0000] transition-colors bg-[#fffdde] text-[#1a1a1a]"
                    placeholder="Confirm your password"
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

              {/* Submit button */}
              <button
                type="submit"
                className="w-full bg-[#cc0000] text-[#fffdde] py-3 rounded-lg font-medium hover:bg-[#dd1111] transition-colors"
              >
                Create Account
              </button>
            </form>

            <p className="text-xs text-[#1a1a1a]/60 mt-4 text-center">
              * Required fields
            </p>
          </div>
        </div>
      </div>

      <HelpButton
        title="Teacher Registration Help"
        content={
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              Register for a teacher account to access the portal and manage your courses.
            </p>
            <div className="space-y-3">
              <div>
                <h3 className="font-bold text-lg mb-1">Required Information</h3>
                <p>You'll need to provide your name, a primary email address (for login), and an institutional email address for verification. Your school email must be from an educational institution (.edu domain or similar).</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Verification Process</h3>
                <p>After registration, a verification email will be sent to your school email address. You must verify your email before you can sign in to the portal.</p>
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Password Security</h3>
                <p>Choose a strong password with at least 8 characters. We recommend using a combination of letters, numbers, and special characters.</p>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}