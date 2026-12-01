import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import {
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  FileText,
  Quote,
  ChevronRight,
  RefreshCw,
  Bot,
  User,
  ShieldCheck,
  Loader2,
  Printer,
} from 'lucide-react';

export default function ReportDashboard({
  sessionToken = 'demo-session-room-101',
  reportData = null,
  transcriptData = null,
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
      const res = await api.get(`/interviews/${sessionToken}/report`);
      const data = res.data;

      setReport(data.report);
      if (data.transcript && data.transcript.length > 0) {
        setTranscript(data.transcript);
      }
    } catch (err) {
      console.error('[ReportDashboard Error]', err);
      setError(err.response?.data?.message || err.message || 'Failed to fetch evaluation report');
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

  const handleQuoteClick = (quote) => {
    setHighlightedQuote(quote);
    if (transcriptRef.current) {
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
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Pass':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Borderline':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Reject':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-zinc-100 text-zinc-700 border-zinc-200';
    }
  };

  const getProgressColor = (score) => {
    if (score >= 85) return 'bg-emerald-700';
    if (score >= 70) return 'bg-blue-600';
    if (score >= 50) return 'bg-amber-600';
    return 'bg-rose-700';
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-12 text-center space-y-3">
        <Loader2 className="w-7 h-7 text-zinc-800 animate-spin mx-auto" />
        <h2 className="text-base font-semibold text-zinc-900">Compiling scorecard...</h2>
        <p className="text-xs text-zinc-500 max-w-md mx-auto">
          Reviewing transcript turns and matching evidence quotes.
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
        <h2 className="text-base font-semibold text-zinc-900">Scorecard unavailable</h2>
        <p className="text-xs text-zinc-600">{error || 'No report found for this session.'}</p>
        <button
          type="button"
          onClick={fetchReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Summary Banner */}
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
              <span>Session</span>
              <span>·</span>
              <span>{sessionToken}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
              Performance scorecard
            </h1>
            <p className="text-sm text-zinc-600 max-w-2xl leading-relaxed">{report.summary}</p>
          </div>

          <div className="flex items-center gap-5 bg-[#F7F6F2] border border-[#E5E2DA] rounded-xl p-5 shrink-0">
            <div className="text-center">
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">
                Overall score
              </span>
              <div className="text-3xl font-bold font-mono text-zinc-900 tabular-nums">
                {report.overallScore}
                <span className="text-sm text-zinc-400 font-normal">/100</span>
              </div>
            </div>

            <div className="h-10 w-px bg-[#E5E2DA]" />

            <div className="text-center">
              <span className="text-[11px] font-medium text-zinc-500 block mb-1">Verdict</span>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(
                  report.status
                )}`}
              >
                {report.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Breakdown & Feedback */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-zinc-900 border-b border-[#EFECE6] pb-3">
              Competency breakdown
            </h2>

            <div className="space-y-4">
              {report.breakdown?.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-[#FAF9F6] border border-[#EFECE6] rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-900">{item.skill}</span>
                    <span className="text-xs font-mono font-bold text-zinc-900 tabular-nums">
                      {item.score}%
                    </span>
                  </div>

                  <div className="w-full bg-[#E5E2DA] rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getProgressColor(
                        item.score
                      )}`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>

                  <p className="text-xs text-zinc-600 leading-relaxed">{item.rationale}</p>

                  {item.evidenceQuotes?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-medium text-zinc-500 inline-flex items-center gap-1">
                        <Quote className="w-3 h-3" /> Transcript evidence:
                      </span>
                      {item.evidenceQuotes.map((quote, qIdx) => (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => handleQuoteClick(quote)}
                          className="w-full text-left text-xs font-mono bg-white hover:bg-blue-50 text-zinc-800 border border-[#E5E2DA] hover:border-blue-300 rounded-lg p-2.5 transition-colors flex items-center justify-between gap-2 group"
                        >
                          <span className="truncate italic">“{quote}”</span>
                          <span className="text-[11px] font-sans font-medium text-blue-700 shrink-0 inline-flex items-center gap-0.5">
                            Locate <ChevronRight className="w-3 h-3" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-zinc-900">Strengths</h3>
              </div>
              <ul className="space-y-2 text-xs text-zinc-700">
                {report.strengths?.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-700 font-bold">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-semibold text-zinc-900">Areas to improve</h3>
              </div>
              <ul className="space-y-2 text-xs text-zinc-700">
                {report.areasOfImprovement?.map((area, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-700 font-bold">•</span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {report.personalizedStudyPlan?.length > 0 && (
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <h3 className="text-sm font-semibold text-zinc-900">Follow-up study plan</h3>
                <span className="text-xs text-zinc-500">
                  {report.personalizedStudyPlan.length} items
                </span>
              </div>

              <div className="space-y-3">
                {report.personalizedStudyPlan.map((plan, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#EFECE6] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900">{plan.topic}</span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-medium border ${
                          plan.priority === 'High'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : plan.priority === 'Medium'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {plan.priority}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{plan.actionableExercise}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Integrity */}
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span className="text-xs font-semibold text-zinc-900">Session integrity</span>
              </div>
              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {report.antiGamingFlags?.length === 0 ? 'Clean' : 'Flagged'}
              </span>
            </div>

            {report.antiGamingFlags?.length > 0 ? (
              <div className="mt-3 space-y-1">
                {report.antiGamingFlags.map((flag, idx) => (
                  <div key={idx} className="text-xs text-rose-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{flag}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 mt-2">
                No prompt-injection or evasion patterns detected in this transcript.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 print:hidden">
            <Link
              to="/interview/setup"
              className="flex-1 py-2.5 px-4 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white text-center transition-colors"
            >
              Start another interview
            </Link>
            <Link
              to="/jd-analysis"
              className="py-2.5 px-4 rounded-lg text-xs font-medium bg-white hover:bg-[#F7F6F2] text-zinc-800 border border-zinc-300 transition-colors"
            >
              Check job match
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="py-2.5 px-4 rounded-lg text-xs font-medium bg-white hover:bg-[#F7F6F2] text-zinc-700 border border-zinc-300 transition-colors inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Right: Synchronized Transcript */}
        <div className="lg:col-span-5 flex flex-col bg-white border border-[#E5E2DA] rounded-xl overflow-hidden h-[640px]">
          <div className="px-4 py-3.5 bg-[#FAF9F6] border-b border-[#E5E2DA] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-zinc-500" />
              <span className="text-xs font-semibold text-zinc-900">Transcript</span>
            </div>
            <span className="text-xs font-mono text-zinc-500">{transcript.length} turns</span>
          </div>

          <div
            ref={transcriptRef}
            className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-[#FAF9F6]"
          >
            {transcript.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-500 text-center">
                No transcript recorded.
              </div>
            ) : (
              transcript.map((turn, idx) => {
                const isHighlighted =
                  highlightedQuote &&
                  turn.text.toLowerCase().includes(highlightedQuote.toLowerCase());

                return (
                  <div
                    key={idx}
                    className={`transcript-turn rounded-xl p-3.5 border transition-colors ${
                      isHighlighted
                        ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400'
                        : turn.speaker === 'candidate'
                        ? 'bg-white border-[#E5E2DA] ml-4'
                        : 'bg-[#F1EFEA] border-[#E5E2DA] mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        {turn.speaker === 'ai' ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-zinc-600" />
                            <span className="font-semibold text-[11px] text-zinc-800">
                              Interviewer
                            </span>
                          </>
                        ) : (
                          <>
                            <User className="w-3.5 h-3.5 text-blue-700" />
                            <span className="font-semibold text-[11px] text-zinc-900">You</span>
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {turn.timestamp ? new Date(turn.timestamp).toLocaleTimeString() : ''}
                      </span>
                    </div>

                    <p className="text-zinc-800 leading-relaxed">{turn.text}</p>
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
