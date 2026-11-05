import React, { useState, useRef, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  FileText,
  Clock,
  Sparkles,
  Quote,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Bot,
  User,
  ShieldCheck,
} from 'lucide-react';

export default function ReportDashboard({
  sessionToken = 'demo-session-room-101',
  reportData = null,
  transcriptData = null,
  onBackToStudio = null,
}) {
  const [report, setReport] = useState(reportData);
  const [transcript, setTranscript] = useState(transcriptData || []);
  const [loading, setLoading] = useState(!reportData);
  const [error, setError] = useState(null);
  const [highlightedQuote, setHighlightedQuote] = useState('');
  const transcriptRef = useRef(null);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5001';
      const res = await fetch(`${serverUrl}/api/interviews/${sessionToken}/report`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to fetch evaluation report');
      }

      setReport(data.report);
      if (data.transcript && data.transcript.length > 0) {
        setTranscript(data.transcript);
      }
    } catch (err) {
      console.error('[ReportDashboard Error]', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!reportData) {
      fetchReport();
    } else {
      setReport(reportData);
      if (transcriptData) setTranscript(transcriptData);
    }
  }, [sessionToken, reportData, transcriptData]);

  // Click on evidence quote -> scroll and highlight in transcript
  const handleQuoteClick = (quote) => {
    setHighlightedQuote(quote);
    if (transcriptRef.current) {
      // Find element containing quote
      const turns = transcriptRef.current.querySelectorAll('.transcript-turn');
      for (const turn of turns) {
        if (turn.textContent.toLowerCase().includes(quote.toLowerCase())) {
          turn.scrollIntoView({ behavior: 'smooth', block: 'center' });
          break;
        }
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Strong Pass':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-700 shadow-emerald-900/30';
      case 'Pass':
        return 'bg-teal-950/80 text-teal-300 border-teal-700 shadow-teal-900/30';
      case 'Borderline':
        return 'bg-amber-950/80 text-amber-300 border-amber-700 shadow-amber-900/30';
      case 'Reject':
        return 'bg-rose-950/80 text-rose-300 border-rose-700 shadow-rose-900/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const getScoreColor = (score) => {
    if (score >= 85) return 'text-emerald-400';
    if (score >= 70) return 'text-teal-400';
    if (score >= 50) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getProgressColor = (score) => {
    if (score >= 85) return 'bg-emerald-400';
    if (score >= 70) return 'bg-teal-400';
    if (score >= 50) return 'bg-amber-400';
    return 'bg-rose-400';
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-4">
        <Sparkles className="w-10 h-10 text-teal-400 animate-spin mx-auto" />
        <h3 className="text-lg font-bold text-white">
          Generating LLM-as-a-Judge Evaluation Report...
        </h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Analyzing interview transcript turns, grading against rubric criteria, and verifying verbatim quote evidence.
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
        <h3 className="text-base font-bold text-white">Evaluation Not Available</h3>
        <p className="text-xs text-slate-400">{error || 'No report found for this session.'}</p>
        <button
          onClick={fetchReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry Fetch
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="text-xs uppercase tracking-wider font-bold text-teal-400">
                Recruiter Scorecard (Phase 4)
              </span>
              <span className="text-xs text-slate-500">•</span>
              <span className="text-xs font-mono text-slate-400">
                Session: {sessionToken}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Candidate Performance Evaluation
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
              {report.summary}
            </p>
          </div>

          {/* Overall Score Card */}
          <div className="flex items-center gap-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 shrink-0 shadow-lg">
            <div className="text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                Overall Score
              </span>
              <div className={`text-4xl font-extrabold font-mono ${getScoreColor(report.overallScore)}`}>
                {report.overallScore}
                <span className="text-sm text-slate-500 font-normal">/100</span>
              </div>
            </div>

            <div className="h-10 w-[1px] bg-slate-800" />

            <div className="text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                Hiring Status
              </span>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${getStatusBadge(
                  report.status
                )}`}
              >
                {report.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Skill Breakdown & Interactive Synchronized Transcript */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Criteria Breakdown, Strengths, Flags */}
        <div className="lg:col-span-7 space-y-6">
          {/* Skill Breakdown Cards */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
              <Award className="w-5 h-5 text-teal-400" />
              <h3 className="text-sm font-bold text-white">
                Skill Competency Breakdown
              </h3>
            </div>

            <div className="space-y-4">
              {report.breakdown?.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      {item.skill}
                    </span>
                    <span className={`text-xs font-mono font-bold ${getScoreColor(item.score)}`}>
                      {item.score}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getProgressColor(
                        item.score
                      )}`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.rationale}
                  </p>

                  {/* Evidence Quotes */}
                  {item.evidenceQuotes?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                        <Quote className="w-3 h-3 text-teal-400" /> Verbatim Evidence Quote:
                      </span>
                      {item.evidenceQuotes.map((quote, qIdx) => (
                        <button
                          key={qIdx}
                          onClick={() => handleQuoteClick(quote)}
                          className="w-full text-left text-[11px] font-mono bg-teal-950/40 hover:bg-teal-950/80 text-teal-300 border border-teal-800/60 rounded-lg p-2 transition-all flex items-center justify-between group"
                        >
                          <span className="truncate italic">"{quote}"</span>
                          <span className="text-[10px] text-teal-400 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0 ml-2">
                            View in Transcript <ChevronRight className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Strengths & Areas of Improvement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <h4 className="text-xs font-bold text-white">Demonstrated Strengths</h4>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                {report.strengths?.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvement */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center space-x-2 text-amber-400">
                <TrendingUp className="w-4 h-4" />
                <h4 className="text-xs font-bold text-white">Areas for Growth</h4>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                {report.areasOfImprovement?.map((area, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Personalized Actionable Study Plan */}
          {report.personalizedStudyPlan?.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Personalized AI Study & Practice Plan
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-slate-500">
                  {report.personalizedStudyPlan.length} Targeted Objectives
                </span>
              </div>

              <div className="space-y-3">
                {report.personalizedStudyPlan.map((plan, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-200">
                        {plan.topic}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-semibold ${
                          plan.priority === 'High'
                            ? 'bg-rose-950/80 text-rose-300 border border-rose-800'
                            : plan.priority === 'Medium'
                            ? 'bg-amber-950/80 text-amber-300 border border-amber-800'
                            : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {plan.priority} Priority
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {plan.actionableExercise}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Anti-Gaming & Guardrail Status */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  Integrity & Anti-Gaming Guardrails
                </span>
              </div>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                {report.antiGamingFlags?.length === 0 ? 'Verified Clean' : 'Flagged'}
              </span>
            </div>

            {report.antiGamingFlags?.length > 0 ? (
              <div className="mt-3 space-y-1">
                {report.antiGamingFlags.map((flag, idx) => (
                  <div key={idx} className="text-xs text-rose-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{flag}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-2">
                No prompt injections, adversarial role swaps, or memorized response patterns detected during this session.
              </p>
            )}
          </div>

          {/* Action Navigation Footer */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="/interview/setup"
              className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-center transition-colors shadow-sm"
            >
              Configure Another Mock Interview
            </a>
            <a
              href="/jd-analysis"
              className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-colors"
            >
              Analyze Job Match
            </a>
            <button
              onClick={() => window.print()}
              className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-800 transition-colors"
            >
              Print Scorecard
            </button>
          </div>
        </div>

        {/* Right: Synchronized Interactive Transcript */}
        <div className="lg:col-span-5 flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg h-[640px]">
          <div className="p-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-bold text-slate-200">
                Synchronized Transcript
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {transcript.length} turns
            </span>
          </div>

          {/* Scrollable Transcript List */}
          <div
            ref={transcriptRef}
            className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-sans bg-slate-950/80"
          >
            {transcript.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 italic text-center">
                No transcript turns logged.
              </div>
            ) : (
              transcript.map((turn, idx) => {
                const isHighlighted =
                  highlightedQuote &&
                  turn.text.toLowerCase().includes(highlightedQuote.toLowerCase());

                return (
                  <div
                    key={idx}
                    className={`transcript-turn rounded-xl p-3 border transition-all duration-300 ${
                      isHighlighted
                        ? 'bg-amber-950/60 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.25)] ring-1 ring-amber-400'
                        : turn.speaker === 'candidate'
                        ? 'bg-slate-900/90 border-slate-800 ml-4'
                        : 'bg-teal-950/30 border-teal-900/50 mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center space-x-1.5">
                        {turn.speaker === 'ai' ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-teal-400" />
                            <span className="font-bold text-[11px] text-teal-300">
                              Interviewer Alex
                            </span>
                          </>
                        ) : (
                          <>
                            <User className="w-3.5 h-3.5 text-slate-300" />
                            <span className="font-bold text-[11px] text-slate-200">
                              Candidate
                            </span>
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {turn.timestamp ? new Date(turn.timestamp).toLocaleTimeString() : ''}
                      </span>
                    </div>

                    <p className="text-slate-300 leading-relaxed">{turn.text}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
