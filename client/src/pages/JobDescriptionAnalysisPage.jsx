import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/common/AppShell';
import Button from '../components/common/Button';
import { jdService } from '../services/jdService';
import { resumeService } from '../services/resumeService';
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
  Check,
  Target,
  Building,
} from 'lucide-react';

export const JobDescriptionAnalysisPage = () => {
  const [jdText, setJdText] = useState('');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumes, setResumes] = useState([]);
  const [jds, setJds] = useState([]);
  const [selectedJd, setSelectedJd] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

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
      setError('Please enter a job description with at least 30 characters.');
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
        setJds((prev) => [
          data.jobDescription,
          ...prev.filter((j) => (j._id || j.id) !== (data.jobDescription._id || data.jobDescription.id)),
        ]);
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
    } catch {
      setError('Failed to delete job description record.');
    }
  };

  const comparison = selectedJd?.resumeComparison || {};

  return (
    <AppShell title="Job Match">
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DA]">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Job match & gap check
            </h1>
            <p className="text-sm text-zinc-600 max-w-2xl">
              Compare a job posting against your resume or profile skills to see what overlaps and what to practice first.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleLoadSampleJd}
            disabled={analyzing}
          >
            Load sample posting
          </Button>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <form
              onSubmit={handleAnalyze}
              className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="jd-title" className="block text-sm font-medium text-zinc-800">
                    Role title <span className="text-zinc-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="jd-title"
                    type="text"
                    placeholder="e.g. Senior Full-Stack Engineer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-sm min-h-[40px] px-3 outline-none focus-visible:border-zinc-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="jd-company" className="block text-sm font-medium text-zinc-800">
                    Company <span className="text-zinc-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="jd-company"
                    type="text"
                    placeholder="e.g. Stripe"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-sm min-h-[40px] px-3 outline-none focus-visible:border-zinc-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="jd-resume" className="block text-sm font-medium text-zinc-800">
                  Compare against
                </label>
                <select
                  id="jd-resume"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 text-sm min-h-[40px] px-3 outline-none focus-visible:border-zinc-900"
                >
                  <option value="">
                    Profile skills ({resumes.length === 0 ? 'No resumes uploaded' : 'Use profile skills'})
                  </option>
                  {resumes.map((r) => (
                    <option key={r._id || r.id} value={r._id || r.id}>
                      {r.fileName} ({r.analysis?.domain || 'Full-Stack'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="jd-text" className="block text-sm font-medium text-zinc-800">
                  Job description
                </label>
                <textarea
                  id="jd-text"
                  rows={6}
                  placeholder="Paste the job posting or requirements section here..."
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  required
                  className="w-full rounded-lg bg-white border border-zinc-300 text-zinc-900 placeholder-zinc-400 text-sm p-3 outline-none focus-visible:border-zinc-900 resize-y leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" variant="primary" size="md" isLoading={analyzing} icon={Target}>
                  Analyze requirements
                </Button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <Building className="w-4 h-4 text-zinc-500" /> Saved postings
              </span>
              <span className="text-xs font-mono text-zinc-500">{jds.length}</span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {jds.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  No job postings analyzed yet.
                </p>
              ) : (
                jds.map((j) => {
                  const isCurrent = (selectedJd?._id || selectedJd?.id) === (j._id || j.id);
                  return (
                    <div
                      key={j._id || j.id}
                      onClick={() => setSelectedJd(j)}
                      className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-[#F7F6F2] border-zinc-900 text-zinc-900'
                          : 'bg-white border-[#E5E2DA] text-zinc-600 hover:border-zinc-400'
                      }`}
                    >
                      <div className="truncate space-y-0.5">
                        <p className="font-semibold truncate text-zinc-900">{j.title}</p>
                        <p className="text-[11px] text-zinc-500">
                          {j.company || 'Company'} · {new Date(j.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteJd(j._id || j.id, e)}
                        className="text-zinc-400 hover:text-rose-700 p-1 rounded transition-colors"
                        aria-label={`Delete ${j.title}`}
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

        {/* Selected JD Report */}
        {selectedJd ? (
          <div className="space-y-6 pt-2">
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Readiness assessment</span>
                  </div>
                  <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">
                    {selectedJd.title}
                  </h2>
                  <p className="text-xs text-zinc-500 font-mono">
                    {selectedJd.company || 'Company'} · {selectedJd.experienceExpectations}
                  </p>
                  <p className="text-sm text-zinc-700 max-w-3xl leading-relaxed pt-1">
                    {comparison.readinessAssessment}
                  </p>
                </div>

                <div className="shrink-0">
                  <Link
                    to={`/interview/setup?jd=${selectedJd._id || selectedJd.id}&role=${encodeURIComponent(
                      selectedJd.title
                    )}`}
                  >
                    <Button variant="primary" size="md" icon={Target}>
                      Practice for this role
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-900">
                  Matched skills ({comparison.matchedSkills?.length || 0})
                </h3>
                <p className="text-xs text-zinc-500">Present in both this posting and your profile:</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {comparison.matchedSkills?.length > 0 ? (
                    comparison.matchedSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span>{skill}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-500">No direct overlaps found.</span>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-900">
                  Gaps to review ({comparison.missingSkills?.length || 0})
                </h3>
                <p className="text-xs text-zinc-500">Emphasized in the posting but missing from your profile:</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {comparison.missingSkills?.length > 0 ? (
                    comparison.missingSkills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-500">All listed requirements are covered.</span>
                  )}
                </div>
              </div>
            </div>

            {comparison.tailoredQuestions?.length > 0 && (
              <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Suggested practice questions
                  </h3>
                  <span className="text-xs text-zinc-500">Based on posting requirements</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {comparison.tailoredQuestions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-4 rounded-lg bg-[#FAF9F6] border border-[#EFECE6] space-y-2 text-xs flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-500">
                          <span className="font-medium">{q.topic}</span>
                          <span>{q.difficulty || 'Medium'}</span>
                        </div>
                        <p className="text-zinc-900 font-medium leading-relaxed text-sm">
                          “{q.question}”
                        </p>
                        {q.targetedRequirement && (
                          <span className="text-[11px] text-zinc-500 block">
                            Target: {q.targetedRequirement}
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#EFECE6] flex justify-end">
                        <Link
                          to={`/interview/setup?jd=${selectedJd._id || selectedJd.id}&role=${encodeURIComponent(
                            selectedJd.title
                          )}`}
                          className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                        >
                          Practice this role <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-12 text-center space-y-2">
            <Building className="w-8 h-8 text-zinc-400 mx-auto" />
            <h2 className="text-sm font-semibold text-zinc-900">No posting selected</h2>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Paste a job description above or load the sample posting to compare your readiness.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default JobDescriptionAnalysisPage;
