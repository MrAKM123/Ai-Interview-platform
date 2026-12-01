import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/common/AppShell';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { Plus, X, CheckCircle2, Save, AlertCircle } from 'lucide-react';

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
      setSuccessMsg('Changes saved.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Profile" maxWidth="max-w-3xl">
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E2DA]">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Profile & preferences
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Update your target role, experience tier, and skills used to tailor mock interviews.
          </p>
        </div>

        {successMsg && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">Personal details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                name="name"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <Input
                label="Email address"
                value={user?.email || ''}
                disabled
                className="bg-[#F7F6F2] text-zinc-500 cursor-not-allowed"
                helperText="Account email cannot be changed here."
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="block text-sm font-medium text-zinc-800">
                Short bio
              </label>
              <textarea
                id="profile-bio"
                name="bio"
                rows={3}
                value={formData.bio}
                onChange={handleChange}
                placeholder="Briefly describe your background or the roles you are preparing for..."
                className="w-full rounded-lg bg-white border border-zinc-300 hover:border-zinc-400 focus-visible:border-zinc-900 text-zinc-900 placeholder-zinc-400 text-sm p-3 outline-none resize-y"
              />
            </div>
          </div>

          {/* Target Role & Seniority */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-zinc-900">Role calibration</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="profile-role" className="block text-sm font-medium text-zinc-800">
                  Target position
                </label>
                <select
                  id="profile-role"
                  name="targetRole"
                  value={formData.targetRole}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-level" className="block text-sm font-medium text-zinc-800">
                  Experience level
                </label>
                <select
                  id="profile-level"
                  name="experienceLevel"
                  value={formData.experienceLevel}
                  onChange={handleChange}
                  className="w-full rounded-lg bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value="entry">Entry-Level (0–1 years)</option>
                  <option value="junior">Junior (1–3 years)</option>
                  <option value="mid">Mid-Level (3–5 years)</option>
                  <option value="senior">Senior (5–8 years)</option>
                  <option value="lead">Staff / Lead (8+ years)</option>
                </select>
              </div>
            </div>

            {/* Technical Skills Tag Manager */}
            <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
              <label htmlFor="new-skill-input" className="block text-sm font-medium text-zinc-800">
                Technical skills
              </label>

              <div className="flex flex-wrap gap-2">
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F7F6F2] border border-[#E5E2DA] text-xs font-medium text-zinc-800"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-zinc-400 hover:text-rose-700 transition-colors"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2 max-w-sm pt-1">
                <input
                  id="new-skill-input"
                  type="text"
                  placeholder="Add a skill (e.g. Docker, Redis)"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleAddSkill(e);
                    }
                  }}
                  className="flex-1 rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-sm px-3 min-h-[38px] outline-none focus-visible:border-zinc-900"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddSkill} icon={Plus}>
                  Add
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="md" isLoading={loading} icon={Save}>
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
};

export default Profile;
