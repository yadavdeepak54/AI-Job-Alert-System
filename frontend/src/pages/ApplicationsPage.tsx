import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Application } from '../types';
import { Briefcase, Building, ExternalLink, Trash2, CheckCircle2 } from 'lucide-react';

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchApplications = async () => {
    try {
      const data = await apiRequest<Application[]>('/applications');
      setApplications(data);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleStatusChange = async (appId: number, newStatus: string) => {
    try {
      await apiRequest<Application>(`/applications/${appId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      fetchApplications();
    } catch (err) {
      console.error('Update status failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
          Application Tracking Board
        </h1>
        <p className="text-xs text-slate-500">
          Track saved jobs, submitted applications, interviews, and dismissed offers.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-200">
            No tracked applications yet
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Click 'Save' or 'Apply' on recommended jobs to manage them here.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {applications.map((app) => (
              <div key={app.id} className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    {app.job.title}
                    <a
                      href={app.job.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-indigo-600"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      {app.job.company}
                    </span>
                    <span>•</span>
                    <span>{app.job.location}</span>
                    {app.applied_date && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-600">Applied {new Date(app.applied_date).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="saved">Saved</option>
                    <option value="applied">Applied</option>
                    <option value="shortlisted">Shortlisted / Interview</option>
                    <option value="rejected">Rejected</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
