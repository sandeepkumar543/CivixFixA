import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, ArrowRight, MapPin, Clock } from 'lucide-react';
import { complaintService } from '../../services/api';
import { StatusBadge, CategoryBadge, PriorityBadge } from '../../components/common/Badge';
import { MarkerMap } from '../../components/maps/MarkerMap';

import ComplaintSearch from '../../components/complaints/ComplaintSearch';
import Pagination from '../../components/common/Pagination';
import SkeletonCard from '../../components/common/SkeletonCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';

export const MyComplaints = () => {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('list');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false
  });

  const fetchComplaints = useCallback(async (pageNumber = 1) => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page: pageNumber,
        limit: 10,
        search: search.trim(),
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter
      };

      Object.keys(params).forEach((k) => !params[k] && delete params[k]);

      const res = await complaintService.getMyComplaints(params);
      const list = res.data?.complaints || res.complaints || res.data || [];
      setComplaints(Array.isArray(list) ? list : []);

      if (res.data?.pagination || res.pagination) {
        setPagination(res.data?.pagination || res.pagination);
      } else {
        const total = res.data?.total || res.total || list.length;
        const totalPages = res.data?.pages || Math.ceil(total / 10) || 1;
        setPagination({
          page: pageNumber,
          limit: 10,
          total,
          totalPages,
          hasNextPage: pageNumber < totalPages,
          hasPreviousPage: pageNumber > 1
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch complaints');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, priorityFilter]);

  useEffect(() => {
    fetchComplaints(1);
  }, [fetchComplaints]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Reported Complaints</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track your civic complaints, monitor status resolution, and inspect photo evidence.
          </p>
        </div>

        <Link
          to="/citizen/complaints/new"
          className="px-5 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 shrink-0"
        >
          <PlusCircle className="w-4 h-4" /> Create New Complaint
        </Link>
      </div>

      {/* Advanced Search & Filter Controls */}
      <ComplaintSearch
        searchQuery={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        onReset={handleResetFilters}
      />

      {/* View Toggle */}
      <div className="flex justify-end">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-gray-100 border border-gray-200 inline-flex">
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
              viewMode === 'list' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            List View
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors flex items-center gap-2 ${
              viewMode === 'map' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <MapPin className="w-4 h-4" /> Map View
          </button>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <SkeletonCard count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchComplaints(1)} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No Complaints Found"
          description={
            search || statusFilter || categoryFilter || priorityFilter
              ? 'No complaints match your selected search filters.'
              : "You haven't reported any civic complaints yet."
          }
          actionLabel={search || statusFilter ? 'Reset Filters' : 'Report New Issue'}
          onAction={
            search || statusFilter ? handleResetFilters : () => navigate('/citizen/complaints/new')
          }
        />
      ) : viewMode === 'map' ? (
        <div className="h-[600px] rounded-xl overflow-hidden border border-gray-200 shadow-sm">
          <MarkerMap complaints={complaints} />
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {complaints.map((c) => (
              <div
                key={c._id}
                className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                    <CategoryBadge category={c.category} />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{c.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-1 mt-1">{c.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-red-500" /> {c.location?.address || 'No address specified'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-gray-400" /> Reported on {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <Link
                  to={`/citizen/complaints/${c._id}`}
                  className="px-5 py-2.5 rounded-md bg-gray-50 hover:bg-gray-100 border border-gray-200 text-sm font-semibold text-brand-700 flex items-center justify-center gap-2 transition-colors self-start md:self-auto shrink-0"
                >
                  View Details <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>

          {/* Pagination Bar */}
          <Pagination pagination={pagination} onPageChange={(p) => fetchComplaints(p)} />
        </>
      )}
    </div>
  );
};
