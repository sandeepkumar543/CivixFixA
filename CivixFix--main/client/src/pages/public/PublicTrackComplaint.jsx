import React, { useState, useEffect } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import { Search, Shield, Clock, CheckCircle2, AlertCircle, Building2, MapPin, ImageIcon } from 'lucide-react';
import api from '../../services/api';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { MarkerMap } from '../../components/maps/MarkerMap';

export const PublicTrackComplaint = () => {
  const [searchParams] = useSearchParams();
  const { ref: paramRef } = useParams();

  const [refInput, setRefInput] = useState(paramRef || searchParams.get('ref') || '');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPublicComplaint = async (refNumber) => {
    if (!refNumber || !refNumber.trim()) return;
    setLoading(true);
    setError('');
    setComplaint(null);
    try {
      const res = await api.get(`/public/track/${encodeURIComponent(refNumber.trim())}`);
      setComplaint(res.data?.complaint || res.data?.data?.complaint || null);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'No grievance record found for this reference number.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const queryRef = paramRef || searchParams.get('ref');
    if (queryRef) {
      setRefInput(queryRef);
      fetchPublicComplaint(queryRef);
    }
  }, [paramRef, searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPublicComplaint(refInput);
  };

  const getWorkflowStepIndex = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'submitted') return 1;
    if (s === 'under_review') return 2;
    if (s === 'assigned') return 3;
    if (s === 'in_progress') return 4;
    if (s === 'resolved') return 5;
    if (s === 'closed') return 6;
    return 1;
  };

  const stepIndex = complaint ? getWorkflowStepIndex(complaint.status) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 pt-8">
      {/* Search Hero Header */}
      <div className="p-8 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 font-mono text-xs font-bold">
          <Shield className="w-4 h-4" /> Official Public Tracking Portal
        </div>

        <h1 className="text-3xl font-bold text-gray-900">Track Municipal Grievance Status</h1>
        <p className="text-sm text-gray-500 max-w-xl mx-auto leading-relaxed">
          Enter your unique complaint reference number (e.g. <span className="font-mono text-gray-800 font-bold">CF-2026-000123</span>) to view real-time department progress, field worker allocation, and resolution status.
        </p>

        <form onSubmit={handleSearch} className="max-w-md mx-auto flex items-center gap-2 pt-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-3" />
            <input
              type="text"
              required
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="e.g. CF-2026-10001"
              className="w-full pl-11 pr-4 py-2.5 rounded-md bg-gray-50 border border-gray-300 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
          >
            {loading ? 'Searching...' : 'Track Ticket'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {complaint && (
        <div className="space-y-6">
          {/* Main Status Header Card */}
          <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Reference Number</span>
                <h2 className="text-2xl font-mono font-bold text-gray-900 mt-1">{complaint.referenceNumber}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
                <CategoryBadge category={complaint.category} />
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900">{complaint.title}</h3>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">{complaint.description}</p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 text-sm pt-4">
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mb-1">
                  <Building2 className="w-4 h-4 text-brand-600" /> Assigned Department
                </span>
                <span className="font-semibold text-gray-900">{complaint.department?.name || 'Pending Allocation'}</span>
              </div>

              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mb-1">
                  <MapPin className="w-4 h-4 text-red-500" /> General Location
                </span>
                <span className="font-semibold text-gray-900 truncate" title={complaint.location?.address || 'Municipal Area'}>
                  {complaint.location?.address || 'Municipal Area'}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mb-1">
                  <Clock className="w-4 h-4 text-amber-500" /> Target SLA Due Date
                </span>
                <span className="font-semibold text-gray-900">
                  {complaint.slaDueDate ? new Date(complaint.slaDueDate).toLocaleString() : 'Standard 48 Hours'}
                </span>
              </div>
            </div>
            
            {/* Map Display */}
            {complaint.location && complaint.location.coordinates && (
              <div className="pt-4 h-[350px]">
                 <MarkerMap 
                   complaints={[complaint]} 
                   center={[complaint.location.coordinates[1], complaint.location.coordinates[0]]} 
                   zoom={15} 
                 />
              </div>
            )}
          </div>

          {/* 6-Step Government Workflow Progress Bar */}
          <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-6">
            <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-brand-600" /> Grievance Progression Workflow
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-center text-xs">
              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 1 ? 'bg-brand-50 border-brand-200 text-brand-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 1 ? 'text-brand-600' : 'text-gray-400'}`}>01</div>
                <div>Submitted</div>
              </div>

              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 2 ? 'bg-brand-50 border-brand-200 text-brand-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 2 ? 'text-brand-600' : 'text-gray-400'}`}>02</div>
                <div>Registered</div>
              </div>

              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 3 ? 'bg-brand-50 border-brand-200 text-brand-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 3 ? 'text-brand-600' : 'text-gray-400'}`}>03</div>
                <div>Department</div>
              </div>

              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 4 ? 'bg-brand-50 border-brand-200 text-brand-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 4 ? 'text-brand-600' : 'text-gray-400'}`}>04</div>
                <div>In Progress</div>
              </div>

              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 5 ? 'bg-green-50 border-green-200 text-green-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 5 ? 'text-green-600' : 'text-gray-400'}`}>05</div>
                <div>Resolved</div>
              </div>

              <div className={`p-4 rounded-lg border transition-all ${stepIndex >= 6 ? 'bg-green-50 border-green-200 text-green-700 font-bold shadow-sm' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className={`text-xs font-mono font-bold mb-1 ${stepIndex >= 6 ? 'text-green-600' : 'text-gray-400'}`}>06</div>
                <div>Closed</div>
              </div>
            </div>
          </div>

          {/* Field Worker Resolution Evidence Proof */}
          {complaint.resolutionEvidence && complaint.resolutionEvidence.image && (
            <div className="p-6 rounded-xl bg-green-50 border border-green-200 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-green-800 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-green-600" /> Official Field Work Resolution Proof
              </h4>
              <p className="text-sm text-green-700">{complaint.resolutionEvidence.description}</p>
              <div className="rounded-lg overflow-hidden border border-green-200 max-h-80 flex items-center justify-center bg-white shadow-sm p-2">
                <img
                  src={complaint.resolutionEvidence.image}
                  alt="Resolution Evidence Proof"
                  className="w-full h-auto max-h-80 object-contain rounded-md"
                />
              </div>
            </div>
          )}

          {/* Timeline Logs */}
          <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-6">
            <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-600" /> Government Processing Timeline Logs
            </h4>

            <div className="space-y-6 pl-4 border-l-2 border-gray-200 ml-2">
              {complaint.timeline && complaint.timeline.map((item, idx) => (
                <div key={idx} className="relative pl-6">
                  <span className="w-3 h-3 rounded-full bg-brand-500 absolute -left-[23px] top-1.5 ring-4 ring-white"></span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mb-1">
                    <span className="text-sm font-bold text-gray-900 uppercase font-mono">{item.status}</span>
                    <span className="hidden sm:inline text-gray-300">•</span>
                    <span className="text-xs font-medium text-gray-500">{new Date(item.date).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-600">{item.remarks}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
