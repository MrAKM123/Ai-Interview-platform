import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BrandMark from '../../components/common/BrandMark';
import Footer from '../../components/common/Footer';
import { Mail, Lock, User, ArrowRight, Check, AlertCircle } from 'lucide-react';

export const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    targetRole: 'Full-Stack Developer',
    experienceLevel: 'mid',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const roles = [
    'Full-Stack Developer',
    'Frontend Engineer',
    'Backend Engineer',
    'DevOps & Cloud Engineer',
    'AI / Machine Learning Engineer',
    'Engineering Manager',
  ];

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setError('Please complete all required fields.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-zinc-900 grid lg:grid-cols-12">
      {/* Left Editorial Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-zinc-900 text-zinc-100 p-10 xl:p-14 flex-col justify-between">
        <div>
          <Link to="/login" className="inline-flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" />
            <span className="font-semibold text-base tracking-tight text-white">HireYou</span>
          </Link>
        </div>

        <div className="space-y-8 max-w-md">
          <div className="space-y-4">
            <h2 className="font-serif text-4xl leading-[1.15] text-white font-normal">
              Build interview confidence with honest, structured practice.
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Set your target role once. Upload your resume, compare it against job postings, and practice out loud or over text.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-zinc-300">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>PDF resume parsing for project-specific questions</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>Job description gap check before your interview loop</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>Printable scorecards and focused follow-up study items</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-zinc-500">
          Your uploaded resumes and session transcripts stay scoped to your account.
        </p>
      </div>

      {/* Right Sign-Up Column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="lg:hidden flex items-center gap-2.5">
            <BrandMark className="w-7 h-7" />
            <span className="font-semibold text-base text-zinc-900">HireYou</span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Create your account
            </h1>
            <p className="text-sm text-zinc-600">
              Tell us what role you are targeting so we can calibrate your sessions.
            </p>
          </div>

          <div className="bg-white border border-[#E5E2DA] rounded-2xl p-6 sm:p-8 shadow-sm">
            {error && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full name"
                type="text"
                name="name"
                autoComplete="name"
                enterKeyHint="next"
                placeholder="Aarav Sharma"
                icon={User}
                value={formData.name}
                onChange={handleChange}
                required
                autoFocus
              />

              <Input
                label="Email address"
                type="email"
                name="email"
                autoComplete="username"
                spellCheck="false"
                enterKeyHint="next"
                placeholder="aarav@example.com"
                icon={Mail}
                value={formData.email}
                onChange={handleChange}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="register-role" className="block text-sm font-medium text-zinc-800">
                    Target role
                  </label>
                  <select
                    id="register-role"
                    name="targetRole"
                    value={formData.targetRole}
                    onChange={handleChange}
                    className="w-full rounded-lg bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900 focus-visible:ring-2 focus-visible:ring-blue-600/20"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="register-level" className="block text-sm font-medium text-zinc-800">
                    Experience
                  </label>
                  <select
                    id="register-level"
                    name="experienceLevel"
                    value={formData.experienceLevel}
                    onChange={handleChange}
                    className="w-full rounded-lg bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900 focus-visible:ring-2 focus-visible:ring-blue-600/20"
                  >
                    <option value="entry">Entry (0–1 yrs)</option>
                    <option value="junior">Junior (1–3 yrs)</option>
                    <option value="mid">Mid (3–5 yrs)</option>
                    <option value="senior">Senior (5–8 yrs)</option>
                    <option value="lead">Lead (8+ yrs)</option>
                  </select>
                </div>
              </div>

              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={6}
                enterKeyHint="done"
                placeholder="At least 6 characters"
                helperText="Minimum 6 characters."
                icon={Lock}
                showPasswordToggle
                value={formData.password}
                onChange={handleChange}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                isLoading={loading}
              >
                Create account <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-zinc-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-zinc-900 hover:text-blue-700 underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>

          <Footer compact />
        </div>
      </div>
    </div>
  );
};

export default Register;
