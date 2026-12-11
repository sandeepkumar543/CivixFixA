import React from 'react';
import { Calendar, Filter, Download, RefreshCw } from 'lucide-react';

const RANGE_OPTIONS = [
  { label: 'Last 30 Days', value: '30days' },
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: '7days' },
  { label: 'Last 90 Days', value: '90days' },
  { label: 'This Year', value: 'year' },
  { label: 'All Time', value: 'all' },
  { label: 'Custom Range', value: 'custom' }
];

export default function AnalyticsFilters({
  filters,
  onChange,
  onReset,
  onExportCSV,
  isExporting,
  departments = []
}) {
  const handleRangeChange = (e) => {
    const value = e.target.value;
    onChange({ range: value });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 md:p-6 mb-6 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-brand-50 rounded-lg border border-brand-100 text-brand-600">
            <Filter className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Analytics Controls & Scope</h2>
            <p className="text-xs text-gray-500">Filter complaints data dynamically across metrics and charts</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Filters
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm disabled:opacity-50 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Exporting CSV...' : 'Export Analytics CSV'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Preset Date Range */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-600" />
            Time Range
          </label>
          <select
            value={filters.range}
            onChange={handleRangeChange}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Start / End Dates if custom range */}
        {filters.range === 'custom' && (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Start Date</label>
              <input
                type="date"
                value={filters.startDate || ''}
                onChange={(e) => onChange({ startDate: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">End Date</label>
              <input
                type="date"
                value={filters.endDate || ''}
                onChange={(e) => onChange({ endDate: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
              />
            </div>
          </>
        )}

        {/* Group By Granularity */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Group Trends By</label>
          <select
            value={filters.groupBy}
            onChange={(e) => onChange({ groupBy: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            <option value="day font-sans">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Category</label>
          <select
            value={filters.category || ''}
            onChange={(e) => onChange({ category: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            <option value="">All Categories</option>
            <option value="Roads & Infrastructure">Roads & Infrastructure</option>
            <option value="Water Supply">Water Supply</option>
            <option value="Garbage & Waste">Garbage & Waste</option>
            <option value="Electricity & Lighting">Electricity & Lighting</option>
            <option value="Sanitation & Drainage">Sanitation & Drainage</option>
            <option value="Parks & Public Spaces">Parks & Public Spaces</option>
            <option value="Traffic & Transportation">Traffic & Transportation</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Priority</label>
          <select
            value={filters.priority || ''}
            onChange={(e) => onChange({ priority: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Status */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => onChange({ status: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {/* Department */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Department</label>
          <select
            value={filters.department || ''}
            onChange={(e) => onChange({ department: e.target.value })}
            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id || dept.name} value={dept._id || dept.name}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
