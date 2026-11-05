import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Radio, Mail, Lock, User, Briefcase, ArrowRight, CheckCircle2 } from 'lucide-react';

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
      setError('Please fill in all required fields.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500 selection:text-slate-950">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mb-1">
          <Radio className="w-5 h-5" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Create your HireYou account
        </h1>
        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
          Prepare for real-world technical interviews with adaptive AI simulations and actionable feedback.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-start space-x-2">
              <span className="shrink-0 text-rose-400 font-bold">•</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              name="name"
              placeholder="Alex Mercer"
              icon={User}
              value={formData.name}
              onChange={handleChange}
              required
              autoFocus
            />

            <Input
              label="Email Address"
              type="email"
              name="email"
              placeholder="alex@domain.com"
              icon={Mail}
              value={formData.email}
              onChange={handleChange}
              required
            />

            {/* Target Role & Level */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Target Role</label>
                <select
                  name="targetRole"
                  value={formData.targetRole}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs py-2 px-2.5 outline-none focus:border-slate-600 focus:ring-1 focus:ring-slate-600/30"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Experience</label>
                <select
                  name="experienceLevel"
                  value={formData.experienceLevel}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs py-2 px-2.5 outline-none focus:border-slate-600 focus:ring-1 focus:ring-slate-600/30"
                >
                  <option value="entry">Entry (0-1 yrs)</option>
                  <option value="junior">Junior (1-3 yrs)</option>
                  <option value="mid">Mid (3-5 yrs)</option>
                  <option value="senior">Senior (5-8 yrs)</option>
                  <option value="lead">Lead (8+ yrs)</option>
                </select>
              </div>
            </div>

            <Input
              label="Password (min. 6 characters)"
              type="password"
              name="password"
              placeholder="••••••••"
              icon={Lock}
              value={formData.password}
              onChange={handleChange}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full mt-3"
              isLoading={loading}
            >
              Create Account <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          {/* Privacy statement */}
          <div className="mt-5 text-[11px] text-slate-500 text-center leading-relaxed">
            By registering, your interview transcripts and resume data are encrypted and kept strictly confidential.
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-emerald-400 hover:text-emerald-300 transition-colors underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
