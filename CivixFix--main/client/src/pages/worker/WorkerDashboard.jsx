import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, MapPin, CheckCircle2, Clock, Filter, ArrowRight, Camera, Upload, AlertTriangle, Star } from 'lucide-react';
import { complaintService } from '../../services/api';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ASSETS } from '../../config/assets';

function getSLAStatus(slaDueDate, status) {
  if (!slaDueDate) return null;
  const now = new Date();
  const due = new Date(slaDueDate);
  const resolved = ['resolved', 'closed'].includes(String(status).toLowerCase());
  if (resolved) return 'resolved';
  const hoursLeft = (due - now) / (1000 * 60 * 60);
  if (now > due) return 'overdue';
  if (hoursLeft < 12) return 'critical';
  if (hoursLeft < 24) return 'warning';
  return 'ok';
}

function SLATimer({ slaDueDate, status }) {
  const slaStatus = getSLAStatus(slaDueDate, status);
  if (!slaStatus || slaStatus === 'resolved') return null;

  const due = new Date(slaDueDate);
  const now = new Date();
  const diffMs = due - now;
  const isOverdue = diffMs < 0;
  const absDiff = Math.abs(diffMs);
  const hours = Math.floor(absDiff / (1000 * 60 * 60));
  const mins = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

  const colorMap = {
    overdue: 'text-red-700 bg-red-50 border-red-200',
    critical: 'text-orange-700 bg-orange-50 border-orange-200',
    warning: 'text-yellow-700 bg-yellow-50 border-yellow-200',
    ok: 'text-green-700 bg-green-50 border-green-200'
  };

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${colorMap[slaStatus]}`}>
      <Clock className="w-3.5 h-3.5" />
      {isOverdue ? 'OVERDUE by' : 'SLA:'} {hours}h {mins}m {isOverdue ? '' : 'left'}
    </div>
  );
}

export const WorkerDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Status Update Modal
  const [selectedTask, setSelectedTask] = useState(null);
  const [newStatus, setNewStatus] = useState('in_progress');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  // Resolution Evidence Modal
  const [evidenceTask, setEvidenceTask] = useState(null);
  const [evidenceDescription, setEvidenceDescription] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidencePreview, setEvidencePreview] = useState('');
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState('');
  const [evidenceSuccess, setEvidenceSuccess] = useState('');

  const fetchAssigned = async () => {
    try {
      const res = await complaintService.getAssignedComplaints();
      setTasks(res.data?.complaints || res.complaints || []);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssigned();
  }, []);

  const handleOpenUpdateModal = (task) => {
    setSelectedTask(task);
    setNewStatus(task.status || 'in_progress');
    setRemarks('');
    setUpdateError('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    setUpdating(true);
    setUpdateError('');

    try {
      await complaintService.updateComplaintStatus(selectedTask._id, {
        status: newStatus,
        remarks: remarks || `Status updated by field worker to ${newStatus}`
      });
      setSelectedTask(null);
      fetchAssigned();
    } catch (err) {
      setUpdateError(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenEvidenceModal = (task) => {
    setEvidenceTask(task);
    setEvidenceDescription('');
    setEvidenceFile(null);
    setEvidencePreview('');
    setEvidenceError('');
    setEvidenceSuccess('');
  };

  const handleEvidenceFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setEvidenceFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setEvidencePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleEvidenceSubmit = async (e) => {
    e.preventDefault();
    if (!evidenceTask) return;
    setUploadingEvidence(true);
    setEvidenceError('');
    setEvidenceSuccess('');

    try {
      const formData = new FormData();
      formData.append('description', evidenceDescription || 'Field work completed and verified by staff.');
      if (evidenceFile) {
        formData.append('image', evidenceFile);
      }

      await complaintService.submitResolutionEvidence(evidenceTask._id, formData);
      setEvidenceSuccess('Resolution evidence submitted! Complaint marked as resolved. Citizen will be notified.');
      setTimeout(() => {
        setEvidenceTask(null);
        fetchAssigned();
      }, 2500);
    } catch (err) {
      setEvidenceError(err.message || 'Failed to submit resolution evidence. Please try again.');
    } finally {
      setUploadingEvidence(false);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    return statusFilter ? String(t.status).toLowerCase() === statusFilter.toLowerCase() : true;
  });

  const overdueCount = tasks.filter((t) => getSLAStatus(t.slaDueDate, t.status) === 'overdue').length;
  const assignedCount = tasks.filter((t) => String(t.status).toLowerCase() === 'assigned').length;
  const inProgressCount = tasks.filter((t) => String(t.status).toLowerCase() === 'in_progress').length;
  const resolvedCount = tasks.filter((t) => ['resolved', 'closed'].includes(String(t.status).toLowerCase())).length;

  return (
    <div className="space-y-6 pb-12 pt-4">
      {/* Header */}
      <div className="relative p-8 rounded-2xl border border-gray-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden bg-gray-900 min-h-[160px]">
        <div className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-screen" style={{ backgroundImage: `url(${ASSETS.images.workerBanner})` }}></div>
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-900/80 to-transparent"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-brand-900/50 backdrop-blur-md rounded-xl border border-brand-800 shadow-inner">
              <Wrench className="w-8 h-8 text-brand-400" />
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Field Worker Dashboard</h1>
          </div>
          <p className="text-sm sm:text-base text-gray-300 mt-3 max-w-xl leading-relaxed">
            Your work keeps the city moving. Manage assigned civic maintenance tasks, submit resolution proof, and record field work.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-md bg-white/10 border border-gray-600 text-sm text-white outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 transition-shadow backdrop-blur-sm"
          >
            <option value="" className="text-gray-900">All Statuses</option>
            <option value="assigned" className="text-gray-900">Assigned</option>
            <option value="in_progress" className="text-gray-900">In Progress</option>
            <option value="resolved" className="text-gray-900">Resolved</option>
          </select>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Assigned', count: assignedCount, color: 'text-brand-700', bg: 'bg-brand-50 border-brand-200' },
          { label: 'In Progress', count: inProgressCount, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
          { label: 'Resolved', count: resolvedCount, color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
          { label: 'SLA Overdue', count: overdueCount, color: overdueCount > 0 ? 'text-red-700' : 'text-gray-500', bg: overdueCount > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200' }
        ].map((stat) => (
          <div key={stat.label} className={`p-5 rounded-xl border ${stat.bg} text-center shadow-sm`}>
            <div className={`text-3xl font-bold ${stat.color}`}>{stat.count}</div>
            <div className="text-xs text-gray-600 font-semibold uppercase tracking-wider mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">Loading assigned tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-12 text-center bg-white border border-gray-200 rounded-xl text-sm text-gray-500 shadow-sm">
            No assigned repair tasks found.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredTasks.map((task) => {
              const slaStatus = getSLAStatus(task.slaDueDate, task.status);
              const isResolvedOrClosed = ['resolved', 'closed'].includes(String(task.status).toLowerCase());
              return (
                <div
                  key={task._id}
                  className={`p-5 rounded-xl bg-white shadow-sm border space-y-4 hover:shadow-md transition-shadow flex flex-col justify-between ${
                    slaStatus === 'overdue' ? 'border-red-300' :
                    slaStatus === 'critical' ? 'border-orange-300' : 'border-gray-200'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Overdue Alert Banner */}
                    {slaStatus === 'overdue' && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-bold uppercase tracking-wider">
                        <AlertTriangle className="w-4 h-4" /> SLA DEADLINE EXCEEDED
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="overflow-hidden">
                        <span className="text-xs font-mono font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          {task.referenceNumber || `CF-${task._id?.toString().slice(-6).toUpperCase()}`}
                        </span>
                        <h3 className="text-base font-bold text-gray-900 mt-1.5 line-clamp-1">{task.title}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">Reported by {task.createdBy?.name || 'Citizen'}</p>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-2">{task.description}</p>

                    <div className="flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <SLATimer slaDueDate={task.slaDueDate} status={task.status} />
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-500 pt-2 border-t border-gray-100">
                      <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                      <span className="truncate">{task.location?.address || 'N/A'}</span>
                    </div>

                    {/* Resolution Evidence Indicator */}
                    {task.resolutionEvidence?.description && (
                      <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-1.5 font-medium">
                        <CheckCircle2 className="w-4 h-4" /> Resolution evidence submitted
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-2 flex items-center gap-3">
                    {!isResolvedOrClosed ? (
                      <>
                        <button
                          onClick={() => handleOpenEvidenceModal(task)}
                          className="flex-1 py-2.5 rounded-md bg-green-600 hover:bg-green-700 text-white font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2"
                        >
                          <Camera className="w-4 h-4" /> Submit Proof
                        </button>

                        <button
                          onClick={() => handleOpenUpdateModal(task)}
                          className="px-4 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2"
                        >
                          <Wrench className="w-4 h-4" /> Update Status
                        </button>
                      </>
                    ) : (
                      <div className="flex-1 py-2.5 rounded-md bg-gray-50 border border-gray-200 text-gray-600 font-semibold text-xs text-center flex items-center justify-center gap-2">
                         <CheckCircle2 className="w-4 h-4 text-green-500" /> Awaiting Verification
                      </div>
                    )}

                    <Link
                      to={`/worker/complaints/${task._id}`}
                      className="px-4 py-2.5 rounded-md bg-gray-100 hover:bg-gray-200 border border-gray-200 text-xs font-semibold text-gray-700 transition-colors"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Status Update Modal */}
      <Modal isOpen={!!selectedTask} onClose={() => setSelectedTask(null)} title="Update Task Status">
        <form onSubmit={handleStatusSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Work Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-shadow"
            >
              <option value="in_progress">In Progress (Work Started)</option>
              <option value="resolved">Resolved (Work Completed)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Progress Remarks</label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Describe work performed or issues encountered..."
              className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-shadow resize-y"
            />
          </div>

          {updateError && <p className="text-sm font-medium text-red-600 bg-red-50 p-3 rounded-md">{updateError}</p>}

          <button
            type="submit"
            disabled={updating}
            className="w-full py-3 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-50"
          >
            {updating ? 'Saving Status...' : 'Save Status Update'}
          </button>
        </form>
      </Modal>

      {/* Resolution Evidence Upload Modal */}
      <Modal
        isOpen={!!evidenceTask}
        onClose={() => setEvidenceTask(null)}
        title="Submit Resolution Proof"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-md bg-blue-50 border border-blue-200 text-sm text-blue-800">
            <strong>Important:</strong> Upload photo proof of completed work. This will mark the complaint as <strong>Resolved</strong>.
          </div>

          <form onSubmit={handleEvidenceSubmit} className="space-y-5">
            {/* Photo Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-gray-500" /> Photo Proof
              </label>
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 hover:border-brand-500 rounded-lg cursor-pointer bg-gray-50 hover:bg-brand-50 transition-colors overflow-hidden">
                {evidencePreview ? (
                  <img src={evidencePreview} alt="Evidence preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600 font-medium">Click to upload repair photo</p>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG, WEBP supported</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleEvidenceFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Resolution Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Work Completion Description <span className="text-red-500">*</span></label>
              <textarea
                rows={4}
                value={evidenceDescription}
                onChange={(e) => setEvidenceDescription(e.target.value)}
                placeholder="Describe the repair work performed..."
                required
                className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-shadow resize-y"
              />
            </div>

            {evidenceError && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-sm font-medium text-red-700">
                {evidenceError}
              </div>
            )}
            {evidenceSuccess && (
              <div className="p-3 rounded-md bg-green-50 border border-green-200 text-sm font-medium text-green-700 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" /> {evidenceSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={uploadingEvidence || !evidenceDescription}
              className="w-full py-3 rounded-md bg-green-600 hover:bg-green-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploadingEvidence ? 'Submitting Proof...' : 'Submit Proof & Mark Resolved'}
            </button>
          </form>
        </div>
      </Modal>
    </div>
  );
};
