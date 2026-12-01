import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/common/AppShell';
import Button from '../components/common/Button';
import { resumeService } from '../services/resumeService';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trash2,
  Briefcase,
  Layers,
  Loader2,
} from 'lucide-react';

export const ResumeAnalysisPage = () => {
  const fileInputRef = useRef(null);

  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const fetchResumes = async () => {
    try {
      const data = await resumeService.getMyResumes();
      if (data.resumes) {
        setResumes(data.resumes);
        if (data.resumes.length > 0 && !selectedResume) {
          setSelectedResume(data.resumes[0]);
        }
      }
    } catch (err) {
      console.warn('[ResumePage] Fetch resumes note:', err.message);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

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
      setError('Please upload a PDF file.');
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
    if (!window.confirm('Delete this resume review?')) return;

    try {
      await resumeService.deleteResume(id);
      const updated = resumes.filter((r) => (r._id || r.id) !== id);
      setResumes(updated);
      if ((selectedResume?._id || selectedResume?.id) === id) {
        setSelectedResume(updated.length > 0 ? updated[0] : null);
      }
    } catch {
      setError('Failed to delete resume record.');
    }
  };

  const handleGenerateSampleResume = async () => {
    setUploading(true);
    setUploadProgress(40);
    setError(null);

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
(Aarav Sharma - Senior Full Stack Engineer) Tj
0 -22 Td
(Email: aarav.sharma@hireyou.dev | Location: Bengaluru, India) Tj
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
    const sampleFile = new File([blob], 'Aarav_Sharma_FullStack_Resume.pdf', {
      type: 'application/pdf',
    });

    await processFile(sampleFile);
  };

  const parsed = selectedResume?.parsedData || {};
  const analysis = selectedResume?.analysis || {};

  return (
    <AppShell title="Resume Review">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DA]">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Resume review
            </h1>
            <p className="text-sm text-zinc-600 max-w-2xl">
              Upload a PDF resume to extract your stack, project history, and targeted technical practice questions.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleGenerateSampleResume}
            disabled={uploading}
          >
            Try with sample PDF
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

        {/* Upload & Saved List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload PDF resume"
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-blue-600 bg-blue-50/60'
                  : 'border-[#D8D4CA] hover:border-zinc-500 bg-white'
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
                <div className="w-11 h-11 rounded-xl bg-[#F7F6F2] border border-[#E5E2DA] flex items-center justify-center text-zinc-700 mx-auto">
                  {uploading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-5 h-5" />
                  )}
                </div>

                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">
                    {uploading ? 'Reading and analyzing PDF...' : 'Drop your PDF resume here'}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    Or click to choose a file from your computer. Max 10MB.
                  </p>
                </div>

                {uploading && (
                  <div className="w-full bg-[#EFECE6] rounded-full h-2 overflow-hidden mt-3">
                    <div
                      className="bg-zinc-900 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(25, uploadProgress)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
              <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-zinc-500" /> Uploaded files
              </span>
              <span className="text-xs font-mono text-zinc-500">{resumes.length}</span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {resumes.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  No resumes uploaded yet.
                </p>
              ) : (
                resumes.map((r) => {
                  const isCurrent = (selectedResume?._id || selectedResume?.id) === (r._id || r.id);
                  return (
                    <div
                      key={r._id || r.id}
                      onClick={() => setSelectedResume(r)}
                      className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-[#F7F6F2] border-zinc-900 text-zinc-900'
                          : 'bg-white border-[#E5E2DA] text-zinc-600 hover:border-zinc-400'
                      }`}
                    >
                      <div className="truncate space-y-0.5">
                        <p className="font-medium truncate text-zinc-900">{r.fileName}</p>
                        <p className="text-[11px] text-zinc-500">
                          {new Date(r.createdAt).toLocaleDateString()} · {r.analysis?.seniorityEstimate || 'Mid'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteResume(r._id || r.id, e)}
                        className="text-zinc-400 hover:text-rose-700 p-1 rounded transition-colors"
                        aria-label={`Delete ${r.fileName}`}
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

        {/* Selected Resume Breakdown */}
        {selectedResume ? (
          <div className="space-y-6 pt-2">
            {/* Summary Card */}
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Parsed profile</span>
                  </div>
                  <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">
                    {parsed.candidateName || 'Candidate'}
                  </h2>
                  <p className="text-sm text-zinc-600 max-w-3xl leading-relaxed">
                    {analysis.summary}
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-[#F7F6F2] border border-[#E5E2DA] rounded-xl p-4 shrink-0">
                  <div className="px-2">
                    <span className="text-[11px] text-zinc-500 block">Domain</span>
                    <span className="text-xs font-semibold text-zinc-900">
                      {analysis.domain || 'Full-Stack'}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-[#E5E2DA]" />
                  <div className="px-2">
                    <span className="text-[11px] text-zinc-500 block">Level</span>
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md text-xs font-semibold bg-white border border-[#E5E2DA] text-zinc-900">
                      {analysis.seniorityEstimate || 'Mid'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Extracted skills ({parsed.skills?.length || 0})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {parsed.skills?.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-[#F7F6F2] border border-[#E5E2DA] text-xs font-medium text-zinc-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {parsed.projects?.length > 0 && (
                  <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                      <Layers className="w-4 h-4 text-zinc-500" />
                      <h3>Projects</h3>
                    </div>

                    <div className="space-y-3">
                      {parsed.projects.map((proj, pIdx) => (
                        <div
                          key={pIdx}
                          className="p-4 rounded-lg bg-[#FAF9F6] border border-[#EFECE6] space-y-2"
                        >
                          <h4 className="font-semibold text-zinc-900 text-sm">{proj.title}</h4>
                          {proj.description && (
                            <p className="text-xs text-zinc-600 leading-relaxed">{proj.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {proj.technologies?.map((tech, tIdx) => (
                              <span
                                key={tIdx}
                                className="px-2 py-0.5 rounded bg-white text-[11px] font-mono text-zinc-700 border border-[#E5E2DA]"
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

                {parsed.workHistory?.length > 0 && (
                  <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                      <Briefcase className="w-4 h-4 text-zinc-500" />
                      <h3>Experience</h3>
                    </div>

                    <div className="space-y-3">
                      {parsed.workHistory.map((work, wIdx) => (
                        <div
                          key={wIdx}
                          className="p-4 rounded-lg bg-[#FAF9F6] border border-[#EFECE6] space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-zinc-900 text-sm">{work.role}</span>
                            <span className="text-[11px] text-zinc-500 font-mono">{work.duration}</span>
                          </div>
                          <p className="text-zinc-700 font-medium">{work.company}</p>
                          {work.highlights?.length > 0 && (
                            <ul className="list-disc list-inside text-zinc-600 space-y-1 pt-1">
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

              {/* Right Column */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4 text-xs">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-zinc-900 text-sm">Strengths</h3>
                    <ul className="space-y-1.5 text-zinc-700">
                      {analysis.strengths?.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-emerald-700 font-bold">•</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[#EFECE6] space-y-2">
                    <h3 className="font-semibold text-zinc-900 text-sm">Areas to reinforce</h3>
                    <ul className="space-y-1.5 text-zinc-700">
                      {analysis.potentialGaps?.map((gap, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-amber-700 font-bold">•</span>
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {analysis.recommendedTopics?.length > 0 && (
                  <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-3 text-xs">
                    <h3 className="font-semibold text-zinc-900 text-sm">Suggested review topics</h3>
                    <div className="space-y-1.5">
                      {analysis.recommendedTopics.map((topic, tIdx) => (
                        <div
                          key={tIdx}
                          className="p-2.5 rounded-lg bg-[#F7F6F2] border border-[#EFECE6] text-zinc-800"
                        >
                          {topic}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                    <h3 className="text-sm font-semibold text-zinc-900">Tailored questions</h3>
                    <span className="text-[11px] font-medium text-zinc-500">From your resume</span>
                  </div>

                  <div className="space-y-3">
                    {analysis.suggestedQuestions?.map((q, qIdx) => (
                      <div
                        key={qIdx}
                        className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#EFECE6] space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-zinc-500">
                          <span className="font-medium">{q.topic || 'System Design'}</span>
                          <span>{q.expectedDepth || 'Intermediate'}</span>
                        </div>
                        <p className="text-zinc-900 font-medium leading-relaxed">“{q.question}”</p>
                        {q.relatedTo && (
                          <span className="text-[11px] text-zinc-500 block">{q.relatedTo}</span>
                        )}
                        <div className="pt-1">
                          <Link
                            to="/interview/setup"
                            className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                          >
                            Practice this in an interview <ArrowRight className="w-3 h-3" />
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
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-12 text-center space-y-2">
            <FileText className="w-8 h-8 text-zinc-400 mx-auto" />
            <h2 className="text-sm font-semibold text-zinc-900">No resume selected</h2>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Upload a PDF resume above or load the sample PDF to inspect the extracted profile.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
};

export default ResumeAnalysisPage;
