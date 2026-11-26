import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { NotificationItem } from '../types';
import { Bell, Clock, Mail, Send, Check } from 'lucide-react';

export const PreferencesPage: React.FC = () => {
  const [dailyAlerts, setDailyAlerts] = useState(true);
  const [alertTime, setAlertTime] = useState('09:00');
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [saved, setSaved] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await apiRequest<NotificationItem[]>('/notifications');
      setNotifications(data);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          daily_alerts_enabled: dailyAlerts,
          preferred_alert_time: alertTime,
          email_enabled: emailEnabled,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error('Error updating preferences:', err);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Notification & Scheduler Preferences
            </h1>
            <p className="text-xs text-slate-500">
              Configure automated job alerts dispatch schedule and channels.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-2xl">
            <div className="flex items-center gap-3">
              <Send className="w-4 h-4 text-sky-500" />
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Telegram Daily Top 5 Alert</h4>
                <p className="text-[11px] text-slate-500">Automated morning push of your highest-ranked jobs</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={dailyAlerts}
              onChange={(e) => setDailyAlerts(e.target.checked)}
              className="w-4 h-4 accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-2xl">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-amber-500" />
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Dispatch Time (24h)</h4>
                <p className="text-[11px] text-slate-500">APScheduler triggers match pipeline at this time</p>
              </div>
            </div>
            <input
              type="time"
              value={alertTime}
              onChange={(e) => setAlertTime(e.target.value)}
              className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-2xl">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-purple-500" />
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Optional Email Notifications</h4>
                <p className="text-[11px] text-slate-500">Send recommendations copy to registered email via SMTP</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="w-4 h-4 accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-indigo-600/30"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Preferences</span>
              )}
            </button>
          </div>
        </form>

        {/* Recent Notifications Log */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3">
            Notification Dispatch History
          </h3>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400">No dispatched notifications yet.</p>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div key={n.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-700/50 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{n.title}</span>
                    <p className="text-slate-500 text-[11px]">{n.message}</p>
                  </div>
                  <span className="text-[10px] text-slate-400">{new Date(n.created_at).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
