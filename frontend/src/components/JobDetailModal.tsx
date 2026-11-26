import React from 'react';
import { X, ExternalLink, Sparkles, Building, MapPin, DollarSign, Calendar, CheckCircle2 } from 'lucide-react';
import { Job, JobMatch } from '../types';

interface JobDetailModalProps {
  job: Job | null;
  match?: JobMatch | null;
  onClose: () => void;
  onApply: (jobId: number, url: string) => void;
  isApplied: boolean;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({
  job,
  match,
  onClose,
  onApply,
  isApplied,
}) => {
  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md">
                {job.source || 'Verified Source'}
              </span>
              {match && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
                  {Math.round(match.score)}% Match
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
              {job.title}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                <Building className="w-4 h-4 text-slate-400" />
                {job.company}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-slate-400" />
                {job.location}
              </span>
              {job.salary_range && (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <DollarSign className="w-4 h-4" />
                  {job.salary_range}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Match Score breakdown if available */}
          {match && (
            <div className="bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-100 dark:border-indigo-900/50 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-900 dark:text-indigo-300 mb-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>AI Recommendation Analysis</span>
              </div>
              <p className="text-xs text-indigo-800 dark:text-indigo-200 mb-3">
                {match.explanation || "Strong match calculated by all-MiniLM-L6-v2 semantic embeddings and candidate skills."}
              </p>

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl">
                  <div className="text-indigo-600 font-bold">{Math.round(match.semantic_score)}%</div>
                  <div className="text-[10px] text-slate-500">Semantic</div>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl">
                  <div className="text-indigo-600 font-bold">{Math.round(match.skill_score)}%</div>
                  <div className="text-[10px] text-slate-500">Skills</div>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl">
                  <div className="text-indigo-600 font-bold">{Math.round(match.role_score)}%</div>
                  <div className="text-[10px] text-slate-500">Role</div>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/80 p-2 rounded-xl">
                  <div className="text-indigo-600 font-bold">{Math.round(match.location_score)}%</div>
                  <div className="text-[10px] text-slate-500">Location</div>
                </div>
              </div>
            </div>
          )}

          {/* Required Skills */}
          {job.skills && job.skills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Target Technologies & Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((s) => (
                  <span
                    key={s.id || s.name}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Job Description */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Job Description
            </h3>
            <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              {job.description}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Type: {job.employment_type || 'Full-time'}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
            >
              Close
            </button>
            <button
              onClick={() => {
                onApply(job.id, job.url);
                window.open(job.url, '_blank');
              }}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition"
            >
              {isApplied ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Applied (Re-open Link)</span>
                </>
              ) : (
                <>
                  <span>Apply on Company Site</span>
                  <ExternalLink className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
