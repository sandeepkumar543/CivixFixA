import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, RefreshCw, AlertCircle } from 'lucide-react';
import { analyticsService } from '../../services/api';
import api from '../../services/api';
import { connectSocket } from '../../services/socket';

import AnalyticsFilters from '../../components/admin/analytics/AnalyticsFilters';
import KPIGrid from '../../components/admin/analytics/KPIGrid';
import ComplaintTrendChart from '../../components/admin/analytics/ComplaintTrendChart';
import DepartmentPerformance from '../../components/admin/analytics/DepartmentPerformance';
import WorkerPerformance from '../../components/admin/analytics/WorkerPerformance';
import AIAnalytics from '../../components/admin/analytics/AIAnalytics';
import RecentActivity from '../../components/admin/analytics/RecentActivity';

export const AnalyticsPage = () => {
  const [filters, setFilters] = useState({
    range: '30days',
    startDate: '',
    endDate: '',
    groupBy: 'day',
    category: '',
    priority: '',
    status: '',
    department: ''
  });

  const [departments, setDepartments] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  // Fetch list of departments for dropdown filter
  useEffect(() => {
    api.get('/departments')
      .then((res) => {
        const list = res.data?.departments || res.departments || res.data || [];
        setDepartments(Array.isArray(list) ? list : []);
      })
      .catch(() => setDepartments([]));
  }, []);

  // Fetch Dashboard Analytics from API
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const queryParams = { ...filters };
      if (queryParams.range !== 'custom') {
        delete queryParams.startDate;
        delete queryParams.endDate;
      }
      Object.keys(queryParams).forEach((key) => {
        if (!queryParams[key]) delete queryParams[key];
      });

      const res = await analyticsService.getDashboard(queryParams);
      setData(res.data || res);
    } catch (err) {
      console.error('Failed to load analytics dashboard:', err);
      setError(err.message || 'Failed to load analytics metrics from server');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Real-time Socket.IO updates trigger refetch
  useEffect(() => {
    const socket = connectSocket();
    const handleUpdate = () => {
      fetchDashboardData();
    };

    if (socket) {
      socket.on('complaint_created', handleUpdate);
      socket.on('complaint_updated', handleUpdate);
      socket.on('complaint_status_changed', handleUpdate);
      socket.on('complaint_deleted', handleUpdate);
    }

    return () => {
      if (socket) {
        socket.off('complaint_created', handleUpdate);
        socket.off('complaint_updated', handleUpdate);
        socket.off('complaint_status_changed', handleUpdate);
        socket.off('complaint_deleted', handleUpdate);
      }
    };
  }, [fetchDashboardData]);

  const handleFilterChange = (newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const handleResetFilters = () => {
    setFilters({
      range: '30days',
      startDate: '',
      endDate: '',
      groupBy: 'day',
      category: '',
      priority: '',
      status: '',
      department: ''
    });
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const queryParams = { ...filters };
      if (queryParams.range !== 'custom') {
        delete queryParams.startDate;
        delete queryParams.endDate;
      }
      Object.keys(queryParams).forEach((key) => {
        if (!queryParams[key]) delete queryParams[key];
      });

      const response = await analyticsService.exportCSV(queryParams);

      // Create download blob link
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
      console.error('CSV Export Error:', err);
      alert('Failed to export CSV report: ' + (err.message || 'Unknown error'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Advanced Operations Analytics & Reports</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Real-time municipal performance intelligence, department throughput, field worker metrics & AI insights.
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-xl transition-all self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* Analytics Controls & Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
        onExportCSV={handleExportCSV}
        isExporting={isExporting}
        departments={departments}
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="py-20 flex flex-col items-center justify-center text-gray-500 gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-brand-600" />
          <span className="text-sm font-medium">Computing MongoDB Aggregation Metrics...</span>
        </div>
      ) : (
        <>
          {/* Key Metrics Grid */}
          <KPIGrid summary={data?.summary || {}} />

          {/* Main Visualizations: Trends & Category Breakdown */}
          <ComplaintTrendChart
            trends={data?.trends || []}
            byCategory={data?.distributions?.byCategory || []}
            byStatus={data?.distributions?.byStatus || []}
            byPriority={data?.distributions?.byPriority || []}
          />

          {/* Department Resolution Performance */}
          <DepartmentPerformance departments={data?.departmentPerformance || []} />

          {/* Worker Leaderboard */}
          <WorkerPerformance workers={data?.workerPerformance || []} />

          {/* Gemini AI Intelligence Insights */}
          <AIAnalytics aiStats={data?.aiStats || {}} />

          {/* Recent Complaints Feed */}
          <RecentActivity complaints={data?.recentComplaints || []} />
        </>
      )}
    </div>
  );
};
