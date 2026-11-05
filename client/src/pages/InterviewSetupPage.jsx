import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { interviewConfigService } from '../services/interviewConfigService';
import { resumeService } from '../services/resumeService';
import { jdService } from '../services/jdService';
import {
  Sliders,
  Code2,
  Users,
  Layers,
  FileText,
  Briefcase,
  Clock,
  Zap,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Plus,
  X,
  Target,
  Check,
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
    experienceLevel: user?.experienceLevel || 'mid',
    difficulty: 'medium',
    durationMinutes: 30,
    questionCount: 5,
    resumeId: '',
    jobDescriptionId: preselectedJdId,
    topics: user?.skills && user.skills.length > 0
      ? user.skills.slice(0, 5)
      : ['Real-Time WebSockets', 'System Architecture', 'Database Optimization', 'React & Node.js'],
  });

  const [newTopic, setNewTopic] = useState('');
  const [resumes, setResumes] = useState([]);
  const [jds, setJds] = useState([]);
  const [loadingContext, setLoadingContext] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  // Suggested popular topic pills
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
            setFormData((prev) => ({ ...prev, resumeId: resData.value.resumes[0]._id || resData.value.resumes[0].id }));
          }
        }

        if (jdData.status === 'fulfilled' && jdData.value?.jobDescriptions) {
          setJds(jdData.value.jobDescriptions);
        }
      } catch (err) {
        console.warn('[InterviewSetup] Fetch context error:', err.message);
      } finally {
        setLoadingContext(false);
      }
    };

    fetchContexts();
  }, []);

  const handleTypeSelect = (type) => {
    setFormData((prev) => ({ ...prev, interviewType: type }));
  };

  const toggleTopic = (topic) => {
    setFormData((prev) => {
      if (prev.topics.includes(topic)) {
        return { ...prev, topics: prev.topics.filter((t) => t !== topic) };
      } else {
        return { ...prev, topics: [...prev.topics, topic] };
      }
    });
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

    try {
      const data = await interviewConfigService.configureInterview(formData);
      if (data.sessionToken) {
        // Navigate directly to the live interview studio with the configured session token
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
      label: 'Technical Interview',
      desc: 'Coding architecture, APIs, data structures, concurrency, and trade-offs.',
      icon: Code2,
    },
    {
      id: 'hr',
      label: 'HR & Behavioral',
      desc: 'Leadership, teamwork, STAR framework, conflict resolution, and ownership.',
      icon: Users,
    },
    {
      id: 'mixed',
      label: 'Mixed Comprehensive',
      desc: 'Balanced 50/50 split of deep technical fundamentals and behavioral scenarios.',
      icon: Layers,
    },
    {
      id: 'resume',
      label: 'Resume-Grounded',
      desc: 'Questions specifically challenging your uploaded projects and listed stack.',
      icon: FileText,
    },
    {
      id: 'job_description',
      label: 'Job Description Match',
      desc: 'Questions derived directly from requirements in your analyzed target job posting.',
      icon: Briefcase,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="pb-6 border-b border-slate-800">
          <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-1">
            <Sliders className="w-3.5 h-3.5" />
            <span>INTERVIEW CALIBRATION (PHASE 3)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Configure Your Mock Interview
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Customize target role, seniority level, and focus topics. Google Gemini will generate structured, high-signal questions for your session.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Step 1: Interview Type Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              1. Select Interview Category
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {interviewTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = formData.interviewType === type.id;
                return (
                  <div
                    key={type.id}
                    onClick={() => handleTypeSelect(type.id)}
                    className={`p-4 rounded-xl border text-xs cursor-pointer transition-all space-y-2 ${
                      isSelected
                        ? 'bg-emerald-950/40 border-emerald-500/80 shadow-[0_0_15px_rgba(52,211,153,0.12)]'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-semibold text-white text-sm">{type.label}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{type.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 2: Role & Seniority */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              2. Target Role & Seniority Calibration
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Target Role Title</label>
                <input
                  type="text"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  required
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Experience Tier</label>
                <select
                  value={formData.experienceLevel}
                  onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value="entry">Entry-Level (0 - 1 years)</option>
                  <option value="junior">Junior (1 - 3 years)</option>
                  <option value="mid">Mid-Level (3 - 5 years)</option>
                  <option value="senior">Senior (5 - 8 years)</option>
                  <option value="lead">Staff / Lead (8+ years)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Step 3: Difficulty & Parameters */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              3. Difficulty & Duration Settings
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Target Difficulty</label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value="easy">Easy (Fundamentals & Core Syntax)</option>
                  <option value="medium">Medium (Standard Production Depth)</option>
                  <option value="hard">Hard (Distributed Systems & Scale Edge Cases)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Duration (Minutes)</label>
                <select
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value={15}>15 Minutes (Quick Drill)</option>
                  <option value={30}>30 Minutes (Standard)</option>
                  <option value={45}>45 Minutes (Full Loop)</option>
                  <option value={60}>60 Minutes (Deep Dive)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Question Count</label>
                <select
                  value={formData.questionCount}
                  onChange={(e) => setFormData({ ...formData, questionCount: Number(e.target.value) })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions (Recommended)</option>
                  <option value={8}>8 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>
            </div>
          </div>

          {/* Step 4: Technical Focus Topics */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                4. Focus Topics & Key Competencies
              </label>
              <span className="text-[11px] font-mono text-emerald-400">
                {formData.topics.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {commonTopics.map((topic) => {
                const active = formData.topics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 ${
                      active
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700 shadow-sm'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{topic}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Topic Input */}
            <div className="flex gap-2 max-w-sm pt-2">
              <input
                type="text"
                placeholder="Add custom topic (e.g. GraphQL, AWS Lambda)..."
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTopic(e);
                  }
                }}
                className="flex-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs px-3 py-1.5 outline-none focus:border-slate-600"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleAddCustomTopic} icon={Plus}>
                Add
              </Button>
            </div>
          </div>

          {/* Step 5: Optional Context Sources */}
          {(formData.interviewType === 'resume' || formData.interviewType === 'job_description') && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                5. Link Contextual Source
              </label>

              {formData.interviewType === 'resume' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Select Analyzed Resume</label>
                  <select
                    value={formData.resumeId}
                    onChange={(e) => setFormData({ ...formData, resumeId: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                  >
                    <option value="">Choose an uploaded resume...</option>
                    {resumes.map((r) => (
                      <option key={r._id || r.id} value={r._id || r.id}>
                        {r.fileName} (Estimated: {r.analysis?.seniorityEstimate || 'Mid'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.interviewType === 'job_description' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Select Target Job Description</label>
                  <select
                    value={formData.jobDescriptionId}
                    onChange={(e) => setFormData({ ...formData, jobDescriptionId: e.target.value })}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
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

          {/* Submit Action */}
          <div className="flex justify-end pt-4 border-t border-slate-800">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={generating}
              icon={Sparkles}
            >
              Generate AI Questions & Launch Studio <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
};

export default InterviewSetupPage;
