import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Shield, Wrench, UserCheck, Search, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';

export const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Add Worker Modal
  const [showAddWorkerModal, setShowAddWorkerModal] = useState(false);
  const [workerName, setWorkerName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerPassword, setWorkerPassword] = useState('Password123!');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerDepartmentId, setWorkerDepartmentId] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data.departments || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
  }, []);

  const handleToggleStatus = async (userId) => {
    try {
      await api.patch(`/users/${userId}/status`);
      fetchUsers();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateWorker = async (e) => {
    e.preventDefault();
    setCreating(true);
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
      fetchUsers();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const filtered = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">User & Staff Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage system accounts, create field staff worker profiles, and toggle access.</p>
        </div>

        <button
          onClick={() => setShowAddWorkerModal(true)}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <UserPlus className="w-4 h-4" /> Add Field Worker Account
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user by name, email or role..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <th className="p-4">User</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Department</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">Loading users list...</td>
                </tr>
              ) : filtered.map((u) => (
                <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 font-bold text-gray-900 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs border border-brand-200">
                      {u.name[0]}
                    </div>
                    {u.name}
                  </td>

                  <td className="p-4 text-gray-700">{u.email}</td>

                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase font-mono ${
                      u.role === 'ADMIN' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                      u.role === 'WORKER' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}>
                      {u.role}
                    </span>
                  </td>

                  <td className="p-4 text-gray-500">{u.department?.name || 'N/A'}</td>

                  <td className="p-4">
                    {u.isActive ? (
                      <span className="text-green-600 font-semibold text-xs">● Active</span>
                    ) : (
                      <span className="text-red-600 font-semibold text-xs">○ Deactivated</span>
                    )}
                  </td>

                  <td className="p-4 text-right">
                    <button
                      onClick={() => handleToggleStatus(u._id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm ${
                        u.isActive ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200' : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                      }`}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Worker Modal */}
      <Modal isOpen={showAddWorkerModal} onClose={() => setShowAddWorkerModal(false)} title="Add Field Worker / Department Staff Account">
        <form onSubmit={handleCreateWorker} className="space-y-4 text-gray-900">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Worker Full Name *</label>
            <input
              type="text"
              required
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              placeholder="e.g. Marcus Vance"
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
              placeholder="marcus.worker@civicfix.gov"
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
            {creating ? 'Creating Account...' : 'Create Worker Account'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
