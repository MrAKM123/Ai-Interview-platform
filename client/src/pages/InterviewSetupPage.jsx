import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell from '../components/common/AppShell';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { interviewConfigService } from '../services/interviewConfigService';
import { resumeService } from '../services/resumeService';
import { jdService } from '../services/jdService';
import {
  Code2,
  Users,
  Layers,
  FileText,
  Briefcase,
  ArrowRight,
  AlertCircle,
  Plus,
  Check,
  Mic,
  MessageSquareText,
} from 'lucide-react';

export const InterviewSetupPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const preselectedJdId = searchParams.get('jd') || '';
  const preselectedRole = searchParams.get('role') || '';

  const [formData, setFormData] = useState({
    role: preselectedRole || user?.targetRole || 'Senior Full-Stack Engineer',
    interviewType: preselectedJdId ? 'job_description' : 'technical',
    interactionMode: 'audio',
    experienceLevel: user?.experienceLevel || 'mid',
    difficulty: 'medium',
    durationMinutes: 30,
    questionCount: 5,
    resumeId: '',
    jobDescriptionId: preselectedJdId,
    topics:
      user?.skills && user.skills.length > 0
        ? user.skills.slice(0, 5)
        : ['Real-Time WebSockets', 'System Architecture', 'Database Optimization', 'React & Node.js'],
  });

  const [newTopic, setNewTopic] = useState('');
  const [resumes, setResumes] = useState([]);
  const [jds, setJds] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const commonTopics = [
    'System Architecture',
    'Real-Time WebSockets',
    'React State & Performance',
    'Node.js Event Loop',
    'MongoDB & PostgreSQL Indexing',
    'API Security & Auth',
    'Distributed Caching (Redis)',
    'Microservices Resiliency',
    'STAR Behavioral Scenarios',
  ];

  useEffect(() => {
    const fetchContexts = async () => {
      try {
        const [resData, jdData] = await Promise.allSettled([
          resumeService.getMyResumes(),
          jdService.getMyJobDescriptions(),
        ]);

        if (resData.status === 'fulfilled' && resData.value?.resumes) {
          setResumes(resData.value.resumes);
          if (resData.value.resumes.length > 0 && !formData.resumeId) {
            setFormData((prev) => ({
              ...prev,
              resumeId: resData.value.resumes[0]._id || resData.value.resumes[0].id,
            }));
          }
        }

        if (jdData.status === 'fulfilled' && jdData.value?.jobDescriptions) {
          setJds(jdData.value.jobDescriptions);
          if (jdData.value.jobDescriptions.length > 0 && !formData.jobDescriptionId) {
            setFormData((prev) => ({
              ...prev,
              jobDescriptionId:
                prev.jobDescriptionId ||
                jdData.value.jobDescriptions[0]._id ||
                jdData.value.jobDescriptions[0].id,
            }));
          }
        }
      } catch (err) {
        console.warn('[InterviewSetup] Fetch context error:', err.message);
      }
    };

    fetchContexts();
  }, []);

  const toggleTopic = (topic) => {
    setFormData((prev) => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.filter((t) => t !== topic)
        : [...prev.topics, topic],
    }));
  };

  const handleAddCustomTopic = (e) => {
    e.preventDefault();
    const clean = newTopic.trim();
    if (clean && !formData.topics.includes(clean)) {
      setFormData((prev) => ({ ...prev, topics: [...prev.topics, clean] }));
      setNewTopic('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);

    const pendingTopic = newTopic.trim();
    const finalTopics =
      pendingTopic && !formData.topics.includes(pendingTopic)
        ? [...formData.topics, pendingTopic]
        : formData.topics;

    try {
      const data = await interviewConfigService.configureInterview({
        ...formData,
        topics: finalTopics,
      });
      if (data.sessionToken) {
        navigate(`/interview/studio?session=${data.sessionToken}`);
      } else {
        navigate('/interview/studio');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to configure interview.');
      setGenerating(false);
    }
  };

  const interviewTypes = [
    {
      id: 'technical',
      label: 'Technical',
      desc: 'Architecture, APIs, data flow, concurrency, and trade-offs.',
      icon: Code2,
    },
    {
      id: 'hr',
      label: 'Behavioral',
      desc: 'Leadership, ownership, conflict resolution, and STAR scenarios.',
      icon: Users,
    },
    {
      id: 'mixed',
      label: 'Mixed loop',
      desc: 'Balanced split of technical depth and behavioral scenarios.',
      icon: Layers,
    },
    {
      id: 'resume',
      label: 'Resume-based',
      desc: 'Questions grounded in your uploaded projects and stack.',
      icon: FileText,
    },
    {
      id: 'job_description',
      label: 'Job posting match',
      desc: 'Questions derived from an analyzed job description.',
      icon: Briefcase,
    },
  ];

  return (
    <AppShell title="Interview Setup" maxWidth="max-w-4xl">
      <div className="space-y-8">
        <div className="pb-6 border-b border-[#E5E2DA]">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            Configure mock interview
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
            Choose the interview format, seniority bar, and focus topics before entering the live room.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Interview Mode: Audio Mock vs Text Mock */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-zinc-900">
              1. Interview mode
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'audio',
                  label: 'Audio mock',
                  desc: 'Questions are read aloud and your microphone opens automatically after each question with 2-second pause auto-submit.',
                  icon: Mic,
                },
                {
                  id: 'text',
                  label: 'Text mock',
                  desc: 'Quiet written interview in the transcript chat—read questions and type your answers at your own pace without mic or voice playback.',
                  icon: MessageSquareText,
                },
              ].map((mode) => {
                const Icon = mode.icon;
                const isSelected = formData.interactionMode === mode.id;
                return (
                  <label
                    key={mode.id}
                    className={`p-4 rounded-xl border cursor-pointer transition-colors space-y-2 block ${
                      isSelected
                        ? 'bg-white border-zinc-900 ring-1 ring-zinc-900 shadow-sm'
                        : 'bg-white border-[#E5E2DA] hover:border-zinc-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="interactionMode"
                      value={mode.id}
                      checked={isSelected}
                      onChange={() => setFormData((prev) => ({ ...prev, interactionMode: mode.id }))}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <div
                        className={`p-2 rounded-lg ${
                          isSelected ? 'bg-zinc-900 text-white' : 'bg-[#F7F6F2] text-zinc-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div>
                      <span className="font-semibold text-zinc-900 text-sm block">{mode.label}</span>
                      <span className="text-xs text-zinc-500 mt-1 leading-relaxed block">
                        {mode.desc}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Interview Format */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-zinc-900">
              2. Interview format
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {interviewTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = formData.interviewType === type.id;
                return (
                  <label
                    key={type.id}
                    className={`p-4 rounded-xl border cursor-pointer transition-colors space-y-2 block ${
                      isSelected
                        ? 'bg-white border-zinc-900 ring-1 ring-zinc-900 shadow-sm'
                        : 'bg-white border-[#E5E2DA] hover:border-zinc-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="interviewType"
                      value={type.id}
                      checked={isSelected}
                      onChange={() => setFormData((prev) => ({ ...prev, interviewType: type.id }))}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <div
                        className={`p-2 rounded-lg ${
                          isSelected ? 'bg-zinc-900 text-white' : 'bg-[#F7F6F2] text-zinc-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div>
                      <span className="font-semibold text-zinc-900 text-sm block">{type.label}</span>
                      <span className="text-xs text-zinc-500 mt-1 leading-relaxed block">
                        {type.desc}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Role & Seniority */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">3. Role & level</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="setup-role" className="block text-sm font-medium text-zinc-800">
                  Target role title
                </label>
                <input
                  id="setup-role"
                  type="text"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  required
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="setup-level" className="block text-sm font-medium text-zinc-800">
                  Experience tier
                </label>
                <select
                  id="setup-level"
                  value={formData.experienceLevel}
                  onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value="entry">Entry-Level (0–1 years)</option>
                  <option value="junior">Junior (1–3 years)</option>
                  <option value="mid">Mid-Level (3–5 years)</option>
                  <option value="senior">Senior (5–8 years)</option>
                  <option value="lead">Staff / Lead (8+ years)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4. Difficulty & Pacing */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">4. Difficulty & pacing</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="setup-difficulty" className="block text-sm font-medium text-zinc-800">
                  Difficulty
                </label>
                <select
                  id="setup-difficulty"
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value="easy">Easy (Fundamentals)</option>
                  <option value="medium">Medium (Production depth)</option>
                  <option value="hard">Hard (Scale & edge cases)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="setup-duration" className="block text-sm font-medium text-zinc-800">
                  Duration
                </label>
                <select
                  id="setup-duration"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="setup-qcount" className="block text-sm font-medium text-zinc-800">
                  Questions
                </label>
                <select
                  id="setup-qcount"
                  value={formData.questionCount}
                  onChange={(e) => setFormData({ ...formData, questionCount: Number(e.target.value) })}
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value={3}>3 questions</option>
                  <option value={5}>5 questions</option>
                  <option value={8}>8 questions</option>
                  <option value={10}>10 questions</option>
                </select>
              </div>
            </div>
          </div>

          {/* 5. Focus Topics */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">5. Focus topics</h2>
              <span className="text-xs font-mono text-zinc-500">
                {formData.topics.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...formData.topics, ...commonTopics])).map((topic) => {
                const active = formData.topics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTopic(topic)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 border ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-[#F7F6F2] border-[#E5E2DA] text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{topic}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 max-w-sm pt-1">
              <input
                type="text"
                aria-label="Add custom topic"
                placeholder="Add custom topic (e.g. GraphQL)..."
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleAddCustomTopic(e);
                  }
                }}
                className="flex-1 rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-sm px-3 min-h-[38px] outline-none focus-visible:border-zinc-900"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleAddCustomTopic} icon={Plus}>
                Add
              </Button>
            </div>
          </div>

          {/* 6. Optional Context Sources */}
          {(formData.interviewType === 'resume' || formData.interviewType === 'job_description') && (
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-zinc-900">6. Context source</h2>

              {formData.interviewType === 'resume' && (
                <div className="space-y-1.5">
                  <label htmlFor="setup-resume" className="block text-sm font-medium text-zinc-800">
                    Select an uploaded resume
                  </label>
                  <select
                    id="setup-resume"
                    value={formData.resumeId}
                    onChange={(e) => setFormData({ ...formData, resumeId: e.target.value })}
                    className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                  >
                    <option value="">Choose an uploaded resume...</option>
                    {resumes.map((r) => (
                      <option key={r._id || r.id} value={r._id || r.id}>
                        {r.fileName} ({r.analysis?.seniorityEstimate || 'Mid'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.interviewType === 'job_description' && (
                <div className="space-y-1.5">
                  <label htmlFor="setup-jd" className="block text-sm font-medium text-zinc-800">
                    Select an analyzed job description
                  </label>
                  <select
                    id="setup-jd"
                    value={formData.jobDescriptionId}
                    onChange={(e) => setFormData({ ...formData, jobDescriptionId: e.target.value })}
                    className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[42px] px-3 outline-none focus-visible:border-zinc-900"
                  >
                    <option value="">Choose an analyzed job description...</option>
                    {jds.map((j) => (
                      <option key={j._id || j.id} value={j._id || j.id}>
                        {j.title} ({j.company || 'Company'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="lg" isLoading={generating}>
              Launch interview room <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
};

export default InterviewSetupPage;
