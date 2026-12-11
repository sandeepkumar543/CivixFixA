import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Search, Building2, Wrench, Shield, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import { Link } from 'react-router-dom';

export const WorkerManagement = () => {
  const [workers, setWorkers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Add Worker Modal
  const [showAddWorkerModal, setShowAddWorkerModal] = useState(false);
  const [workerName, setWorkerName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerPassword, setWorkerPassword] = useState('Password123!');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerDepartmentId, setWorkerDepartmentId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Selected Worker Complaints Modal
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [workerComplaints, setWorkerComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  const fetchWorkers = async () => {
    try {
      // Try dedicated admin endpoint first
      const res = await api.get('/admin/workers');
      setWorkers(res.data?.workers || []);
    } catch (err) {
      // Fallback
      try {
        const res = await api.get('/users/workers');
        setWorkers(res.data?.workers || []);
      } catch (e) {
        console.error('Failed to fetch workers:', e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.departments || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchWorkers();
    fetchDepartments();
  }, []);

  const handleToggleStatus = async (userId) => {
    try {
      await api.patch(`/users/${userId}/status`);
      fetchWorkers();
    } catch (err) {
      console.error(err.message);
    }
  };

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await api.post('/users/workers', {
        name: workerName,
        email: workerEmail,
        password: workerPassword,
        phone: workerPhone,
        departmentId: workerDepartmentId
      });
      setShowAddWorkerModal(false);
      setWorkerName('');
      setWorkerEmail('');
      setWorkerPhone('');
      setWorkerDepartmentId('');
      fetchWorkers();
    } catch (err) {
      setCreateError(err.response?.data?.message || err.message || 'Failed to create worker account');
    } finally {
      setCreating(false);
    }
  };

  const handleViewWorkerTasks = async (worker) => {
    setSelectedWorker(worker);
    setLoadingComplaints(true);
    try {
      const res = await api.get('/admin/complaints', { params: { assigned: 'assigned', limit: 100 } });
      const all = res.data?.complaints || [];
      const assigned = all.filter(
        (c) => c.assignedTo && (c.assignedTo._id === worker._id || c.assignedTo === worker._id)
      );
      setWorkerComplaints(assigned);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const filtered = workers.filter((w) => {
    const matchesSearch =
      (w.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (w.email || '').toLowerCase().includes(search.toLowerCase());
    const matchesDept = departmentFilter
      ? (w.department?._id || w.department) === departmentFilter
      : true;
    const matchesStatus = statusFilter
      ? statusFilter === 'active' ? w.isActive : !w.isActive
      : true;
    return matchesSearch && matchesDept && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-6 h-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">Field Staff & Workers</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Manage municipal field workers, track assigned workload, and oversee job progress.
          </p>
        </div>

        <button
          onClick={() => setShowAddWorkerModal(true)}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <UserPlus className="w-4 h-4" /> Add Field Worker Account
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid md:grid-cols-3 gap-3 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search worker name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Account Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      {/* Workers Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <th className="p-4">Worker Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Department</th>
                <th className="p-4">Assigned Tasks</th>
                <th className="p-4">Resolved Tasks</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">Loading worker directory...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">No field workers found.</td>
                </tr>
              ) : (
                filtered.map((w) => (
                  <tr key={w._id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-bold text-gray-900 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs border border-brand-200">
                        {w.name[0]}
                      </div>
                      <div>
                        <div>{w.name}</div>
                        <div className="text-xs text-gray-500 font-mono">Role: Worker</div>
                      </div>
                    </td>

                    <td className="p-4 text-gray-700">{w.email}</td>

                    <td className="p-4 font-medium text-gray-700">
                      {w.department?.name || 'General Operations'}
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-200">
                        {w.assignedComplaints || 0}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 font-bold border border-green-200">
                        {w.resolvedComplaints || 0}
                      </span>
                    </td>

                    <td className="p-4">
                      {w.isActive ? (
                        <span className="text-green-600 font-bold text-xs">● Active</span>
                      ) : (
                        <span className="text-red-600 font-bold text-xs">○ Deactivated</span>
                      )}
                    </td>

                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleViewWorkerTasks(w)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold text-xs transition-colors shadow-sm"
                      >
                        View Tasks
                      </button>

                      <button
                        onClick={() => handleToggleStatus(w._id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm ${
                          w.isActive
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                            : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                        }`}
                      >
                        {w.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Worker Modal */}
      <Modal isOpen={showAddWorkerModal} onClose={() => setShowAddWorkerModal(false)} title="Create New Field Worker Account">
        <form onSubmit={handleCreateWorker} className="space-y-4 text-gray-900">
          {createError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
              {createError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              placeholder="e.g. Alex Rivera"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={workerEmail}
              onChange={(e) => setWorkerEmail(e.target.value)}
              placeholder="alex.worker@civicfix.gov"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                placeholder="+1-555-0199"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Temporary Password *</label>
              <input
                type="password"
                required
                value={workerPassword}
                onChange={(e) => setWorkerPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Department *</label>
            <select
              required
              value={workerDepartmentId}
              onChange={(e) => setWorkerDepartmentId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            >
              <option value="">Select Department...</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md transition-colors"
          >
            {creating ? 'Creating Worker Account...' : 'Create Worker Account'}
          </button>
        </form>
      </Modal>

      {/* View Worker Assigned Tasks Modal */}
      <Modal isOpen={!!selectedWorker} onClose={() => setSelectedWorker(null)} title={`Assigned Tasks: ${selectedWorker?.name}`}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto text-gray-900">
          {loadingComplaints ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading assigned complaints...</div>
          ) : workerComplaints.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">No active complaints assigned to this worker.</div>
          ) : (
            <div className="space-y-3">
              {workerComplaints.map((c) => (
                <div key={c._id} className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{c.title}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Category: {c.category} | Priority: {c.priority}</p>
                  </div>
                  <Link
                    to={`/admin/complaints/${c._id}`}
                    className="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold hover:bg-brand-100"
                  >
                    View Ticket
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
