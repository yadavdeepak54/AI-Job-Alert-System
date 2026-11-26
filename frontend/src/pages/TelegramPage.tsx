import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { TelegramStatus } from '../types';
import { Send, CheckCircle2, Copy, Shield, Bell, HelpCircle } from 'lucide-react';

export const TelegramPage: React.FC = () => {
  const [status, setStatus] = useState<TelegramStatus | null>(null);
  const [chatIdInput, setChatIdInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchStatus = async () => {
    try {
      const data = await apiRequest<TelegramStatus>('/telegram/status');
      setStatus(data);
      if (data.chat_id) setChatIdInput(data.chat_id);
      if (data.telegram_username) setUsernameInput(data.telegram_username);
    } catch (err) {
      console.error('Failed to load telegram status:', err);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleManualConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      const data = await apiRequest<TelegramStatus>('/telegram/connect', {
        method: 'POST',
        body: JSON.stringify({ chat_id: chatIdInput, telegram_username: usernameInput }),
      });
      setStatus(data);
    } catch (err) {
      console.error('Failed to connect telegram:', err);
    } finally {
      setConnecting(false);
    }
  };

  const copyCode = () => {
    if (status?.verification_code) {
      navigator.clipboard.writeText(`/connect ${status.verification_code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Send className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Telegram Job Alert Bot Integration
            </h1>
            <p className="text-xs text-slate-500">
              Receive your Top 5 AI-matched job recommendations every morning directly in Telegram.
            </p>
          </div>
        </div>

        {/* Connection Status Card */}
        <div className={`p-5 rounded-2xl border mb-6 flex items-center justify-between ${
          status?.is_connected 
            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800' 
            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${status?.is_connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></div>
            <div>
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {status?.is_connected ? 'Telegram Bot Connected & Verified' : 'Telegram Bot Not Connected'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {status?.is_connected ? `Linked to Chat ID: ${status.chat_id}` : 'Follow either option below to link your account.'}
              </p>
            </div>
          </div>
          {status?.is_connected && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Active</span>
            </span>
          )}
        </div>

        {/* Option 1: Verification Code */}
        <div className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 mb-6">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
            <Shield className="w-4 h-4 text-indigo-500" />
            <span>Option 1: Quick Command Sync</span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Open the bot in Telegram and send this verification command:
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-indigo-600 dark:text-indigo-400 select-all">
              /connect {status?.verification_code || '123456'}
            </code>
            <button
              onClick={copyCode}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-500 transition flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Option 2: Direct Chat ID Entry */}
        <form onSubmit={handleManualConnect} className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <HelpCircle className="w-4 h-4 text-indigo-500" />
            <span>Option 2: Direct Chat ID Entry</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Your Telegram Chat ID
              </label>
              <input
                type="text"
                value={chatIdInput}
                onChange={(e) => setChatIdInput(e.target.value)}
                placeholder="e.g. 123456789"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Telegram Username (Optional)
              </label>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="@myusername"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={connecting}
              className="px-5 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-xl hover:opacity-90 transition disabled:opacity-50"
            >
              {connecting ? 'Saving...' : 'Link Chat ID'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
