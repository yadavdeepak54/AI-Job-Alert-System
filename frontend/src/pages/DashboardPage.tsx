import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { DashboardAnalytics, Job, JobMatch } from '../types';
import { JobCard } from '../components/JobCard';
import { 
  Briefcase, 
  Sparkles, 
  CheckCircle, 
  TrendingUp, 
  RefreshCw, 
  ArrowUpRight,
  Send,
  Sliders
} from 'lucide-react';

interface DashboardPageProps {
  onSelectJob: (job: Job, match?: JobMatch) => void;
  onNavigate: (page: string) => void;
  onSaveJob: (jobId: number) => void;
  onApplyJob: (jobId: number, url: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onSelectJob,
  onNavigate,
  onSaveJob,
  onApplyJob,
}) => {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const data = await apiRequest<DashboardAnalytics>('/analytics/dashboard');
      setAnalytics(data);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleFetchNewJobs = async () => {
    setRefreshing(true);
    try {
      await apiRequest('/jobs/fetch', { method: 'POST' });
      await fetchAnalytics();
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-slate-200 dark:bg-slate-800 rounded-3xl"></div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-800 text-white p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Recommendation Engine Live</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-2">
            Automated Job Alerts & High Precision Matching
          </h1>
          <p className="text-sm text-indigo-100 mb-6 leading-relaxed">
            Your personal agent collects live tech jobs, parses your resume embeddings with Sentence-Transformers, and ranks the top 5 daily matches to Telegram.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleFetchNewJobs}
              disabled={refreshing}
              className="px-4 py-2 bg-white text-indigo-700 font-bold text-xs rounded-xl hover:bg-indigo-50 shadow transition flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing Feeds...' : 'Fetch New Jobs Now'}</span>
            </button>
            <button
              onClick={() => onNavigate('telegram')}
              className="px-4 py-2 bg-indigo-500/30 hover:bg-indigo-500/40 text-white font-semibold text-xs rounded-xl backdrop-blur-md transition flex items-center gap-2 border border-white/20"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Connect Telegram</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Jobs In DB</span>
            <Briefcase className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics?.total_jobs || 0}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">Public APIs & Feeds</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Matching Jobs</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics?.matching_jobs_count || 0}
          </div>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">AI Scored</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Avg Match Score</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics?.average_match_score || 0}%
          </div>
          <span className="text-[11px] text-slate-500">Semantic + Skills</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Applications</span>
            <CheckCircle className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {analytics?.applied_count || 0}
          </div>
          <span className="text-[11px] text-slate-500">{analytics?.saved_count || 0} saved</span>
        </div>
      </div>

      {/* Analytics Visualization Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Match Distribution */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4 flex items-center justify-between">
            <span>Match Score Distribution</span>
            <Sliders className="w-4 h-4 text-slate-400" />
          </h3>
          <div className="space-y-3">
            {analytics?.match_distribution_chart &&
              Object.entries(analytics.match_distribution_chart).map(([range, count]) => {
                const total = Math.max(analytics.matching_jobs_count, 1);
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={range} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 font-medium">
                      <span>{range}</span>
                      <span>{count} jobs ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Top Demanded In-Market Skills */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">
            Top Skill Demand Across Collected Listings
          </h3>
          <div className="flex flex-wrap gap-2">
            {analytics?.skill_demand_chart &&
              Object.entries(analytics.skill_demand_chart).map(([skill, count]) => (
                <div
                  key={skill}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-2"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{skill}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                    {count}
                  </span>
                </div>
              ))}
          </div>
          <p className="text-xs text-slate-400 mt-4 leading-relaxed">
            AI automatically extracts these skills from job postings and scores them against your uploaded resume.
          </p>
        </div>
      </div>

      {/* Top 5 Recommendations Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Today's Top 5 Recommendations</span>
            </h2>
            <p className="text-xs text-slate-500">
              Synced with your daily Telegram alert dispatch.
            </p>
          </div>
          <button
            onClick={() => onNavigate('top5')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {analytics?.top_recommended_jobs && analytics.top_recommended_jobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {analytics.top_recommended_jobs.slice(0, 3).map((match) => (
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
        ) : (
          <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
            <p className="text-sm text-slate-500 mb-3">No matching jobs computed yet.</p>
            <button
              onClick={() => onNavigate('resume')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              Upload Resume or Edit Profile to Match
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
