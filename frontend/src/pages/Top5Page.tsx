import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Job, JobMatch } from '../types';
import { JobCard } from '../components/JobCard';
import { Sparkles, Send, RefreshCw, Zap } from 'lucide-react';

interface Top5PageProps {
  onSelectJob: (job: Job, match?: JobMatch) => void;
  onSaveJob: (jobId: number) => void;
  onApplyJob: (jobId: number, url: string) => void;
}

export const Top5Page: React.FC<Top5PageProps> = ({
  onSelectJob,
  onSaveJob,
  onApplyJob,
}) => {
  const [topJobs, setTopJobs] = useState<JobMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchTop5 = async () => {
    try {
      const data = await apiRequest<JobMatch[]>('/jobs/top5');
      setTopJobs(data);
    } catch (err) {
      console.error('Error loading top 5 jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTop5();
  }, []);

  const handleRecompute = async () => {
    setSyncing(true);
    try {
      await apiRequest('/jobs/fetch', { method: 'POST' });
      await fetchTop5();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900 border border-indigo-900/50 p-6 rounded-3xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-xs border border-indigo-500/30 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Daily Telegram Top 5
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white">Top 5 AI Job Recommendations</h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Ranked using local Sentence-Transformers (all-MiniLM-L6-v2) semantic similarity (50%), skill overlap (30%), role title (10%), and location (10%).
          </p>
        </div>

        <button
          onClick={handleRecompute}
          disabled={syncing}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Re-scoring...' : 'Re-run AI Matcher'}</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-44 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : topJobs.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
          <Zap className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-800 dark:text-slate-200 mb-1">
            No Top Recommendations Generated Yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
            Upload your resume or fill out your candidate preferences so the AI model can calculate your match scores.
          </p>
          <button
            onClick={handleRecompute}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
          >
            Fetch Jobs & Score
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {topJobs.map((match, index) => (
            <div key={match.id} className="relative">
              <div className="absolute -left-3 -top-3 z-10 w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-bold text-xs flex items-center justify-center shadow-md">
                #{index + 1}
              </div>
              <JobCard
                job={match.job}
                match={match}
                onSelect={() => onSelectJob(match.job, match)}
                onSave={onSaveJob}
                onApply={onApplyJob}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
