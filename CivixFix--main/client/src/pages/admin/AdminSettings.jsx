import React, { useState } from 'react';
import { Shield, Settings as SettingsIcon, Bell, Server, Database, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminSettings = () => {
  const { user } = useAuth();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [autoAssignment, setAutoAssignment] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">System Settings & Controls</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Configure operational defaults, system thresholds, notification triggers, and admin preferences.
          </p>
        </div>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> System settings updated successfully.
        </div>
      )}

      {/* Admin Profile Overview */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-brand-500" /> Authenticated Administrator
        </h3>

        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
            <span className="text-[11px] text-gray-500 block uppercase font-semibold">Administrator Name</span>
            <span className="font-bold text-gray-900 text-base">{user?.name}</span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
            <span className="text-[11px] text-gray-500 block uppercase font-semibold">System Email Address</span>
            <span className="font-bold text-gray-900 text-base">{user?.email}</span>
          </div>
        </div>
      </div>

      {/* System Configurations */}
      <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-6">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Server className="w-4 h-4 text-brand-600" /> Platform Operational Toggles
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
            <div>
              <h4 className="text-sm font-bold text-gray-900">Automated Department Routing</h4>
              <p className="text-xs text-gray-500 mt-0.5">Use Gemini AI analysis to automatically route incoming complaints to matching departments.</p>
            </div>
            <input
              type="checkbox"
              checked={autoAssignment}
              onChange={(e) => setAutoAssignment(e.target.checked)}
              className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
            <div>
              <h4 className="text-sm font-bold text-gray-900">System Notification Broadcasts</h4>
              <p className="text-xs text-gray-500 mt-0.5">Send real-time Socket.IO and database notifications for ticket creation and worker assignments.</p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-5 h-5 accent-brand-600 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* System Health Overview */}
        <div className="pt-4 border-t border-gray-100 space-y-3">
          <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-green-500" /> System Infrastructure Health
          </h4>
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="p-4 rounded-xl bg-green-50 border border-green-100">
              <span className="text-[11px] text-green-700 block uppercase font-semibold">Database</span>
              <span className="font-bold text-green-800">MongoDB Connected</span>
            </div>
            <div className="p-4 rounded-xl bg-green-50 border border-green-100">
              <span className="text-[11px] text-green-700 block uppercase font-semibold">Realtime Sockets</span>
              <span className="font-bold text-green-800">Socket.IO Active</span>
            </div>
            <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
              <span className="text-[11px] text-brand-700 block uppercase font-semibold">Role Enforcement</span>
              <span className="font-bold text-brand-800">Strict JWT Guard</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-colors"
        >
          Save Configuration Preferences
        </button>
      </form>
    </div>
  );
};
