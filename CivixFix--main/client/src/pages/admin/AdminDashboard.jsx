import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Users,
  Building2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart3,
  Wrench,
  ArrowRight,
  Download,
  UserCheck,
  XCircle,
  Briefcase,
  Layers,
  Filter
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import api, { analyticsService } from '../../services/api';
import { StatusBadge, PriorityBadge } from '../../components/common/Badge';
import { ASSETS } from '../../config/assets';

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];

export const AdminDashboard = () => {
  const [adminStats, setAdminStats] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch real-time MongoDB stats from dedicated Admin API
      const statsRes = await api.get('/admin/dashboard');
      setAdminStats(statsRes.data?.data || statsRes.data || {});
    } catch (err) {
      console.warn('Dedicated admin dashboard endpoint unavailable, using analytics fallback');
    }

    try {
      // 2. Fetch chart distribution data from analytics service
      const analyticsRes = await analyticsService.getDashboard({ range: '30days' });
      setAnalyticsData(analyticsRes.data || analyticsRes);
    } catch (err) {
      console.error('Failed to load analytics distributions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const response = await analyticsService.exportCSV({ range: '30days' });
      const blob = new Blob([response], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `civicfix_complaints_report_${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export CSV: ' + (err.message || 'Error exporting'));
    } finally {
      setIsExporting(false);
    }
  };

  // Extract counts prioritizing real admin endpoint metrics
  const summary = analyticsData?.summary || {};
  const byCategory = analyticsData?.distributions?.byCategory || [];

  const totalComplaints = adminStats?.totalComplaints ?? summary.totalComplaints ?? 0;
  const pendingComplaints = adminStats?.pendingComplaints ?? summary.pending ?? 0;
  const assignedComplaints = adminStats?.assignedComplaints ?? 0;
  const inProgressComplaints = adminStats?.inProgressComplaints ?? summary.inProgressComplaints ?? 0;
  const resolvedComplaints = adminStats?.resolvedComplaints ?? summary.resolvedComplaints ?? 0;
  const rejectedComplaints = adminStats?.rejectedComplaints ?? 0;
  const totalCitizens = adminStats?.totalCitizens ?? 0;
  const totalWorkers = adminStats?.totalWorkers ?? 0;
  const activeWorkers = adminStats?.activeWorkers ?? 0;

  const recentComplaints = adminStats?.recentComplaints || analyticsData?.recentComplaints || [];
  const overdueComplaints = adminStats?.overdueComplaints ?? 0;
  const escalatedComplaints = adminStats?.escalatedComplaints ?? 0;

  return (
    <div className="space-y-6 pb-16 pt-4">
      {/* Admin Operations Banner */}
      <div className="relative p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden bg-white min-h-[160px]">
        <div className="absolute inset-0 bg-cover bg-center opacity-10 mix-blend-multiply" style={{ backgroundImage: `url(${ASSETS.images.adminBanner})` }}></div>
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-brand-50 rounded-xl border border-brand-100 shadow-sm">
              <Shield className="w-8 h-8 text-brand-600" />
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Municipal Command Center</h1>
          </div>
          <p className="text-sm sm:text-base text-gray-600 mt-3 max-w-xl leading-relaxed">
            Real-time municipal complaints monitoring, staff allocation, department performance & platform administration.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="px-4 py-2.5 rounded-md bg-green-600 hover:bg-green-700 text-white font-semibold text-sm shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Exporting...' : 'Export Report'}
          </button>

          <Link
            to="/admin/complaints"
            className="px-4 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            Manage All Tickets
          </Link>
          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 rounded-md bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm shadow-sm transition-colors"
          >
            Full Analytics
          </Link>
        </div>
      </div>

      {/* 9 MongoDB Real Statistics Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-9 gap-4">
        {/* 1. Total Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <FileText className="w-4 h-4 text-brand-600" />
            <span className="text-xs font-semibold uppercase tracking-wider">Total</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{totalComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">All Time</span>
        </div>

        {/* 2. Pending Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Pending</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{pendingComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Unassigned</span>
        </div>

        {/* 3. Assigned Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <UserCheck className="w-4 h-4 text-teal-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Assigned</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{assignedComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Allocated</span>
        </div>

        {/* 4. In Progress Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <Wrench className="w-4 h-4 text-indigo-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">In Work</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{inProgressComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Active</span>
        </div>

        {/* 5. Resolved Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Resolved</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{resolvedComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Completed</span>
        </div>

        {/* 6. Rejected Complaints */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Rejected</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{rejectedComplaints}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Invalid</span>
        </div>

        {/* 7. Total Citizens */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <Users className="w-4 h-4 text-cyan-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Citizens</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{totalCitizens}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Registered</span>
        </div>

        {/* 8. Total Workers */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <Briefcase className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Workers</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{totalWorkers}</h3>
          <span className="text-[10px] text-gray-500 mt-1">Staff</span>
        </div>

        {/* 9. Active Workers */}
        <div className="p-4 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 text-gray-500 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{activeWorkers}</h3>
          <span className="text-[10px] text-gray-500 mt-1">On Duty</span>
        </div>
      </div>

      {/* SLA Compliance & Escalation Alert Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* SLA Overdue Widget */}
        <div className={`p-6 rounded-xl border flex items-center justify-between gap-4 shadow-sm ${
          overdueComplaints > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'
        }`}>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className={`w-5 h-5 ${overdueComplaints > 0 ? 'text-red-600' : 'text-gray-400'}`} />
              <h4 className="text-sm font-bold text-gray-900">SLA Overdue Complaints</h4>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Complaints that have exceeded their SLA resolution deadline and require immediate attention.
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className={`text-4xl font-bold ${overdueComplaints > 0 ? 'text-red-600' : 'text-gray-900'}`}>
              {overdueComplaints}
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-1">Overdue</p>
          </div>
        </div>

        {/* Escalation Widget */}
        <div className={`p-6 rounded-xl border flex items-center justify-between gap-4 shadow-sm ${
          escalatedComplaints > 0 ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200'
        }`}>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers className={`w-5 h-5 ${escalatedComplaints > 0 ? 'text-orange-600' : 'text-gray-400'}`} />
              <h4 className="text-sm font-bold text-gray-900">Escalated Complaints</h4>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Critical/high-priority complaints flagged for escalation that require supervisor review.
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className={`text-4xl font-bold ${escalatedComplaints > 0 ? 'text-orange-600' : 'text-gray-900'}`}>
              {escalatedComplaints}
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mt-1">Escalated</p>
          </div>
        </div>
      </div>

      {/* Quick Admin Actions Bar */}
      <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
          <Filter className="w-5 h-5 text-brand-600" /> Quick Operational Actions
        </h3>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/complaints"
            className="px-4 py-2.5 rounded-md bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold text-xs border border-gray-200 flex items-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4 text-brand-600" /> View All Complaints
          </Link>

          <button
            onClick={() => navigate('/admin/complaints?status=submitted')}
            className="px-4 py-2.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold text-xs border border-amber-200 flex items-center gap-2 transition-colors"
          >
            <Clock className="w-4 h-4 text-amber-600" /> Pending Complaints ({pendingComplaints})
          </button>

          <button
            onClick={() => navigate('/admin/complaints?assigned=unassigned')}
            className="px-4 py-2.5 rounded-md bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs border border-red-200 flex items-center gap-2 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 text-red-600" /> Unassigned ({pendingComplaints})
          </button>

          <button
            onClick={() => navigate('/admin/complaints?priority=high')}
            className="px-4 py-2.5 rounded-md bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold text-xs border border-orange-200 flex items-center gap-2 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 text-orange-600" /> High Priority
          </button>

          <Link
            to="/admin/workers"
            className="px-4 py-2.5 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold text-xs border border-teal-200 flex items-center gap-2 transition-colors"
          >
            <Wrench className="w-4 h-4 text-teal-600" /> Manage Workers ({totalWorkers})
          </Link>

          <Link
            to="/admin/users"
            className="px-4 py-2.5 rounded-md bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-semibold text-xs border border-cyan-200 flex items-center gap-2 transition-colors"
          >
            <Users className="w-4 h-4 text-cyan-600" /> Manage Users ({totalCitizens})
          </Link>

          <Link
            to="/admin/analytics"
            className="px-4 py-2.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs border border-indigo-200 flex items-center gap-2 transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-indigo-600" /> View Analytics
          </Link>

          <Link
            to="/admin/audit-logs"
            className="px-4 py-2.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold text-xs border border-purple-200 flex items-center gap-2 transition-colors"
          >
            <Shield className="w-4 h-4 text-purple-600" /> Audit Trail
          </Link>
        </div>
      </div>

      {/* Analytics Category Chart & Recent Complaints Feed */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Category Breakdown Pie Chart */}
        <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-600" /> Category Distribution
          </h3>
          <div className="h-64">
            {byCategory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-gray-500">No chart data available</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="category"
                  >
                    {byCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#0f172a', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#475569' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Recent Complaints Table Widget */}
        <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-600" /> Recent Submissions
            </h3>
            <Link to="/admin/complaints" className="text-sm font-semibold text-brand-600 hover:text-brand-800 transition-colors">
              View All &rarr;
            </Link>
          </div>

          <div className="space-y-3 flex-1 overflow-auto">
            {loading ? (
              <div className="py-12 text-center text-sm text-gray-500">Loading recent tickets...</div>
            ) : recentComplaints.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">No recent complaints found</div>
            ) : (
              recentComplaints.slice(0, 5).map((c) => (
                <div
                  key={c._id || c.id}
                  onClick={() => navigate(`/admin/complaints/${c._id || c.id}`)}
                  className="p-4 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 cursor-pointer transition-colors flex items-center justify-between gap-4"
                >
                  <div className="overflow-hidden space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-500 font-bold bg-gray-200 px-1.5 py-0.5 rounded">
                        #{c.ticketId || `CF-${(c._id || c.id).toString().substring(18)}`}
                      </span>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <h4 className="text-sm font-bold text-gray-900 truncate">{c.title}</h4>
                    <p className="text-xs text-gray-500 truncate">
                      Citizen: {c.citizen || c.createdBy?.name || 'Citizen'} | Worker: {c.assignedWorker || c.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
