import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { logAuditAction } from '../utils/auditLogger.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { emitToAdminRoom, emitToUser, emitToComplaintRoom } from '../config/socket.js';

// 1. Get Admin Dashboard Real-Time Statistics
export const getAdminDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();

  const [
    totalComplaints,
    pendingComplaints,
    assignedComplaints,
    inProgressComplaints,
    resolvedComplaints,
    rejectedComplaints,
    totalCitizens,
    totalWorkers,
    activeWorkers,
    overdueComplaints,
    escalatedComplaints,
    recentComplaints
  ] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: { $in: ['submitted', 'under_review', 'SUBMITTED'] } }),
    Complaint.countDocuments({ status: { $in: ['assigned'] } }),
    Complaint.countDocuments({ status: { $in: ['in_progress', 'IN_PROGRESS'] } }),
    Complaint.countDocuments({ status: { $in: ['resolved', 'closed', 'RESOLVED_PENDING_VERIFICATION', 'CLOSED'] } }),
    Complaint.countDocuments({ status: { $in: ['rejected', 'REJECTED'] } }),
    User.countDocuments({ role: { $in: ['citizen', 'CITIZEN'] } }),
    User.countDocuments({ role: { $in: ['worker', 'WORKER'] } }),
    User.countDocuments({ role: { $in: ['worker', 'WORKER'] }, isActive: true }),
    // SLA Overdue: slaDueDate < now AND not resolved/closed
    Complaint.countDocuments({
      slaDueDate: { $lt: now },
      status: { $nin: ['resolved', 'closed', 'RESOLVED_PENDING_VERIFICATION', 'CLOSED', 'rejected', 'REJECTED'] }
    }),
    // Escalated complaints
    Complaint.countDocuments({ isEscalated: true }),
    Complaint.find()
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email role')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()
  ]);

  const stats = {
    totalComplaints,
    pendingComplaints,
    assignedComplaints,
    inProgressComplaints,
    resolvedComplaints,
    rejectedComplaints,
    totalCitizens,
    totalWorkers,
    activeWorkers,
    overdueComplaints,
    escalatedComplaints,
    recentComplaints: recentComplaints.map((c) => ({
      _id: c._id,
      referenceNumber: c.referenceNumber,
      ticketId: c.referenceNumber || c.ticketId || `CF-${c._id.toString().substring(18)}`,
      title: c.title,
      category: c.category,
      priority: c.priority,
      status: c.status,
      citizen: c.createdBy ? c.createdBy.name : 'Citizen',
      assignedWorker: c.assignedTo ? c.assignedTo.name : 'Unassigned',
      department: c.department ? c.department.name : 'Unassigned',
      createdAt: c.createdAt
    }))
  };

  return res.status(200).json(
    new ApiResponse(200, stats, 'Admin dashboard statistics retrieved successfully')
  );
});

