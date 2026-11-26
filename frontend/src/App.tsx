import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { JobDetailModal } from './components/JobDetailModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { Top5Page } from './pages/Top5Page';
import { RecommendedJobsPage } from './pages/RecommendedJobsPage';
import { BrowseJobsPage } from './pages/BrowseJobsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResumePage } from './pages/ResumePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { TelegramPage } from './pages/TelegramPage';
import { PreferencesPage } from './pages/PreferencesPage';
import { apiRequest, getAuthToken, removeAuthToken } from './services/api';
import { User, Job, JobMatch } from './types';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(true);
  const [selectedJob, setSelectedJob] = useState<{ job: Job; match?: JobMatch } | null>(null);

  // Initialize theme
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Check existing auth session
  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const userData = await apiRequest<User>('/auth/me');
        setUser(userData);
      } catch (err) {
        removeAuthToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const handleLogout = () => {
    removeAuthToken();
    setUser(null);
  };

  const handleSaveJob = async (jobId: number) => {
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify({ job_id: jobId, status: 'saved' }),
      });
    } catch (err) {
      console.error('Failed to save job:', err);
    }
  };

  const handleApplyJob = async (jobId: number, url: string) => {
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify({ job_id: jobId, status: 'applied' }),
      });
    } catch (err) {
      console.error('Failed to record application:', err);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-semibold tracking-wide text-slate-300">
            Initializing AI Job Alert Agent...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLoginSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={(p) => setCurrentPage(p)}
        onLogout={handleLogout}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        userEmail={user.email}
      />

      {/* Main Content Area */}
      <main className="flex-1 ml-64 p-6 md:p-10 max-w-7xl">
        {currentPage === 'dashboard' && (
          <DashboardPage
            onSelectJob={(job, match) => setSelectedJob({ job, match })}
            onNavigate={(p) => setCurrentPage(p)}
            onSaveJob={handleSaveJob}
            onApplyJob={handleApplyJob}
          />
        )}
        {currentPage === 'top5' && (
          <Top5Page
            onSelectJob={(job, match) => setSelectedJob({ job, match })}
            onSaveJob={handleSaveJob}
            onApplyJob={handleApplyJob}
          />
        )}
        {currentPage === 'recommended' && (
          <RecommendedJobsPage
            onSelectJob={(job, match) => setSelectedJob({ job, match })}
            onSaveJob={handleSaveJob}
            onApplyJob={handleApplyJob}
          />
        )}
        {currentPage === 'browse' && (
          <BrowseJobsPage
            onSelectJob={(job, match) => setSelectedJob({ job, match })}
            onSaveJob={handleSaveJob}
            onApplyJob={handleApplyJob}
          />
        )}
        {currentPage === 'profile' && <ProfilePage />}
        {currentPage === 'resume' && <ResumePage />}
        {currentPage === 'applications' && <ApplicationsPage />}
        {currentPage === 'telegram' && <TelegramPage />}
        {currentPage === 'notifications' && <PreferencesPage />}
      </main>

      {/* Job Detail Modal */}
      {selectedJob && (
        <JobDetailModal
          job={selectedJob.job}
          match={selectedJob.match}
          onClose={() => setSelectedJob(null)}
          onApply={handleApplyJob}
          isApplied={false}
        />
      )}
    </div>
  );
};

export default App;
