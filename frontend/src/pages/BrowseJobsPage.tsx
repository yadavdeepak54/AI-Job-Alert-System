import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Job, JobMatch } from '../types';
import { JobCard } from '../components/JobCard';
import { Search, MapPin, Filter, Briefcase } from 'lucide-react';

interface BrowseJobsPageProps {
  onSelectJob: (job: Job, match?: JobMatch) => void;
  onSaveJob: (jobId: number) => void;
  onApplyJob: (jobId: number, url: string) => void;
}

export const BrowseJobsPage: React.FC<BrowseJobsPageProps> = ({
  onSelectJob,
  onSaveJob,
  onApplyJob,
}) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (searchTerm) queryParams.append('search', searchTerm);
      if (locationFilter) queryParams.append('location', locationFilter);

      const data = await apiRequest<Job[]>(`/jobs?${queryParams.toString()}`);
      setJobs(data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, locationFilter]);

  return (
    <div className="space-y-6">
      {/* Header and Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
          Browse Live Job Postings
        </h1>
        <p className="text-xs text-slate-500 mb-6">
          Real-time feed fetched from legitimate public developer job boards and RSS feeds.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, skills (e.g. Python, FastAPI, React)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by location (e.g. Remote)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-200">No jobs found</h3>
          <p className="text-xs text-slate-500 mt-1">Try broadening your search keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSelect={() => onSelectJob(job)}
              onSave={onSaveJob}
              onApply={onApplyJob}
            />
          ))}
        </div>
      )}
    </div>
  );
};
