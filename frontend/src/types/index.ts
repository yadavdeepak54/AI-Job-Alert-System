export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface Skill {
  id: number;
  name: string;
}

export interface CandidateProfile {
  id: number;
  user_id: number;
  title: string | null;
  bio: string | null;
  experience_years: number;
  preferred_roles: string | null;
  preferred_locations: string | null;
  employment_type: string;
  min_salary: number | null;
  raw_skills: string | null;
  resume_file_path: string | null;
  skills: Skill[];
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: number;
  source: string;
  source_id?: string;
  title: string;
  company: string;
  location: string;
  description: string;
  salary_range: string | null;
  experience_level: string | null;
  employment_type: string;
  url: string;
  is_active: boolean;
  published_at: string;
  created_at: string;
  skills: Skill[];
}

export interface JobMatch {
  id: number;
  job: Job;
  score: number;
  semantic_score: number;
  skill_score: number;
  role_score: number;
  location_score: number;
  explanation: string;
  notified: boolean;
  created_at: string;
}

export interface Application {
  id: number;
  user_id: number;
  job_id: number;
  status: 'saved' | 'applied' | 'shortlisted' | 'rejected' | 'dismissed';
  notes: string | null;
  applied_date: string | null;
  created_at: string;
  updated_at: string;
  job: Job;
}

export interface TelegramStatus {
  is_connected: boolean;
  chat_id: string | null;
  telegram_username: string | null;
  verification_code: string | null;
  daily_alerts_enabled: boolean;
  bot_username: string | null;
}

export interface NotificationItem {
  id: number;
  channel: string;
  title: string;
  message: string;
  is_read: boolean;
  sent_status: string;
  created_at: string;
}

export interface DashboardAnalytics {
  total_jobs: number;
  matching_jobs_count: number;
  applications_count: number;
  applied_count: number;
  saved_count: number;
  interview_count: number;
  average_match_score: number;
  top_recommended_jobs: JobMatch[];
  recent_jobs: Job[];
  skill_demand_chart: Record<string, number>;
  match_distribution_chart: Record<string, number>;
}
