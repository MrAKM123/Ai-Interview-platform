import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { jdService } from '../services/jdService';
import { resumeService } from '../services/resumeService';
import {
  Briefcase,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Trash2,
  Check,
  X,
  Target,
  HelpCircle,
  Building,
  TrendingUp,
  Cpu,
  Loader2,
} from 'lucide-react';

export const JobDescriptionAnalysisPage = () => {
  const navigate = useNavigate();

  const [jdText, setJdText] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumes, setResumes] = useState([]);
  const [jds, setJds] = useState([]);
  const [selectedJd, setSelectedJd] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  // Load user's resumes and past JDs
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resData, jdData] = await Promise.allSettled([
          resumeService.getMyResumes(),
          jdService.getMyJobDescriptions(),
        ]);

        if (resData.status === 'fulfilled' && resData.value?.resumes) {
          setResumes(resData.value.resumes);
          if (resData.value.resumes.length > 0) {
            setSelectedResumeId(resData.value.resumes[0]._id || resData.value.resumes[0].id);
          }
        }

        if (jdData.status === 'fulfilled' && jdData.value?.jobDescriptions) {
          setJds(jdData.value.jobDescriptions);
          if (jdData.value.jobDescriptions.length > 0) {
            setSelectedJd(jdData.value.jobDescriptions[0]);
          }
        }
      } catch (err) {
        console.warn('[JdAnalysisPage] Fetch error:', err.message);
      }
    };

    fetchData();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!jdText || jdText.trim().length < 30) {
      setError('Please provide a job description with at least 30 characters.');
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const data = await jdService.analyzeJobDescription({
        jdText,
        title,
        company,
        resumeId: selectedResumeId || undefined,
      });

      if (data.jobDescription) {
        setSelectedJd(data.jobDescription);
        setJds((prev) => [data.jobDescription, ...prev.filter((j) => (j._id || j.id) !== (data.jobDescription._id || data.jobDescription.id))]);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Job description analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadSampleJd = () => {
    setTitle('Senior Full-Stack Engineer');
    setCompany('CloudVenture Scaleup');
    setJdText(`Job Title: Senior Full-Stack Engineer
Company: CloudVenture Scaleup
Location: Remote / Hybrid

About the Role:
We are seeking a Senior Full-Stack Engineer to architect our next-generation real-time collaboration engines and microservices infrastructure.

Key Responsibilities:
- Build high-concurrency real-time features using React 18, Node.js, Express, and WebSockets.
- Design resilient database schemas across MongoDB and PostgreSQL, optimizing compound indexes and read replicas.
- Implement distributed caching with Redis and event streaming using Kafka or RabbitMQ.
- Build automated test pipelines with Jest, Docker containerization, and Kubernetes deployments on AWS.

Required Qualifications:
- 4+ years of production experience in full-stack JavaScript/TypeScript engineering.
- Deep understanding of asynchronous event loops, streaming backpressure, and WebSocket lifecycle.
- Production proficiency with Docker, CI/CD pipelines, and microservices architecture.`);
    setError(null);
  };

  const handleDeleteJd = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this job description analysis?')) return;

    try {
      await jdService.deleteJd(id);
      const updated = jds.filter((j) => (j._id || j.id) !== id);
      setJds(updated);
      if ((selectedJd?._id || selectedJd?.id) === id) {
        setSelectedJd(updated.length > 0 ? updated[0] : null);
      }
    } catch (err) {
      setError('Failed to delete job description record.');
    }
  };

  const comparison = selectedJd?.resumeComparison || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-1">
              <Target className="w-3.5 h-3.5" />
              <span>JOB MATCH & READINESS AUDIT (PHASE 3)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Job Description Gap Analysis
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Compare actual job requirements against your resume skills. Google Gemini identifies missing competencies and generates targeted interview questions to prepare you.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLoadSampleJd}
              disabled={analyzing}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Load Sample Job Description</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form & Past Analyses Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Input Form */}
          <div className="lg:col-span-8 space-y-4">
            <form onSubmit={handleAnalyze} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Target Role Title (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Full-Stack Engineer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs py-2 px-3 outline-none focus:border-slate-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Company Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Stripe, FinTech Scaleup"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs py-2 px-3 outline-none focus:border-slate-600"
                  />
                </div>
              </div>

              {/* Resume Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Cross-Reference with Uploaded Resume
                </label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs py-2 px-3 outline-none focus:border-slate-600"
                >
                  <option value="">Default Profile Skills ({resumes.length === 0 ? 'No Resumes Uploaded' : 'Select Resume'})</option>
                  {resumes.map((r) => (
                    <option key={r._id || r.id} value={r._id || r.id}>
                      {r.fileName} (Parsed: {r.analysis?.domain || 'Full-Stack'})
                    </option>
                  ))}
                </select>
              </div>

              {/* JD Textarea */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Paste Job Description Text
                </label>
                <textarea
                  rows={6}
                  placeholder="Paste the full job description or requirements section here..."
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  required
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs p-3 outline-none focus:border-slate-600 font-sans leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={analyzing}
                  icon={Target}
                >
                  Analyze Requirements with Gemini
                </Button>
              </div>
            </form>
          </div>

          {/* Right: History of Analyzed JDs */}
          <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Building className="w-4 h-4 text-emerald-400" /> Analyzed Positions
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {jds.length} {jds.length === 1 ? 'position' : 'positions'}
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {jds.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-6 italic">
                  No job descriptions analyzed yet. Paste one or click "Load Sample" to begin.
                </div>
              ) : (
                jds.map((j) => {
                  const isCurrent = (selectedJd?._id || selectedJd?.id) === (j._id || j.id);
                  return (
                    <div
                      key={j._id || j.id}
                      onClick={() => setSelectedJd(j)}
                      className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                        isCurrent
                          ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="truncate pr-2 space-y-0.5">
                        <p className="font-semibold truncate text-slate-200">{j.title}</p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {j.company || 'Company'} • {new Date(j.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteJd(j._id || j.id, e)}
                        className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                        title="Delete JD"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Selected JD Readiness Report */}
        {selectedJd ? (
          <div className="space-y-6 pt-4 border-t border-slate-800/80">
            {/* Executive JD Header */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>TARGET ROLE READINESS SYNTHESIS</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">
                    {selectedJd.title}
                  </h2>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {selectedJd.company || 'Company'} • Experience: {selectedJd.experienceExpectations}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-300 mt-3 max-w-3xl leading-relaxed">
                    {comparison.readinessAssessment}
                  </p>
                </div>

                <div className="shrink-0">
                  <Link to={`/interview/setup?jd=${selectedJd._id || selectedJd.id}&role=${encodeURIComponent(selectedJd.title)}`}>
                    <Button variant="primary" size="md" icon={Target}>
                      Configure Interview with this JD
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Skills Comparison Matrix: Matched vs Missing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Matched Skills */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="flex items-center space-x-2 text-sm font-semibold text-emerald-400">
                  <Check className="w-4 h-4" />
                  <span>Matched Competencies ({comparison.matchedSkills?.length || 0})</span>
                </div>
                <p className="text-xs text-slate-400">Skills present in both the JD and your candidate profile:</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {comparison.matchedSkills?.length > 0 ? (
                    comparison.matchedSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs font-mono text-emerald-300 flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>{skill}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 italic">No direct matches identified.</span>
                  )}
                </div>
              </div>

              {/* Missing / Focus Skills */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="flex items-center space-x-2 text-sm font-semibold text-amber-400">
                  <TrendingUp className="w-4 h-4" />
                  <span>Skill Growth Focus ({comparison.missingSkills?.length || 0})</span>
                </div>
                <p className="text-xs text-slate-400">Requirements emphasized by this JD to review before interviewing:</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {comparison.missingSkills?.length > 0 ? (
                    comparison.missingSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-800 text-xs font-mono text-amber-300 flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        <span>{skill}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500 italic">All key technologies covered by your profile.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Targeted Interview Questions Generated for this JD */}
            {comparison.tailoredQuestions?.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <HelpCircle className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-white">Targeted Questions Derived from this Job Description</h3>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                    JD Specific
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {comparison.tailoredQuestions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-400 uppercase">{q.topic}</span>
                          <span className="text-[10px] font-medium text-emerald-400">{q.difficulty || 'Medium'}</span>
                        </div>
                        <p className="text-slate-200 font-medium leading-relaxed">"{q.question}"</p>
                        {q.targetedRequirement && (
                          <span className="text-[10px] text-slate-500 block italic">Target: {q.targetedRequirement}</span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-900 flex justify-end">
                        <Link
                          to={`/interview/setup?jd=${selectedJd._id || selectedJd.id}&role=${encodeURIComponent(selectedJd.title)}`}
                          className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        >
                          Practice with this question <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <Building className="w-10 h-10 text-slate-600 mx-auto" />
            <h3 className="text-base font-semibold text-white">No Job Description Selected</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Paste a target job posting above to generate skill match comparisons and tailored technical interview questions.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default JobDescriptionAnalysisPage;
