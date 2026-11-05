import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Button from '../components/common/Button';
import { resumeService } from '../services/resumeService';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Trash2,
  Clock,
  Briefcase,
  Layers,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  HelpCircle,
  ExternalLink,
  Code2,
  Cpu,
  Loader2,
} from 'lucide-react';

export const ResumeAnalysisPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  // Load user's uploaded resumes
  const fetchResumes = async () => {
    try {
      setLoadingHistory(true);
      const data = await resumeService.getMyResumes();
      if (data.resumes) {
        setResumes(data.resumes);
        if (data.resumes.length > 0 && !selectedResume) {
          setSelectedResume(data.resumes[0]);
        }
      }
    } catch (err) {
      console.warn('[ResumePage] Fetch resumes note:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  // Handle Drag & Drop
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please upload a valid PDF document.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds the 10MB limit.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const data = await resumeService.uploadResume(file, (progress) => {
        setUploadProgress(progress);
      });

      if (data.resume) {
        setSelectedResume(data.resume);
        setResumes((prev) => [data.resume, ...prev.filter((r) => r._id !== data.resume._id)]);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Resume upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteResume = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this resume analysis?')) return;

    try {
      await resumeService.deleteResume(id);
      const updated = resumes.filter((r) => (r._id || r.id) !== id);
      setResumes(updated);
      if ((selectedResume?._id || selectedResume?.id) === id) {
        setSelectedResume(updated.length > 0 ? updated[0] : null);
      }
    } catch (err) {
      setError('Failed to delete resume record.');
    }
  };

  // Sample Resume Generator for 1-click test
  const handleGenerateSampleResume = async () => {
    setUploading(true);
    setUploadProgress(40);
    setError(null);

    // Create a real minimal PDF in the browser using Blob
    const samplePdfString = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 280 >>
stream
BT
/F1 12 Tf
100 720 Td
(Alex Mercer - Senior Full Stack Engineer) Tj
0 -22 Td
(Email: alex.mercer@hireyou.dev | Location: San Francisco, CA) Tj
0 -22 Td
(Skills: React, Node.js, Express, MongoDB, TypeScript, Docker, Redis, Socket.io) Tj
0 -22 Td
(Experience: Senior Engineer at TechCorp - Led real-time distributed microservices) Tj
0 -22 Td
(Projects: Real-Time AI Interview Platform using WebSockets, Web Audio API, and Gemini) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000222 00000 n 
0000000554 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
635
%%EOF`;

    const blob = new Blob([samplePdfString], { type: 'application/pdf' });
    const sampleFile = new File([blob], 'Alex_Mercer_FullStack_Resume.pdf', {
      type: 'application/pdf',
    });

    await processFile(sampleFile);
  };

  const parsed = selectedResume?.parsedData || {};
  const analysis = selectedResume?.analysis || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI RESUME DIAGNOSTICS (PHASE 2)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Resume Analysis & Skill Gap Audit
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Extract factual project architectures, technologies, and career milestones. Google Gemini generates tailored technical questions grounded directly in your work.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateSampleResume}
              disabled={uploading}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Test with Sample Resume</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Upload & History Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload Dropzone */}
          <div className="lg:col-span-8">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-emerald-400 bg-emerald-950/20 shadow-[0_0_20px_rgba(52,211,153,0.15)]'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="max-w-md mx-auto space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
                  {uploading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <UploadCloud className="w-6 h-6" />
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {uploading
                      ? 'Analyzing resume with Gemini AI...'
                      : 'Upload your PDF Resume'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Drag and drop your resume file here, or click to browse. Max size 10MB.
                  </p>
                </div>

                {uploading && (
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700 mt-3">
                    <div
                      className="bg-emerald-400 h-full rounded-full transition-all duration-300 animate-pulse"
                      style={{ width: `${Math.max(25, uploadProgress)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Uploaded History List */}
          <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-400" /> Uploaded Resumes
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {resumes.length} {resumes.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {resumes.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-6 italic">
                  No resumes uploaded yet. Upload a PDF or click "Test with Sample Resume" above.
                </div>
              ) : (
                resumes.map((r) => {
                  const isCurrent = (selectedResume?._id || selectedResume?.id) === (r._id || r.id);
                  return (
                    <div
                      key={r._id || r.id}
                      onClick={() => setSelectedResume(r)}
                      className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                        isCurrent
                          ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <div className="truncate pr-2 space-y-0.5">
                        <p className="font-medium truncate text-slate-200">{r.fileName}</p>
                        <p className="text-[10px] text-slate-500 font-mono">
                          {new Date(r.createdAt).toLocaleDateString()} • {r.analysis?.seniorityEstimate || 'Mid'}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteResume(r._id || r.id, e)}
                        className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                        title="Delete resume"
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

        {/* Selected Resume Analysis Diagnostic View */}
        {selectedResume ? (
          <div className="space-y-6 pt-4 border-t border-slate-800/80">
            {/* Executive Profile Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>PARSED RESUME PROFILE</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">
                    {parsed.candidateName || 'Candidate'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-3xl leading-relaxed">
                    {analysis.summary}
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-slate-950 border border-slate-800 rounded-2xl p-4 shrink-0">
                  <div className="text-center px-2">
                    <span className="text-[11px] font-mono text-slate-500 block uppercase">
                      Domain
                    </span>
                    <span className="text-xs font-bold text-white">
                      {analysis.domain || 'Full-Stack'}
                    </span>
                  </div>

                  <div className="h-8 w-[1px] bg-slate-800" />

                  <div className="text-center px-2">
                    <span className="text-[11px] font-mono text-slate-500 block uppercase">
                      Estimated Level
                    </span>
                    <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                      {analysis.seniorityEstimate || 'Mid'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Grid: Skills & Strengths/Gaps */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Skills & Projects */}
              <div className="lg:col-span-7 space-y-6">
                {/* Core Skills Matrix */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
                  <div className="flex items-center space-x-2 text-sm font-semibold text-white">
                    <Code2 className="w-4 h-4 text-emerald-400" />
                    <span>Extracted Technical Competencies ({parsed.skills?.length || 0})</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {parsed.skills?.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Projects Deep Dive */}
                {parsed.projects?.length > 0 && (
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Layers className="w-4 h-4 text-teal-400" />
                      <span>Extracted Projects & Systems</span>
                    </div>

                    <div className="space-y-4">
                      {parsed.projects.map((proj, pIdx) => (
                        <div
                          key={pIdx}
                          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white text-sm">{proj.title}</span>
                          </div>
                          {proj.description && (
                            <p className="text-slate-400 leading-relaxed">{proj.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {proj.technologies?.map((tech, tIdx) => (
                              <span
                                key={tIdx}
                                className="px-2 py-0.5 rounded bg-slate-900 text-[11px] font-mono text-emerald-400 border border-emerald-900/40"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Work History */}
                {parsed.workHistory?.length > 0 && (
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Briefcase className="w-4 h-4 text-indigo-400" />
                      <span>Work & Experience Timeline</span>
                    </div>

                    <div className="space-y-3">
                      {parsed.workHistory.map((work, wIdx) => (
                        <div
                          key={wIdx}
                          className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">{work.role}</span>
                            <span className="text-[11px] text-slate-500 font-mono">{work.duration}</span>
                          </div>
                          <p className="text-slate-400 font-medium">{work.company}</p>
                          {work.highlights?.length > 0 && (
                            <ul className="list-disc list-inside text-slate-400 space-y-1 pt-1 text-[11px]">
                              {work.highlights.map((h, hIdx) => (
                                <li key={hIdx}>{h}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Strengths, Gaps & Tailored Questions */}
              <div className="lg:col-span-5 space-y-6">
                {/* AI Strengths & Identified Gaps */}
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
                  <div className="space-y-2">
                    <span className="font-bold text-white flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Observed Technical Strengths
                    </span>
                    <ul className="space-y-1.5 text-slate-300">
                      {analysis.strengths?.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-emerald-400">•</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <span className="font-bold text-white flex items-center gap-1.5 text-amber-400">
                      <TrendingUp className="w-4 h-4" /> Potential Gaps / Exploration Areas
                    </span>
                    <ul className="space-y-1.5 text-slate-300">
                      {analysis.potentialGaps?.map((gap, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-amber-400">•</span>
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Recommended Topics */}
                {analysis.recommendedTopics?.length > 0 && (
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-teal-400" /> Recommended Revision Topics
                    </span>
                    <div className="space-y-1.5">
                      {analysis.recommendedTopics.map((topic, tIdx) => (
                        <div
                          key={tIdx}
                          className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[11px]"
                        >
                          {topic}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tailored Interview Questions Generated from Resume */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-emerald-400" />
                      Gemini Interview Questions
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                      Tailored to Resume
                    </span>
                  </div>

                  <div className="space-y-3">
                    {analysis.suggestedQuestions?.map((q, qIdx) => (
                      <div
                        key={qIdx}
                        className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-500 uppercase">
                            {q.topic || 'System Design'}
                          </span>
                          <span className="text-[10px] font-medium text-emerald-400">
                            {q.expectedDepth || 'Intermediate'}
                          </span>
                        </div>
                        <p className="text-slate-200 font-medium leading-relaxed">
                          "{q.question}"
                        </p>
                        {q.relatedTo && (
                          <span className="text-[10px] text-slate-500 block italic">
                            Context: {q.relatedTo}
                          </span>
                        )}
                        <div className="pt-1">
                          <Link
                            to="/interview/studio"
                            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                          >
                            Practice this in Live AI Studio <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-600 mx-auto" />
            <h3 className="text-base font-semibold text-white">No Resume Selected</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Upload your PDF resume above to run real-time skill extraction, project parsing, and tailored AI question generation.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default ResumeAnalysisPage;
