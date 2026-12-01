import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import AppShell from '../components/common/AppShell';
import ReportDashboard from '../components/ReportDashboard';

export const ScorecardPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionToken = searchParams.get('session') || 'demo-session-room-101';

  return (
    <AppShell title="Scorecard" maxWidth="max-w-6xl">
      <ReportDashboard
        sessionToken={sessionToken}
        onBackToStudio={() => navigate('/interview/studio')}
      />
    </AppShell>
  );
};

export default ScorecardPage;
