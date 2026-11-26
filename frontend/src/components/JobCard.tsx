import React from 'react';
import { ExternalLink, Bookmark, CheckCircle, Sparkles, Building, MapPin, DollarSign, Clock } from 'lucide-react';
import { Job, JobMatch } from '../types';

interface JobCardProps {
  job: Job;
  match?: JobMatch;
  isSaved?: boolean;
  isApplied?: boolean;
  onSave?: (jobId: number) => void;
  onApply?: (jobId: number, url: string) => void;
  onSelect?: (job: Job, match?: JobMatch) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  match,
  isSaved = false,
  isApplied = false,
  onSave,
  onApply,
  onSelect,
}) => {
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
    if (score >= 70) return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800';
    if (score >= 50) return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
    return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 hover:shadow-lg hover:border-indigo-200 dark:hover:border-indigo-900/60 transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* Header with Title and Match Score */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div>
            <h3 
              onClick={() => onSelect && onSelect(job, match)}
              className="font-semibold text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition cursor-pointer"
            >
              {job.title}
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                {job.company}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {job.location}
              </span>
              {job.salary_range && (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <DollarSign className="w-3.5 h-3.5" />
                  {job.salary_range}
                </span>
              )}
            </div>
          </div>

          {match && (
            <div className={`px-2.5 py-1 rounded-full border text-xs font-bold flex items-center gap-1 shrink-0 ${getScoreColor(match.score)}`}>
              <Sparkles className="w-3 h-3" />
              <span>{Math.round(match.score)}% Match</span>
            </div>
          )}
        </div>

        {/* AI Explanation Banner */}
        {match?.explanation && (
          <div className="mb-3 px-3 py-2 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 rounded-xl text-xs text-indigo-800 dark:text-indigo-300">
            <span className="font-semibold">AI Match Reason: </span>
            {match.explanation}
          </div>
        )}

        {/* Description snippet */}
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3.5 leading-relaxed">
          {job.description}
        </p>

        {/* Skills badges */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {job.skills && job.skills.slice(0, 5).map((skill) => (
            <span 
              key={skill.id || skill.name}
              className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50"
            >
              {skill.name}
            </span>
          ))}
          {job.skills && job.skills.length > 5 && (
            <span className="text-[11px] text-slate-400 self-center">
              +{job.skills.length - 5} more
            </span>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {job.employment_type || 'Full-time'}
        </span>

        <div className="flex items-center gap-2">
          {onSave && (
            <button
              onClick={() => onSave(job.id)}
              className={`p-2 rounded-xl border text-xs font-medium transition ${
                isSaved 
                  ? 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800' 
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
              title={isSaved ? "Saved" : "Save Job"}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}

          <button
            onClick={() => {
              if (onApply) onApply(job.id, job.url);
              window.open(job.url, '_blank');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              isApplied
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20'
            }`}
          >
            {isApplied ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Applied</span>
              </>
            ) : (
              <>
                <span>Apply</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
