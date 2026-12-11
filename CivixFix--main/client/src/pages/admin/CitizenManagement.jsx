import React, { useState, useEffect } from 'react';
import { Users, Search, UserCheck, FileText, Calendar, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import { Link } from 'react-router-dom';

export const CitizenManagement = () => {
  const [citizens, setCitizens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Selected Citizen Complaints Modal
  const [selectedCitizen, setSelectedCitizen] = useState(null);
  const [citizenComplaints, setCitizenComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  const fetchCitizens = async () => {
    try {
      const res = await api.get('/admin/citizens');
      setCitizens(res.data?.citizens || []);
    } catch (err) {
      try {
        const res = await api.get('/users');
        const all = res.data?.users || [];
        setCitizens(all.filter((u) => String(u.role).toLowerCase() === 'citizen'));
      } catch (e) {
        console.error('Failed to fetch citizens:', e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCitizens();
  }, []);

  const handleToggleStatus = async (userId) => {
    try {
      await api.patch(`/users/${userId}/status`);
      fetchCitizens();
    } catch (err) {
      console.error(err.message);
    }
  };

  const handleViewCitizenHistory = async (citizen) => {
    setSelectedCitizen(citizen);
    setLoadingComplaints(true);
    try {
      const res = await api.get('/admin/complaints', { params: { limit: 100 } });
      const all = res.data?.complaints || [];
      const userComplaints = all.filter(
        (c) => c.createdBy && (c.createdBy._id === citizen._id || c.createdBy === citizen._id)
      );
      setCitizenComplaints(userComplaints);
    } catch (err) {
      console.error(err.message);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const filtered = citizens.filter((c) => {
    const matchesSearch =
      (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter
      ? statusFilter === 'active' ? c.isActive : !c.isActive
      : true;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">Registered Citizens</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Overview registered residents, review ticket submission history, and manage citizen account access.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid md:grid-cols-2 gap-3 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search citizen name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>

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

      {/* Citizens Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <th className="p-4">Citizen Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Registration Date</th>
                <th className="p-4">Submitted Tickets</th>
                <th className="p-4">Account Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">Loading citizen directory...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">No citizens found.</td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-bold text-gray-900 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs border border-brand-200">
                        {c.name[0]}
                      </div>
                      <div>
                        <div>{c.name}</div>
                        <div className="text-xs text-gray-500 font-mono">Citizen Account</div>
                      </div>
                    </td>

                    <td className="p-4 text-gray-700">{c.email}</td>

                    <td className="p-4 text-gray-500">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-200">
                        {c.complaintCount || 0} Tickets
                      </span>
                    </td>

                    <td className="p-4">
                      {c.isActive ? (
                        <span className="text-green-600 font-bold text-xs">● Active</span>
                      ) : (
                        <span className="text-red-600 font-bold text-xs">○ Deactivated</span>
                      )}
                    </td>

                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleViewCitizenHistory(c)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold text-xs transition-colors shadow-sm"
                      >
                        Ticket History
                      </button>

                      <button
                        onClick={() => handleToggleStatus(c._id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm ${
                          c.isActive
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                            : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                        }`}
                      >
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Citizen Complaint History Modal */}
      <Modal isOpen={!!selectedCitizen} onClose={() => setSelectedCitizen(null)} title={`Complaint History: ${selectedCitizen?.name}`}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto text-gray-900">
          {loadingComplaints ? (
            <div className="py-8 text-center text-sm text-gray-500">Loading complaint history...</div>
          ) : citizenComplaints.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500">This citizen has not submitted any complaints yet.</div>
          ) : (
            <div className="space-y-3">
              {citizenComplaints.map((c) => (
                <div key={c._id} className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{c.title}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Status: {c.status} | Category: {c.category}</p>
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
