import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import ReportDashboard from '../components/ReportDashboard';

export const ScorecardPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionToken = searchParams.get('session') || 'demo-session-room-101';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <ReportDashboard
          sessionToken={sessionToken}
          onBackToStudio={() => navigate('/interview/studio')}
        />
      </main>
    </div>
  );
};

export default ScorecardPage;
