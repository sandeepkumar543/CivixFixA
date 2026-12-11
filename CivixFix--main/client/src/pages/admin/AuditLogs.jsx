import React, { useState, useEffect } from 'react';
import { Shield, FileText, Search, Clock, UserCheck, RefreshCw } from 'lucide-react';
import api from '../../services/api';

export const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/audit-logs', { params: { limit: 100 } });
      setLogs(res.data?.auditLogs || res.data?.data?.auditLogs || []);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const filtered = logs.filter((log) => {
    const s = search.toLowerCase();
    return (
      (log.userName || '').toLowerCase().includes(s) ||
      (log.action || '').toLowerCase().includes(s) ||
      (log.entityType || '').toLowerCase().includes(s) ||
      (log.details || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">System Audit Logs & Governance Trail</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Tamper-proof audit history recording administrative actions, staff assignments, resolution proof submissions, and status changes.
          </p>
        </div>

        <button
          onClick={fetchAuditLogs}
          className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm border border-gray-200 flex items-center gap-2 self-start md:self-auto transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh Logs
        </button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by user, action, entity or description..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <th className="p-4">Timestamp</th>
                <th className="p-4">User</th>
                <th className="p-4">Action</th>
                <th className="p-4">Entity</th>
                <th className="p-4">Details & Description</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">Loading audit logs...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">No audit records found.</td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 text-gray-500 font-mono text-xs">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="p-4 font-bold text-gray-900">
                      <div>{log.userName || log.userId?.name || 'System User'}</div>
                      <div className="text-[11px] text-gray-500 font-mono uppercase">{log.userRole || log.userId?.role}</div>
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-brand-50 text-brand-700 border border-brand-200 uppercase">
                        {log.action}
                      </span>
                    </td>

                    <td className="p-4 font-mono text-gray-700 text-xs">
                      {log.entityType}: {log.entityId?.substring(0, 10)}...
                    </td>

                    <td className="p-4 text-gray-700 max-w-md">
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
