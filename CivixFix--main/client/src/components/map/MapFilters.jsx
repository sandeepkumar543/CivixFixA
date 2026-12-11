import React from 'react';
import { Filter, Layers, Map as MapIcon, Flame, RefreshCw } from 'lucide-react';

export const MapFilters = ({
  filters,
  onFilterChange,
  viewMode,
  onViewModeChange,
  departments = [],
  onReset,
  loading = false
}) => {
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-bold text-gray-900">
            Map Controls & Geospatial Filters
          </h3>
        </div>

        {/* View Mode Toggle (Map Pins vs Density Heatmap) */}
        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => onViewModeChange('map')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
              viewMode === 'map'
                ? 'bg-white text-brand-700 shadow-sm font-semibold'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Interactive Markers
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('heatmap')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
              viewMode === 'heatmap'
                ? 'bg-white text-rose-600 shadow-sm font-semibold'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Density Heatmap
          </button>
        </div>
      </div>

      {/* Filter Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        {/* Category Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Category
          </label>
          <select
            value={filters.category || ''}
            onChange={(e) => onFilterChange('category', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Categories</option>
            <option value="road">Road</option>
            <option value="garbage">Garbage / Waste</option>
            <option value="water">Water Supply</option>
            <option value="drainage">Drainage</option>
            <option value="electricity">Electricity</option>
            <option value="streetlight">Streetlight</option>
            <option value="public_safety">Public Safety</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Priority Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Priority Level
          </label>
          <select
            value={filters.priority || ''}
            onChange={(e) => onFilterChange('priority', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Status
          </label>
          <select
            value={filters.status || ''}
            onChange={(e) => onFilterChange('status', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {/* Department Filter */}
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Department
          </label>
          <select
            value={filters.department || ''}
            onChange={(e) => onFilterChange('department', e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept._id || dept.id} value={dept._id || dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {/* Reset Button */}
        <div className="flex items-end">
          <button
            type="button"
            onClick={onReset}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors border border-gray-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
};
