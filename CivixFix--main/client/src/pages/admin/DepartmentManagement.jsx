import React, { useState, useEffect } from 'react';
import { Building2, Plus, Phone, Wrench, Shield, CheckCircle2, Clock, Users, FileText } from 'lucide-react';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';

export const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      // Try dedicated admin endpoint for full department metrics
      const res = await api.get('/admin/departments');
      setDepartments(res.data?.departments || []);
    } catch (err) {
      try {
        const res = await api.get('/departments');
        setDepartments(res.data?.departments || []);
      } catch (e) {
        console.error('Failed to fetch departments:', e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/departments', { name, code, description, contactPhone });
      setShowModal(false);
      setName('');
      setCode('');
      setDescription('');
      setContactPhone('');
      fetchDepartments();
    } catch (err) {
      console.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-gray-900">Department Management</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Configure municipal service departments, emergency contacts, staff capacity, and ticket breakdown.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Department
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-sm text-gray-500">Loading department statistics...</div>
        ) : departments.length === 0 ? (
          <div className="col-span-full py-12 text-center text-sm text-gray-500">No departments configured yet.</div>
        ) : (
          departments.map((d) => (
            <div key={d._id} className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-brand-50 text-brand-700 border border-brand-200">
                  {d.code}
                </span>
                <span className="text-[11px] font-semibold text-green-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Active
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900">{d.name}</h3>
                <p className="text-sm text-gray-500 leading-relaxed mt-1">{d.description || 'Municipal service department.'}</p>
              </div>

              {/* Department Statistics Grid */}
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block flex items-center gap-1 font-semibold">
                    <FileText className="w-3.5 h-3.5 text-blue-500" /> Total Tickets
                  </span>
                  <span className="font-extrabold text-gray-900 text-base">{d.totalComplaints ?? 0}</span>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block flex items-center gap-1 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-yellow-500" /> Pending
                  </span>
                  <span className="font-extrabold text-yellow-600 text-base">{d.pendingComplaints ?? 0}</span>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> Resolved
                  </span>
                  <span className="font-extrabold text-green-600 text-base">{d.resolvedComplaints ?? 0}</span>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-[10px] text-gray-500 block flex items-center gap-1 font-semibold">
                    <Users className="w-3.5 h-3.5 text-teal-500" /> Staff Workers
                  </span>
                  <span className="font-extrabold text-teal-600 text-base">{d.assignedWorkersCount ?? 0}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <Phone className="w-4 h-4 text-gray-400" /> {d.contactPhone || 'N/A'}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Department Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Municipal Service Department">
        <form onSubmit={handleCreateDepartment} className="space-y-4 text-gray-900">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Department Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sanitation & Waste Management"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Unique Code (Uppercase) *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. SAN"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Contact Phone</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+1-800-555-WASTE"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Responsibilities and scope..."
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md transition-colors"
          >
            {submitting ? 'Creating...' : 'Create Department'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
