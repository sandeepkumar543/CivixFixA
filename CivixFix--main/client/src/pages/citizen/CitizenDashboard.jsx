import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, FileText, Clock, CheckCircle2, AlertCircle, MapPin, Map as MapIcon, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { StatusBadge, CategoryBadge } from '../../components/common/Badge';
import { MarkerMap } from '../../components/maps/MarkerMap';
import SkeletonCard from '../../components/common/SkeletonCard';
import { ASSETS } from '../../config/assets';

export const CitizenDashboard = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'

  useEffect(() => {
    api.get('/complaints/my')
      .then((res) => {
        setComplaints(res.data?.complaints || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const total = complaints.length;
  const pending = complaints.filter((c) => ['submitted', 'under_review'].includes(String(c.status).toLowerCase())).length;
  const inProgress = complaints.filter((c) => ['assigned', 'in_progress'].includes(String(c.status).toLowerCase())).length;
  const resolved = complaints.filter((c) => ['resolved', 'resolved_pending_verification', 'closed'].includes(String(c.status).toLowerCase())).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative p-8 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden bg-white min-h-[160px]">
        <div className="absolute inset-0 bg-cover bg-center opacity-10 mix-blend-multiply" style={{ backgroundImage: `url(${ASSETS.images.citizenBanner})` }}></div>
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent"></div>

        <div className="relative z-10">
          <h1 className="text-3xl font-extrabold text-gray-900">Citizen Dashboard</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2 max-w-lg">
            Together, we can make our city better. Track your civic complaints and monitor field resolution progress.
          </p>
        </div>

        <Link
          to="/citizen/create-complaint"
          className="relative z-10 px-6 py-3 rounded-md bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 self-start md:self-auto transform hover:-translate-y-0.5"
        >
          <PlusCircle className="w-5 h-5" /> Report New Issue
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Reported</span>
            <FileText className="w-5 h-5 text-brand-600" />
          </div>
          <h3 className="text-3xl font-bold text-gray-900">{total}</h3>
        </div>

        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <h3 className="text-3xl font-bold text-gray-900">{pending}</h3>
        </div>

        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">In Work</span>
            <AlertCircle className="w-5 h-5 text-blue-500" />
          </div>
          <h3 className="text-3xl font-bold text-gray-900">{inProgress}</h3>
        </div>

        <div className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-gray-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Resolved</span>
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          </div>
          <h3 className="text-3xl font-bold text-gray-900">{resolved}</h3>
        </div>
      </div>

      {/* View Switcher & List/Map */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Recent Complaints History</h2>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-gray-100 border border-gray-200">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${viewMode === 'list' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${viewMode === 'map' ? 'bg-white text-gray-900 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
              <MapIcon className="w-4 h-4" /> Map View
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : complaints.length === 0 ? (
          <div className="p-12 text-center bg-white border border-gray-200 rounded-xl shadow-sm space-y-4">
            <p className="text-base font-semibold text-gray-900">No issues reported yet.</p>
            <p className="text-sm text-gray-500">Notice a pothole, street light outage, or garbage dump? Report it to city teams!</p>
            <Link
              to="/citizen/create-complaint"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" /> Create First Complaint
            </Link>
          </div>
        ) : viewMode === 'map' ? (
          <div className="h-[450px] rounded-xl overflow-hidden border border-gray-200 shadow-sm">
            <MarkerMap complaints={complaints} />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {complaints.map((c) => (
              <div key={c._id} className="p-5 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">#{c.ticketId}</span>
                    <h3 className="text-base font-bold text-gray-900 mt-1.5 line-clamp-1">{c.title}</h3>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <p className="text-sm text-gray-600 line-clamp-2">{c.description}</p>

                <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
                  <span className="flex items-center gap-1.5 text-xs truncate max-w-[200px]">
                    <MapPin className="w-4 h-4 text-red-400 shrink-0" /> {c.location?.address}
                  </span>

                  <Link
                    to={`/complaint/${c._id}`}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-800 flex items-center gap-1"
                  >
                    Details <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
