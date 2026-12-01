import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell from '../components/common/AppShell';
import AudioStreamStudio from '../components/AudioStreamStudio';

export const InterviewStudioPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionToken = searchParams.get('session') || '';

  const handleOpenReport = ({ sessionToken: finishedToken }) => {
    navigate(`/interviews?session=${finishedToken}`);
  };

  return (
    <AppShell title="Live Room" maxWidth="max-w-6xl">
      <AudioStreamStudio
        initialSessionToken={sessionToken}
        onOpenReport={handleOpenReport}
      />
    </AppShell>
  );
};

export default InterviewStudioPage;