// 2. Get All Complaints with Search, Filtering, and Sorting
export const getAdminComplaints = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    category,
    priority,
    department,
    assigned,
    startDate,
    endDate,
    sortBy = 'newest',
    page = 1,
    limit = 100
  } = req.query;

  const query = {};

  // Status filter
  if (status) {
    query.status = String(status).toLowerCase();
  }

  // Category filter
  if (category) {
    query.category = String(category).toLowerCase();
  }

  // Priority filter
  if (priority) {
    query.priority = String(priority).toLowerCase();
  }

  // Department filter
  if (department && mongoose.Types.ObjectId.isValid(department)) {
    query.department = department;
  }

  // Assigned/Unassigned filter
  if (assigned === 'assigned') {
    query.assignedTo = { $ne: null };
  } else if (assigned === 'unassigned') {
    query.assignedTo = null;
  }

  // Date range filter
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  // Search by title or ticket ID substring
  if (search) {
    const searchRegex = new RegExp(search, 'i');
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { 'location.address': searchRegex }
    ];
  }

  // Sorting
  let sort = { createdAt: -1 };
  if (sortBy === 'oldest') {
    sort = { createdAt: 1 };
  } else if (sortBy === 'highest_priority') {
    sort = { priority: -1, createdAt: -1 };
  } else if (sortBy === 'recently_updated') {
    sort = { updatedAt: -1 };
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 100;
  const skip = (pageNum - 1) * limitNum;

  let complaints = await Complaint.find(query)
    .populate('createdBy', 'name email phone')
    .populate('assignedTo', 'name email role department')
    .populate('department', 'name code')
    .sort(sort)
    .skip(skip)
    .limit(limitNum)
    .lean();

  // If search matches citizen name, filter in memory or include in search query
  if (search) {
    const searchLower = search.toLowerCase();
    complaints = complaints.filter((c) => {
      const matchesMain =
        (c.title || '').toLowerCase().includes(searchLower) ||
        (c.ticketId || '').toLowerCase().includes(searchLower) ||
        (c._id ? c._id.toString().includes(searchLower) : false) ||
        (c.createdBy && (c.createdBy.name || '').toLowerCase().includes(searchLower));
      return matchesMain;
    });
  }

  const total = await Complaint.countDocuments(query);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        complaints,
        pagination: {
          total,
          page: pageNum,
          pages: Math.ceil(total / limitNum)
        }
      },
      'Admin complaints retrieved successfully'
    )
  );
});

// 3. Get Single Complaint Details for Admin
export const getAdminComplaintById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID');
  }

  const complaint = await Complaint.findById(id)
    .populate('createdBy', 'name email phone createdAt')
    .populate('assignedTo', 'name email phone role department')
    .populate('department', 'name code description contactPhone')
    .lean();

  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const statusHistory = await ComplaintStatusHistory.find({ complaint: id })
    .populate('changedBy', 'name email role')
    .sort({ createdAt: 1 })
    .lean();

  return res.status(200).json(
    new ApiResponse(200, { complaint, statusHistory }, 'Complaint details retrieved')
  );
});

// 4. Assign Worker & Department to Complaint
export const assignAdminComplaint = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { workerId, departmentId, remarks } = req.body;

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  let worker = null;
  if (workerId) {
    worker = await User.findById(workerId);
    if (!worker || String(worker.role).toLowerCase() !== 'worker') {
      throw new ApiError(400, 'Invalid worker ID selected');
    }
  }

  let deptId = departmentId;
  if (!deptId && worker && worker.department) {
    deptId = worker.department;
  }

  if (deptId) {
    const dept = await Department.findById(deptId);
    if (!dept) {
      throw new ApiError(400, 'Invalid department ID selected');
    }
    complaint.department = dept._id;
  }

  if (worker) {
    complaint.assignedTo = worker._id;
  }

  // Update status from submitted -> assigned if applicable
  if (complaint.status === 'submitted' || complaint.status === 'under_review') {
    complaint.status = 'assigned';
  }

  await complaint.save();

  // Create Status History Audit log
  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: complaint.status,
    changedBy: req.user._id,
    remarks: remarks || `Assigned to worker ${worker ? worker.name : 'Staff'} by Admin`
  });

  // Notify Worker
  if (worker) {
    const workerNotif = await Notification.create({
      recipient: worker._id,
      type: 'complaint_assigned',
      title: 'New Complaint Assigned',
      message: `You have been assigned to complaint: ${complaint.title}`,
      complaint: complaint._id
    });
    emitToUser(worker._id, 'notification:new', {
      _id: workerNotif._id,
      id: workerNotif._id,
      type: 'complaint_assigned',
      title: 'New Complaint Assigned',
      message: `You have been assigned to complaint: ${complaint.title}`,
      complaintId: complaint._id,
      isRead: false,
      createdAt: workerNotif.createdAt
    });
  }

  // Notify Citizen
  const citizenNotif = await Notification.create({
    recipient: complaint.createdBy,
    type: 'complaint_assigned',
    title: 'Complaint Assigned to Field Staff',
    message: `Your complaint "${complaint.title}" has been assigned to our municipal department.`,
    complaint: complaint._id
  });
  emitToUser(complaint.createdBy, 'notification:new', {
    _id: citizenNotif._id,
    id: citizenNotif._id,
    type: 'complaint_assigned',
    title: 'Complaint Assigned to Field Staff',
    message: `Your complaint "${complaint.title}" has been assigned to our municipal department.`,
    complaintId: complaint._id,
    isRead: false,
    createdAt: citizenNotif.createdAt
  });

  emitToComplaintRoom(complaint._id, 'complaint:updated', { complaintId: complaint._id, status: complaint.status });
  emitToAdminRoom('complaint_updated', { complaintId: complaint._id });

  const updatedComplaint = await Complaint.findById(id)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email role')
    .populate('department', 'name code');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updatedComplaint }, 'Complaint assigned successfully')
  );
});

