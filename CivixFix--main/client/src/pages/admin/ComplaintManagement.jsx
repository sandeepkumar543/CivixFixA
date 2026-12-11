import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, Wrench, Building2, UserCheck, ArrowRight, MapPin, Calendar, Clock, RotateCcw } from 'lucide-react';
import { complaintService } from '../../services/api';
import api from '../../services/api';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/common/Badge';
import SkeletonCard from '../../components/common/SkeletonCard';
import { Modal } from '../../components/common/Modal';
import { AIPanel } from '../../components/admin/AIPanel';

export const ComplaintManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || '');
  const [departmentFilter, setDepartmentFilter] = useState(searchParams.get('department') || '');
  const [assignmentFilter, setAssignmentFilter] = useState(searchParams.get('assigned') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'newest');

  // Update/Assign Modal
  const [selectedTask, setSelectedTask] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editWorkerId, setEditWorkerId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      // Try dedicated admin complaints endpoint
      const res = await api.get('/admin/complaints', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
          category: categoryFilter || undefined,
          priority: priorityFilter || undefined,
          department: departmentFilter || undefined,
          assigned: assignmentFilter || undefined,
          sortBy,
          limit: 200
        }
      });
      setComplaints(res.data?.complaints || res.data?.data?.complaints || []);
    } catch (err) {
      // Fallback
      try {
        const res = await complaintService.getAllComplaints({ limit: 200 });
        setComplaints(res.data?.complaints || []);
      } catch (e) {
        console.error('Error fetching complaints:', e.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkersAndDepartments = async () => {
    try {
      const dRes = await api.get('/admin/departments');
      setDepartments(dRes.data?.departments || []);
    } catch (err) {
      console.error('Failed to fetch departments:', err.message);
    }

    try {
      const wRes = await api.get('/admin/workers');
      setWorkers(wRes.data?.workers || []);
    } catch (err) {
      console.error('Failed to fetch workers:', err.message);
    }
  };

  useEffect(() => {
    fetchComplaints();
    fetchWorkersAndDepartments();
  }, [statusFilter, categoryFilter, priorityFilter, departmentFilter, assignmentFilter, sortBy]);

  // Handle Search Input Change with debounced API call or memory filter
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  const handleOpenEdit = (task) => {
    setSelectedTask(task);
    setEditStatus(task.status || 'submitted');
    setEditPriority(task.priority || 'medium');
    setEditCategory(task.category || 'road');
    setEditDepartment(task.department?._id || task.department || '');
    setEditWorkerId(task.assignedTo?._id || task.assignedTo || '');
    setRemarks('');
  };

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      // If worker or department changed
      if (
        editWorkerId !== (selectedTask.assignedTo?._id || selectedTask.assignedTo) ||
        editDepartment !== (selectedTask.department?._id || selectedTask.department)
      ) {
        await api.patch(`/admin/complaints/${selectedTask._id}/assign`, {
          workerId: editWorkerId || undefined,
          departmentId: editDepartment || undefined,
          remarks
        });
      }

      await api.patch(`/admin/complaints/${selectedTask._id}/status`, {
        status: editStatus,
        priority: editPriority,
        category: editCategory,
        remarks: remarks || `Updated by Admin`
      });

      setSelectedTask(null);
      fetchComplaints();
    } catch (err) {
      // Fallback to legacy endpoints if admin route fails
      try {
        if (editWorkerId) {
          await complaintService.assignComplaint(selectedTask._id, {
            workerId: editWorkerId,
            departmentId: editDepartment || undefined
          });
        }
        await complaintService.updateComplaint(selectedTask._id, {
          status: editStatus,
          priority: editPriority,
          category: editCategory,
          department: editDepartment || undefined,
          assignedTo: editWorkerId || undefined,
          remarks: remarks || `Updated by Admin`
        });
        setSelectedTask(null);
        fetchComplaints();
      } catch (e) {
        console.error(e.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
    setDepartmentFilter('');
    setAssignmentFilter('');
    setSortBy('newest');
    setSearchParams({});
  };

  // Filter complaints client-side as well for instantaneous response
  const filtered = complaints.filter((c) => {
    const searchLower = search.toLowerCase();
    const matchesSearch = !search
      ? true
      : (c.title || '').toLowerCase().includes(searchLower) ||
        (c.ticketId || '').toLowerCase().includes(searchLower) ||
        (c._id ? c._id.toString().includes(searchLower) : false) ||
        (c.createdBy?.name || '').toLowerCase().includes(searchLower) ||
        (c.location?.address || '').toLowerCase().includes(searchLower);

    const matchesStatus = statusFilter ? String(c.status).toLowerCase() === statusFilter.toLowerCase() : true;
    const matchesCategory = categoryFilter ? String(c.category).toLowerCase() === categoryFilter.toLowerCase() : true;
    const matchesPriority = priorityFilter ? String(c.priority).toLowerCase() === priorityFilter.toLowerCase() : true;
    const matchesDept = departmentFilter ? (c.department?._id || c.department) === departmentFilter : true;
    const matchesAssign = assignmentFilter
      ? assignmentFilter === 'assigned' ? !!c.assignedTo : !c.assignedTo
      : true;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority && matchesDept && matchesAssign;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Complaint Management (Admin)</h1>
          <p className="text-sm text-gray-500 mt-1">Review, filter, assign department workers, and control ticket status lifecycle.</p>
        </div>

        <button
          onClick={handleResetFilters}
          className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm border border-gray-200 flex items-center gap-2 self-start md:self-auto transition-colors"
        >
          <RotateCcw className="w-4 h-4" /> Reset Filters
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid md:grid-cols-4 lg:grid-cols-7 gap-3 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={handleSearchChange}
            placeholder="Search title, ID, citizen..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
          <option value="rejected">Rejected</option>
        </select>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Categories</option>
          <option value="road">Road Damage</option>
          <option value="streetlight">Street Light</option>
          <option value="garbage">Garbage</option>
          <option value="water">Water</option>
          <option value="drainage">Drainage</option>
          <option value="electricity">Electricity</option>
          <option value="public_safety">Public Safety</option>
          <option value="other">Other</option>
        </select>

        {/* Priority Filter */}
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>

        {/* Department Filter */}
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

        {/* Assigned/Unassigned Filter */}
        <select
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        >
          <option value="">All Assignments</option>
          <option value="assigned">Assigned</option>
          <option value="unassigned">Unassigned</option>
        </select>
      </div>

      {/* Sorting Bar */}
      <div className="flex items-center justify-between text-sm text-gray-500 px-2">
        <span>Showing <strong className="text-gray-900">{filtered.length}</strong> complaints</span>
        <div className="flex items-center gap-2">
          <span>Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 outline-none focus:border-brand-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest_priority">Highest Priority</option>
            <option value="recently_updated">Recently Updated</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <th className="p-4">Complaint ID & Title</th>
                <th className="p-4">Image</th>
                <th className="p-4">Category</th>
                <th className="p-4">Citizen</th>
                <th className="p-4">Department</th>
                <th className="p-4">Assigned Worker</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8">
                    <SkeletonCard count={3} />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-500">No complaints found.</td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 max-w-xs">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-mono text-brand-600 font-bold bg-brand-50 px-2 py-0.5 rounded">
                          #{c.ticketId || `CF-${c._id.toString().substring(18)}`}
                        </span>
                      </div>
                      <div className="font-bold text-gray-900 truncate">{c.title}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
                      </div>
                    </td>

                    <td className="p-4">
                      {c.image ? (
                        <img src={c.image} alt={c.title} className="w-12 h-12 rounded-lg object-cover border border-gray-200" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 text-xs">No img</div>
                      )}
                    </td>

                    <td className="p-4">
                      <CategoryBadge category={c.category} />
                    </td>

                    <td className="p-4 text-gray-700 font-medium">
                      {c.createdBy?.name || 'Citizen'}
                    </td>

                    <td className="p-4 font-medium text-gray-700">
                      {c.department?.name || 'Unassigned'}
                    </td>

                    <td className="p-4 text-gray-700 font-medium">
                      {c.assignedTo ? (
                        <span className="flex items-center gap-1 text-teal-700 bg-teal-50 px-2 py-1 rounded-md text-xs font-semibold">
                          <UserCheck className="w-3.5 h-3.5" /> {c.assignedTo.name}
                        </span>
                      ) : (
                        <span className="text-yellow-600 bg-yellow-50 px-2 py-1 rounded-md text-xs font-bold border border-yellow-200">Unassigned</span>
                      )}
                    </td>

                    <td className="p-4">
                      <PriorityBadge priority={c.priority} />
                    </td>

                    <td className="p-4">
                      <StatusBadge status={c.status} />
                    </td>

                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(c)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold text-xs shadow-sm transition-colors"
                      >
                        Manage
                      </button>

                      <Link
                        to={`/admin/complaints/${c._id}`}
                        className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm transition-colors inline-block"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage / Assign Complaint Modal */}
      <Modal isOpen={!!selectedTask} onClose={() => setSelectedTask(null)} title="Manage Complaint Ticket & Assignment">
        <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1 text-gray-900">
          {selectedTask && (
            <AIPanel
              complaint={selectedTask}
              onUpdate={(updated) => {
                setSelectedTask(updated);
                fetchComplaints();
              }}
            />
          )}

          <form onSubmit={handleSaveUpdate} className="space-y-4 pt-4 border-t border-gray-200">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Status Workflow</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Priority</label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                >
                  <option value="road">Road Damage</option>
                  <option value="streetlight">Streetlight</option>
                  <option value="garbage">Garbage</option>
                  <option value="water">Water</option>
                  <option value="drainage">Drainage</option>
                  <option value="electricity">Electricity</option>
                  <option value="public_safety">Public Safety</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Department</label>
              <select
                value={editDepartment}
                onChange={(e) => setEditDepartment(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              >
                <option value="">Select Department...</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Field Worker</label>
              <select
                value={editWorkerId}
                onChange={(e) => setEditWorkerId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              >
                <option value="">Select Worker...</option>
                {workers
                  .filter((w) => !editDepartment || (w.department?._id || w.department) === editDepartment)
                  .map((w) => (
                    <option key={w._id} value={w._id}>{w.name} ({w.email})</option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Admin Remarks / Audit Note</label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Reason for assignment / status change..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md transition-colors"
            >
              {submitting ? 'Saving Changes...' : 'Confirm & Save Changes'}
            </button>
          </form>
        </div>
      </Modal>
    </div>
  );
};
