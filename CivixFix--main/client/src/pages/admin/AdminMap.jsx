import React, { useEffect, useState, useCallback } from 'react';
import { mapService, complaintService } from '../../services/api';
import { ComplaintMap } from '../../components/map/ComplaintMap';
import { ComplaintHeatmap } from '../../components/map/ComplaintHeatmap';
import { MapFilters } from '../../components/map/MapFilters';
import { MapPin, Flame, AlertTriangle, CheckCircle2, Clock, ShieldAlert, Layers } from 'lucide-react';

export const AdminMap = () => {
  const [complaints, setComplaints] = useState([]);
  const [heatmapPoints, setHeatmapPoints] = useState([]);
  const [summary, setSummary] = useState({ total: 0, criticalCount: 0, highCount: 0, unresolvedCount: 0, resolvedCount: 0 });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'heatmap'

  const [filters, setFilters] = useState({
    category: '',
    priority: '',
    status: '',
    department: '',
    startDate: '',
    endDate: ''
  });

  const fetchMapData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (viewMode === 'map') {
        const res = await mapService.getMapComplaints(filters);
        setComplaints(res.data?.complaints || []);
        setSummary(res.data?.summary || { total: 0, criticalCount: 0, highCount: 0, unresolvedCount: 0, resolvedCount: 0 });
      } else {
        const res = await mapService.getHeatmapData(filters);
        setHeatmapPoints(res.data?.points || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load map data');
    } finally {
      setLoading(false);
    }
  }, [filters, viewMode]);

  useEffect(() => {
    fetchMapData();
  }, [fetchMapData]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      category: '',
      priority: '',
      status: '',
      department: '',
      startDate: '',
      endDate: ''
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <MapPin className="w-7 h-7 text-brand-600" />
            Civic Complaint Geospatial Map
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Citywide complaint distribution, density heatmap, and live real-time location tracking
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Total Map Complaints</span>
            <Layers className="w-4 h-4 text-brand-500" />
          </div>
          <p className="text-2xl font-extrabold text-gray-900 mt-2">
            {summary.total}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-red-600">Critical Priority</span>
            <ShieldAlert className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-extrabold text-red-600 mt-2">
            {summary.criticalCount}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-600">Active Unresolved</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600 mt-2">
            {summary.unresolvedCount}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-green-600">Resolved & Closed</span>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-2xl font-extrabold text-green-600 mt-2">
            {summary.resolvedCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <MapFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        departments={departments}
        onReset={handleResetFilters}
        loading={loading}
      />

      {error && (
        <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Map Rendering Section */}
      <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-200">
        {viewMode === 'map' ? (
          <ComplaintMap complaints={complaints} height="560px" />
        ) : (
          <ComplaintHeatmap points={heatmapPoints} height="560px" />
        )}
      </div>
    </div>
  );
};