// 5. Update Complaint Status by Admin
export const updateAdminComplaintStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks, priority, category } = req.body;

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const oldStatus = complaint.status;
  if (status) complaint.status = String(status).toLowerCase();
  if (priority) complaint.priority = String(priority).toLowerCase();
  if (category) complaint.category = String(category).toLowerCase();

  await complaint.save();

  // Log status history
  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: complaint.status,
    changedBy: req.user._id,
    remarks: remarks || `Status changed from ${oldStatus} to ${complaint.status} by Admin`
  });

  // Notify Citizen
  const statusNotif = await Notification.create({
    recipient: complaint.createdBy,
    type: complaint.status === 'resolved' ? 'complaint_resolved' : 'status_changed',
    title: `Complaint Status: ${complaint.status.toUpperCase()}`,
    message: `Your complaint "${complaint.title}" status changed to ${complaint.status}.`,
    complaint: complaint._id
  });
  emitToUser(complaint.createdBy, 'notification:new', {
    _id: statusNotif._id,
    id: statusNotif._id,
    type: statusNotif.type,
    title: statusNotif.title,
    message: statusNotif.message,
    complaintId: complaint._id,
    isRead: false,
    createdAt: statusNotif.createdAt
  });

  // Notify Worker if assigned
  if (complaint.assignedTo) {
    emitToUser(complaint.assignedTo, 'notification:new', {
      type: 'status_changed',
      title: `Complaint Status Updated`,
      message: `Complaint "${complaint.title}" status updated to ${complaint.status}.`,
      complaintId: complaint._id,
      createdAt: new Date()
    });
  }

  emitToComplaintRoom(complaint._id, 'complaint:updated', { complaintId: complaint._id, status: complaint.status });
  emitToAdminRoom('complaint_updated', { complaintId: complaint._id });

  const updated = await Complaint.findById(id)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email role')
    .populate('department', 'name code');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updated }, 'Complaint status updated successfully')
  );
});

// 6. Get All Workers with Assigned/Resolved Complaint Breakdown
export const getAdminWorkers = asyncHandler(async (req, res) => {
  const { search, department, status } = req.query;
  const userQuery = { role: { $in: ['worker', 'WORKER'] } };

  if (status === 'active') userQuery.isActive = true;
  if (status === 'inactive') userQuery.isActive = false;
  if (department && mongoose.Types.ObjectId.isValid(department)) {
    userQuery.department = department;
  }

  if (search) {
    const searchRegex = new RegExp(search, 'i');
    userQuery.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  const workers = await User.find(userQuery)
    .select('-password')
    .populate('department', 'name code')
    .sort({ createdAt: -1 })
    .lean();

  const workerIds = workers.map((w) => w._id);
  const complaintCounts = await Complaint.aggregate([
    { $match: { assignedTo: { $in: workerIds } } },
    {
      $group: {
        _id: '$assignedTo',
        totalAssigned: { $sum: 1 },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
        },
        resolved: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        }
      }
    }
  ]);

  const countMap = {};
  complaintCounts.forEach((c) => {
    countMap[c._id.toString()] = c;
  });

  const workerList = workers.map((w) => {
    const stats = countMap[w._id.toString()] || { totalAssigned: 0, inProgress: 0, resolved: 0 };
    return {
      ...w,
      assignedComplaints: stats.totalAssigned,
      inProgressComplaints: stats.inProgress,
      resolvedComplaints: stats.resolved
    };
  });

  return res.status(200).json(
    new ApiResponse(200, { workers: workerList }, 'Worker list retrieved successfully')
  );
});

