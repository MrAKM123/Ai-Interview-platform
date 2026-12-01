import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import AppShell from '../components/common/AppShell';
import Button from '../components/common/Button';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import {
  Mic,
  ArrowRight,
  FileText,
  Briefcase,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';

export const Dashboard = () => {
  const { user } = useAuth();
  const [candidateData, setCandidateData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCandidateHistory = async () => {
      try {
        const candidateId = user?._id || user?.id || 'demo_cand';
        const res = await api.get(`/candidates/${candidateId}/report`);
        if (res.data?.success) {
          setCandidateData(res.data);
        }
      } catch (err) {
        console.warn('[Dashboard] Candidate history note:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCandidateHistory();
  }, [user]);

  const recentSessions = candidateData?.history?.length
    ? candidateData.history
    : [
        {
          sessionId: 'demo-session-room-101',
          sessionToken: 'demo-session-room-101',
          role: user?.targetRole || 'Senior Full-Stack Engineer',
          overallScore: 88,
          resultStatus: 'Strong Pass',
          createdAt: new Date().toISOString(),
        },
      ];

  const totalInterviews = candidateData?.totalInterviews || recentSessions.length;

  const averageScore = Math.round(
    recentSessions.reduce((acc, s) => acc + (s.overallScore || 75), 0) /
      Math.max(1, recentSessions.length)
  );

  const scoreTrendData =
    recentSessions.length > 1
      ? recentSessions.map((s, i) => ({
          name: `Session ${i + 1}`,
          score: s.overallScore || 75,
        }))
      : [
          { name: 'Session 1', score: 72 },
          { name: 'Session 2', score: 78 },
          { name: 'Session 3', score: 84 },
          { name: 'Latest', score: averageScore },
        ];

  const competencyData = [
    { skill: 'Architecture', score: 92 },
    { skill: 'WebSockets', score: 87 },
    { skill: 'Problem Solving', score: 85 },
    { skill: 'Reliability', score: 88 },
  ];

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';

  return (
    <AppShell title="Overview">
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DA]">
          <div className="space-y-1">
            <p className="text-xs font-medium text-zinc-500 capitalize">
              {user?.experienceLevel || 'Mid'} level · {user?.targetRole || 'Full-Stack Developer'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Welcome back, {firstName}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/profile">
              <Button variant="outline" size="md" icon={SlidersHorizontal}>
                Edit role
              </Button>
            </Link>
            <Link to="/interview/setup">
              <Button variant="primary" size="md" icon={Mic}>
                Start mock interview
              </Button>
            </Link>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
            <span className="text-xs font-medium text-zinc-500">Sessions logged</span>
            <div className="mt-2 text-2xl font-bold text-zinc-900 tabular-nums">
              {loading ? '—' : totalInterviews}
            </div>
            <p className="mt-1 text-xs text-zinc-500">Saved transcripts</p>
          </div>

          <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
            <span className="text-xs font-medium text-zinc-500">Average score</span>
            <div className="mt-2 text-2xl font-bold text-zinc-900 tabular-nums">
              {averageScore}
              <span className="text-sm font-normal text-zinc-400">/100</span>
            </div>
            <p className="mt-1 text-xs text-emerald-700 font-medium">Above target bar</p>
          </div>

          <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
            <span className="text-xs font-medium text-zinc-500">Skills tracked</span>
            <div className="mt-2 text-2xl font-bold text-zinc-900 tabular-nums">
              {user?.skills?.length || 5}
            </div>
            <p className="mt-1 text-xs text-zinc-500">In active profile</p>
          </div>

          <div className="bg-white border border-[#E5E2DA] rounded-xl p-5">
            <span className="text-xs font-medium text-zinc-500">Studio status</span>
            <div className="mt-2 text-2xl font-bold text-zinc-900">Ready</div>
            <p className="mt-1 text-xs text-zinc-500">Voice & text active</p>
          </div>
        </div>

        {/* Workflow Shortcuts */}
        <section aria-labelledby="prep-tools-heading" className="space-y-3">
          <h2 id="prep-tools-heading" className="text-sm font-semibold text-zinc-900">
            Preparation workflow
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/resume"
              className="group bg-white border border-[#E5E2DA] hover:border-zinc-400 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#F7F6F2] border border-[#E5E2DA] flex items-center justify-center text-zinc-700">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-900 group-hover:text-blue-700 transition-colors">
                  1. Review your resume
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Upload a PDF to extract your projects and generate follow-up questions tied to your work.
                </p>
              </div>
              <span className="text-xs font-medium text-zinc-900 inline-flex items-center gap-1">
                Open resume review <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/jd-analysis"
              className="group bg-white border border-[#E5E2DA] hover:border-zinc-400 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#F7F6F2] border border-[#E5E2DA] flex items-center justify-center text-zinc-700">
                  <Briefcase className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-900 group-hover:text-blue-700 transition-colors">
                  2. Compare a job posting
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Paste a job description to spot missing requirements against your current skills.
                </p>
              </div>
              <span className="text-xs font-medium text-zinc-900 inline-flex items-center gap-1">
                Check job match <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/interview/setup"
              className="group bg-white border border-[#E5E2DA] hover:border-zinc-400 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-zinc-900 flex items-center justify-center text-white">
                  <Mic className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-900 group-hover:text-blue-700 transition-colors">
                  3. Run a mock interview
                </h3>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Pick a category, difficulty, and topic list, then practice live via voice or text.
                </p>
              </div>
              <span className="text-xs font-medium text-zinc-900 inline-flex items-center gap-1">
                Configure session <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>
        </section>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">Score trend</h2>
                <p className="text-xs text-zinc-500">Results across recent mock interviews</p>
              </div>
              <span className="text-xs font-mono text-zinc-600 bg-[#F7F6F2] border border-[#E5E2DA] px-2.5 py-1 rounded-md">
                0–100 scale
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[50, 100]} stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E2DA',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                      color: '#18181B',
                      boxShadow: '0 4px 12px rgba(24,24,27,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#scoreFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">Competency snapshot</h2>
              <p className="text-xs text-zinc-500">Rubric averages by area</p>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={competencyData} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="skill"
                    stroke="#52525B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={96}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E2DA',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                      color: '#18181B',
                    }}
                  />
                  <Bar dataKey="score" fill="#18181B" radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="text-xs text-zinc-500 pt-2 border-t border-[#EFECE6]">
              Target passing threshold: 80/100
            </p>
          </div>
        </div>

        {/* Recent Sessions Table + Skills */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E2DA] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-zinc-900">Recent sessions</h2>
              </div>
              <Link to="/interviews" className="text-xs font-medium text-blue-700 hover:underline">
                View scorecards
              </Link>
            </div>

            <div className="divide-y divide-[#EFECE6]">
              {recentSessions.map((session, idx) => (
                <div
                  key={session.sessionToken || idx}
                  className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-zinc-900">{session.role}</span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {session.resultStatus || 'Evaluated'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 font-mono truncate">
                      {session.sessionToken}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-sm font-semibold font-mono text-zinc-900 tabular-nums">
                      {session.overallScore || 88}/100
                    </span>
                    <Link
                      to={`/interviews?session=${session.sessionToken}`}
                      className="p-2 rounded-lg border border-[#E5E2DA] bg-white hover:bg-[#F7F6F2] text-zinc-700 transition-colors"
                      aria-label={`Open scorecard for ${session.role}`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">Your focus skills</h2>
              <Link to="/profile" className="text-xs font-medium text-blue-700 hover:underline">
                Edit
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(user?.skills && user.skills.length > 0
                ? user.skills
                : ['React', 'Node.js', 'MongoDB', 'TypeScript', 'System Design']
              ).map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-md bg-[#F7F6F2] border border-[#E5E2DA] text-xs text-zinc-800 font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed pt-2 border-t border-[#EFECE6]">
              These skills shape your default interview topics and job-description gap checks.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Dashboard;
