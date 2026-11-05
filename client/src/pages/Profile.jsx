import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/common/Navbar';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { User, Mail, Briefcase, Plus, X, CheckCircle2, Shield, Save } from 'lucide-react';

export const Profile = () => {
  const { user, updateProfile } = useAuth();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    targetRole: user?.targetRole || 'Full-Stack Developer',
    experienceLevel: user?.experienceLevel || 'mid',
    bio: user?.bio || '',
    skills: user?.skills || ['JavaScript', 'React', 'Node.js', 'MongoDB', 'System Design'],
  });

  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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
    if (successMsg) setSuccessMsg('');
    if (errorMsg) setErrorMsg('');
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    const clean = newSkill.trim();
    if (clean && !formData.skills.includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, clean],
      }));
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await updateProfile(formData);
      setSuccessMsg('Profile and preferences updated successfully.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="pb-4 border-b border-slate-800">
          <h1 className="text-2xl font-bold tracking-tight text-white">Profile & Preferences</h1>
          <p className="text-xs text-slate-400 mt-1">
            Customize your target role, experience tier, and core technical skills to calibrate AI interview questions.
          </p>
        </div>

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" /> Personal Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <Input
                label="Email Address"
                value={user?.email || ''}
                disabled
                helperText="Email is bound to your account identifier."
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Brief Bio / Summary</label>
              <textarea
                name="bio"
                rows={3}
                value={formData.bio}
                onChange={handleChange}
                placeholder="Senior engineer focusing on distributed real-time systems..."
                className="w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs sm:text-sm p-3 outline-none focus:border-slate-600 focus:ring-1 focus:ring-slate-600/30"
              />
            </div>
          </div>

          {/* Target Role & Seniority */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-teal-400" /> Target Role Calibration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Target Position</label>
                <select
                  name="targetRole"
                  value={formData.targetRole}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Experience Tier</label>
                <select
                  name="experienceLevel"
                  value={formData.experienceLevel}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value="entry">Entry-Level (0 - 1 years)</option>
                  <option value="junior">Junior (1 - 3 years)</option>
                  <option value="mid">Mid-Level (3 - 5 years)</option>
                  <option value="senior">Senior (5 - 8 years)</option>
                  <option value="lead">Staff / Lead (8+ years)</option>
                </select>
              </div>
            </div>

            {/* Technical Skills Tag Manager */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-medium text-slate-300">
                Core Technical Skills (Used by AI Interviewer to adapt questions)
              </label>

              <div className="flex flex-wrap gap-2 mb-2">
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-200 font-mono"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  placeholder="e.g. Docker, GraphQL, Redis"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill(e);
                    }
                  }}
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs px-3 py-1.5 outline-none focus:border-slate-600"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddSkill} icon={Plus}>
                  Add
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="md" isLoading={loading} icon={Save}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
};

export default Profile;
