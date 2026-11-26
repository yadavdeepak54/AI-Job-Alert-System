import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { JobMatch, Job } from '../types';
import { JobCard } from '../components/JobCard';
import { Sparkles, RefreshCw } from 'lucide-react';

interface RecommendedJobsPageProps {
  onSelectJob: (job: Job, match?: JobMatch) => void;
  onSaveJob: (jobId: number) => void;
  onApplyJob: (jobId: number, url: string) => void;
}

export const RecommendedJobsPage: React.FC<RecommendedJobsPageProps> = ({
  onSelectJob,
  onSaveJob,
  onApplyJob,
}) => {
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<JobMatch[]>('/jobs/recommended?limit=30');
      setMatches(data);
    } catch (err) {
      console.error('Failed to load recommended matches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-indigo-200/50">
              <Sparkles className="w-3.5 h-3.5" />
              Hybrid AI Ranking
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">All Matching Job Opportunities</h1>
          <p className="text-xs text-slate-500 mt-1">
            All database job postings ranked from 0–100% against your candidate profile.
          </p>
        </div>

        <button
          onClick={fetchMatches}
          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl flex items-center gap-2 hover:bg-slate-200 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Scores</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <p className="text-xs text-slate-500">No matching records found. Upload a resume or configure profile skills.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {matches.map((match) => (
            <JobCard
              key={match.id}
              job={match.job}
              match={match}
              onSelect={() => onSelectJob(match.job, match)}
              onSave={onSaveJob}
              onApply={onApplyJob}
            />
          ))}
        </div>
      )}
    </div>
  );
};
