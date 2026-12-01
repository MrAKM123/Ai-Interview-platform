import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BrandMark from '../../components/common/BrandMark';
import Footer from '../../components/common/Footer';
import { Mail, Lock, ArrowRight, Check, AlertCircle } from 'lucide-react';

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(formData);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = () => {
    setFormData({
      email: 'aarav.sharma@hireyou.dev',
      password: 'Password123!',
    });
    setError(null);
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
              Practice interviews the way engineering teams actually hire.
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Run structured voice or text mock interviews grounded in your resume and target job posting, then review line-by-line transcript feedback.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-zinc-300">
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>Questions tailored to your resume projects and target role</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>Spoken or typed answers with natural follow-up prompts</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
              <span>Scorecards tied directly to quotes from your transcript</span>
            </li>
          </ul>
        </div>

        {/* Mini Sample Scorecard Snippet */}
        <div className="rounded-xl bg-zinc-800/70 border border-zinc-700/80 p-4 max-w-md space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300">Sample Session Review</span>
            <span className="font-mono text-emerald-400 font-semibold">88 / 100</span>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            “Clear explanation of Redis Pub/Sub fan-out and reconnection backoff. Next step: walk through backpressure handling under burst traffic.”
          </p>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="lg:hidden flex items-center gap-2.5">
            <BrandMark className="w-7 h-7" />
            <span className="font-semibold text-base text-zinc-900">HireYou</span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Sign in to your account
            </h1>
            <p className="text-sm text-zinc-600">
              Pick up where you left off with your interview prep and saved scorecards.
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
                label="Email address"
                type="email"
                name="email"
                autoComplete="username"
                spellCheck="false"
                enterKeyHint="next"
                placeholder="you@example.com"
                icon={Mail}
                value={formData.email}
                onChange={handleChange}
                required
                autoFocus
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-sm font-medium text-zinc-800">
                    Password <span className="text-rose-700" aria-hidden="true">*</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Enter your password"
                  icon={Lock}
                  showPasswordToggle
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                isLoading={loading}
              >
                Sign in <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <div className="mt-5 pt-5 border-t border-[#EFECE6] flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-500">Just testing locally?</span>
              <button
                type="button"
                onClick={fillDemoAccount}
                className="text-xs font-medium text-zinc-700 hover:text-zinc-900 underline underline-offset-4"
              >
                Fill demo credentials
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-zinc-600">
            New to HireYou?{' '}
            <Link
              to="/register"
              className="font-semibold text-zinc-900 hover:text-blue-700 underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>

          <Footer compact />
        </div>
      </div>
    </div>
  );
};

export default Login;