// 7. Get All Citizens with Submitted Complaint Breakdown
export const getAdminCitizens = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const userQuery = { role: { $in: ['citizen', 'CITIZEN'] } };

  if (status === 'active') userQuery.isActive = true;
  if (status === 'inactive') userQuery.isActive = false;

  if (search) {
    const searchRegex = new RegExp(search, 'i');
    userQuery.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  const citizens = await User.find(userQuery)
    .select('-password')
    .sort({ createdAt: -1 })
    .lean();

  const citizenIds = citizens.map((c) => c._id);
  const complaintCounts = await Complaint.aggregate([
    { $match: { createdBy: { $in: citizenIds } } },
    { $group: { _id: '$createdBy', totalComplaints: { $sum: 1 } } }
  ]);

  const countMap = {};
  complaintCounts.forEach((c) => {
    countMap[c._id.toString()] = c.totalComplaints;
  });

  const citizenList = citizens.map((c) => ({
    ...c,
    complaintCount: countMap[c._id.toString()] || 0
  }));

  return res.status(200).json(
    new ApiResponse(200, { citizens: citizenList }, 'Citizen list retrieved successfully')
  );
});

// 8. Get Departments with Complaint Breakdown
export const getAdminDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 }).lean();

  const deptCounts = await Complaint.aggregate([
    {
      $group: {
        _id: '$department',
        total: { $sum: 1 },
        pending: {
          $sum: { $cond: [{ $in: ['$status', ['submitted', 'under_review']] }, 1, 0] }
        },
        inProgress: {
          $sum: { $cond: [{ $in: ['$status', ['assigned', 'in_progress']] }, 1, 0] }
        },
        resolved: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        }
      }
    }
  ]);

  const workerCounts = await User.aggregate([
    { $match: { role: { $in: ['worker', 'WORKER'] }, department: { $ne: null } } },
    { $group: { _id: '$department', workerCount: { $sum: 1 } } }
  ]);

  const countMap = {};
  deptCounts.forEach((dc) => {
    if (dc._id) countMap[dc._id.toString()] = dc;
  });

  const workerMap = {};
  workerCounts.forEach((wc) => {
    if (wc._id) workerMap[wc._id.toString()] = wc.workerCount;
  });

  const departmentList = departments.map((d) => {
    const stats = countMap[d._id.toString()] || { total: 0, pending: 0, inProgress: 0, resolved: 0 };
    return {
      ...d,
      totalComplaints: stats.total,
      pendingComplaints: stats.pending,
      inProgressComplaints: stats.inProgress,
      resolvedComplaints: stats.resolved,
      assignedWorkersCount: workerMap[d._id.toString()] || 0
    };
  });

  return res.status(200).json(
    new ApiResponse(200, { departments: departmentList }, 'Admin departments retrieved successfully')
  );
});

// 9. Get Admin Notifications
export const getAdminNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate('complaint', 'title category priority status')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return res.status(200).json(
    new ApiResponse(200, { notifications }, 'Admin notifications retrieved successfully')
  );
});

// 10. Get Admin System Audit Logs
export const getAdminAuditLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, action, entityType } = req.query;

  const query = {};
  if (action) query.action = action;
  if (entityType) query.entityType = entityType;

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 50;
  const skip = (pageNum - 1) * limitNum;

  const auditLogs = await AuditLog.find(query)
    .populate('userId', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum)
    .lean();

  const total = await AuditLog.countDocuments(query);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        auditLogs,
        pagination: {
          total,
          page: pageNum,
          pages: Math.ceil(total / limitNum)
        }
      },
      'Admin system audit logs retrieved successfully'
    )
  );
});

