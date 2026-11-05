import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import AudioStreamStudio from '../components/AudioStreamStudio';

export const InterviewStudioPage = () => {
  const navigate = useNavigate();

  const handleOpenReport = ({ sessionToken }) => {
    navigate(`/interviews?session=${sessionToken}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AudioStreamStudio onOpenReport={handleOpenReport} />
      </main>
    </div>
  );
};

export default InterviewStudioPage;
