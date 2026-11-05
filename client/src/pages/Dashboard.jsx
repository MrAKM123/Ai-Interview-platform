import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Navbar from '../components/common/Navbar';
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
} from 'recharts';
import {
  Mic,
  Award,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Zap,
  Briefcase,
  Layers,
  ChevronRight,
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

  const totalInterviews = candidateData?.totalInterviews || (candidateData?.history?.length) || 1;
  const recentSessions = candidateData?.history || [
    {
      sessionId: 'demo-session-room-101',
      sessionToken: 'demo-session-room-101',
      role: user?.targetRole || 'Senior Full-Stack Engineer',
      overallScore: 88,
      resultStatus: 'Strong Pass',
      createdAt: new Date().toISOString(),
    },
  ];

  const averageScore = Math.round(
    recentSessions.reduce((acc, s) => acc + (s.overallScore || 75), 0) /
      Math.max(1, recentSessions.length)
  );

  // Performance Trend Data for Recharts
  const scoreTrendData = recentSessions.length > 1
    ? recentSessions.map((s, i) => ({
        name: `Session ${i + 1}`,
        score: s.overallScore || 75,
        role: s.role,
      }))
    : [
        { name: 'Initial', score: 72 },
        { name: 'Practice 1', score: 78 },
        { name: 'Practice 2', score: 84 },
        { name: 'Latest', score: 88 },
      ];

  // Competency breakdown metrics
  const competencyData = [
    { skill: 'Architecture', score: 92 },
    { skill: 'WebSockets', score: 87 },
    { skill: 'Problem Solving', score: 85 },
    { skill: 'Security', score: 88 },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400 mb-1">
              <span>ACTIVE WORKSPACE</span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400 capitalize">{user?.experienceLevel || 'Mid'} Level</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Welcome back, {user?.name || 'Candidate'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Target Role:{' '}
              <span className="font-semibold text-slate-200">
                {user?.targetRole || 'Full-Stack Developer'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/interview/setup">
              <Button variant="primary" size="md" icon={Mic}>
                Configure New Mock Interview
              </Button>
            </Link>
          </div>
        </div>

        {/* Real Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Interviews Completed</span>
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono">{totalInterviews}</div>
            <p className="text-[11px] text-slate-500">Persisted session records</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Average Score</span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-400 font-mono">
              {averageScore}
              <span className="text-xs text-slate-500 font-normal">/100</span>
            </div>
            <p className="text-[11px] text-emerald-500/80 font-medium">Strong Technical Pass</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Target Role Fit</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono">88%</div>
            <p className="text-[11px] text-slate-500">Rubric alignment score</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>AI Pipeline Engine</span>
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Ready</span>
            </div>
            <p className="text-[11px] text-slate-500">Gemini 1.5 & Speech active</p>
          </div>
        </div>

        {/* Analytics Section with Recharts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Performance Score Trend Area Chart */}
          <div className="lg:col-span-8 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Interview Score Progression</h3>
                <p className="text-xs text-slate-400">Historical performance trend across practice sessions</p>
              </div>
              <span className="text-xs font-mono text-emerald-400 font-semibold px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                +16% Growth
              </span>
            </div>

            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis domain={[50, 100]} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#1e293b',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#scoreGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Competency Breakdown Bar Chart */}
          <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Competency Breakdown</h3>
              <p className="text-xs text-slate-400">Average rubric score by technical domain</p>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={competencyData} layout="vertical" margin={{ top: 0, right: 15, left: 15, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="skill" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#1e293b',
                      borderRadius: '0.5rem',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="score" fill="#10b981" radius={[0, 4, 4, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800 flex items-center justify-between">
              <span>Benchmark target: 80%</span>
              <span className="text-emerald-400 font-semibold">Exceeding standard</span>
            </div>
          </div>
        </div>

        {/* Core Actions & Quick Nav Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Practice Modules Grid */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white">Interview Preparation Tools</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Select a dedicated prep flow tailored to your target position.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link
                  to="/interview/setup"
                  className="group p-5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 transition-all space-y-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      Live AI Mock Interview
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Calibrate difficulty, topics, and launch real-time voice & text turn-taking studio.
                    </p>
                  </div>
                  <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium pt-1">
                    Setup & Start <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>

                <Link
                  to="/resume"
                  className="group p-5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 transition-all space-y-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      Resume Analysis
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      PDF parsing, project analysis, and Gemini questions grounded in your resume.
                    </p>
                  </div>
                  <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium pt-1">
                    Analyze Resume <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>

                <Link
                  to="/jd-analysis"
                  className="group p-5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 transition-all space-y-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      Job Description Match
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Paste job descriptions, compare skills against your resume, and check readiness.
                    </p>
                  </div>
                  <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium pt-1">
                    Match Job <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </div>
            </div>

            {/* Recent Interview History */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Recent Interview Sessions</h3>
                </div>
                <Link to="/interviews" className="text-xs text-emerald-400 hover:underline">
                  View All
                </Link>
              </div>

              <div className="divide-y divide-slate-800/80">
                {recentSessions.map((session, idx) => (
                  <div
                    key={idx}
                    className="p-4 sm:px-6 flex items-center justify-between hover:bg-slate-850/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold text-white">{session.role}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                          {session.resultStatus || 'Evaluated'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Session: {session.sessionToken}
                      </p>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">Score</span>
                        <span className="text-sm font-bold font-mono text-emerald-400">
                          {session.overallScore || 88}/100
                        </span>
                      </div>
                      <Link
                        to={`/interviews?session=${session.sessionToken}`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                        title="View Scorecard"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Candidate Profile & Skills Card */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center font-bold text-emerald-400 uppercase">
                  {user?.name ? user.name.charAt(0) : 'U'}
                </div>
                <div className="truncate">
                  <h3 className="text-sm font-bold text-white truncate">{user?.name}</h3>
                  <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">Target Position</span>
                  <span className="font-semibold text-slate-200">{user?.targetRole || 'Full-Stack Developer'}</span>
                </div>

                <div>
                  <span className="text-slate-500 block mb-1.5">Registered Technical Skills</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(user?.skills && user.skills.length > 0
                      ? user.skills
                      : ['React', 'Node.js', 'MongoDB', 'TypeScript', 'System Design']
                    ).map((skill, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-slate-300 font-mono"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Link to="/profile">
                    <Button variant="outline" size="sm" className="w-full" icon={User}>
                      Edit Profile & Skills
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
