import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { ComplaintAnalysisService } from '../services/ai/complaintAnalysisService.js';
import { NotificationService } from '../services/notification/notificationService.js';
import { Feedback } from '../models/Feedback.js';
import { logAuditAction } from '../utils/auditLogger.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadImageToCloudinary } from '../services/upload/cloudinaryService.js';
export const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category, priority, image, location } = req.body;

  if (!title || !description || !category) {
    throw new ApiError(400, 'Title, description and category are required');
  }

  const normalizedCategory = String(category).toLowerCase();
  const normalizedPriority = priority ? String(priority).toLowerCase() : 'medium';

  let imageUrl = image || '';

  // If a file was uploaded via Multer multipart form-data
  if (req.file) {
    try {
      imageUrl = await uploadImageToCloudinary(req.file.buffer);
    } catch (uploadErr) {
      console.error('Image upload service error:', uploadErr.message);
      if (uploadErr instanceof ApiError || uploadErr.statusCode) {
        throw uploadErr;
      }
      throw new ApiError(500, 'Failed to process image upload. Please try again.');
    }
  }

  // Parse location object if passed as stringified JSON in multipart form data
  let parsedLocation = location;
  if (typeof location === 'string') {
    try {
      parsedLocation = JSON.parse(location);
    } catch (e) {
      parsedLocation = {};
    }
  }

  // SECURITY REQUIREMENT: createdBy comes strictly from req.user._id.
  // Initial status MUST always be "submitted". Client cannot assign worker or department.
  const complaint = await Complaint.create({
    title: String(title).trim(),
    description: String(description).trim(),
    category: normalizedCategory,
    priority: normalizedPriority,
    status: 'submitted',
    image: imageUrl,
    location: {
      latitude: parsedLocation?.latitude ? parseFloat(parsedLocation.latitude) : 0,
      longitude: parsedLocation?.longitude ? parseFloat(parsedLocation.longitude) : 0,
      address: parsedLocation?.address ? String(parsedLocation.address).trim() : ''
    },
    createdBy: req.user._id,
    assignedTo: null,
    department: null,
    aiAnalysis: {
      status: 'pending'
    }
  });

  // Create initial status history entry
  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: 'submitted',
    changedBy: req.user._id,
    remarks: 'Complaint submitted by citizen'
  });

  // Notify Admin users of new complaint creation (non-blocking)
  NotificationService.notifyAdmins({
    type: 'complaint_created',
    title: 'New Civic Complaint',
    message: `New civic complaint "${title.trim()}" submitted and requires review.`,
    complaintId: complaint._id
  }).catch(() => {});

  // Notify creator of successful submission (non-blocking)
  NotificationService.notifyComplaintCreator(complaint._id, {
    type: 'complaint_created',
    title: 'Complaint Registered',
    message: `Your complaint "${title.trim()}" has been registered successfully.`
  }).catch(() => {});

  // Trigger AI Analysis asynchronously without blocking complaint creation response
  ComplaintAnalysisService.analyzeAndSaveComplaint(complaint._id).catch((err) => {
    console.error('[Async AI Trigger Warning]', err.message);
  });

  const populated = await Complaint.findById(complaint._id)
    .populate('createdBy', 'name email avatar phone')
    .populate('department', 'name description');

  return res.status(201).json(
    new ApiResponse(201, { complaint: populated }, 'Complaint created successfully')
  );
});

const processPaginationAndSearch = (queryObj) => {
  let page = 1;
  let limit = 10;

  if (queryObj.page !== undefined && queryObj.page !== null && queryObj.page !== '') {
    const p = Number(queryObj.page);
    if (!Number.isInteger(p) || p < 1) {
      throw new ApiError(400, 'Page parameter must be an integer greater than or equal to 1');
    }
    page = p;
  }

  if (queryObj.limit !== undefined && queryObj.limit !== null && queryObj.limit !== '') {
    const l = Number(queryObj.limit);
    if (!Number.isInteger(l) || l < 1 || l > 100) {
      throw new ApiError(400, 'Limit parameter must be an integer between 1 and 100');
    }
    limit = l;
  }

  let searchRegex = null;
  if (queryObj.search !== undefined && queryObj.search !== null && queryObj.search !== '') {
    if (typeof queryObj.search !== 'string') {
      throw new ApiError(400, 'Search parameter must be a string');
    }
    const searchStr = queryObj.search.trim().slice(0, 100);
    if (searchStr.includes('$where') || searchStr.includes('$regex')) {
      throw new ApiError(400, 'Invalid search query metacharacters');
    }
    const safeSearch = searchStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    searchRegex = new RegExp(safeSearch, 'i');
  }

  return { page, limit, searchRegex };
};

export const getMyComplaints = asyncHandler(async (req, res) => {
  const { page, limit, searchRegex } = processPaginationAndSearch(req.query);
  const skip = (page - 1) * limit;

  const query = { createdBy: req.user._id };

  if (req.query.status) {
    query.status = String(req.query.status).toLowerCase();
  }

  if (req.query.category) {
    query.category = String(req.query.category).toLowerCase();
  }

  if (req.query.priority) {
    query.priority = String(req.query.priority).toLowerCase();
  }

  if (searchRegex) {
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { 'location.address': searchRegex }
    ];
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(query)
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  const pagination = {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        complaints,
        data: complaints,
        pagination,
        total,
        page,
        pages: totalPages
      },
      'My complaints retrieved successfully'
    )
  );
});

export const getComplaintById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id)
    .populate('createdBy', 'name email avatar phone')
    .populate('assignedTo', 'name email avatar phone department')
    .populate('department', 'name description')
    .populate('aiAnalysis.suggestedDepartment', 'name code description');

  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  // IDOR & Authorization check
  const userRole = String(req.user.role || '').toLowerCase();
  const userIdStr = req.user._id.toString();
  const createdByStr = complaint.createdBy ? complaint.createdBy._id.toString() : '';
  const assignedToStr = complaint.assignedTo ? complaint.assignedTo._id.toString() : '';

  if (userRole !== 'admin') {
    if (userRole === 'citizen' && createdByStr !== userIdStr) {
      throw new ApiError(403, 'Access denied: You are not authorized to view this complaint.');
    }
    if (userRole === 'worker' && assignedToStr !== userIdStr) {
      throw new ApiError(403, 'Access denied: You are not assigned to this complaint.');
    }
  }

  const statusHistory = await ComplaintStatusHistory.find({ complaint: id })
    .populate('changedBy', 'name role')
    .sort({ createdAt: 1 })
    .lean();

  return res.status(200).json(
    new ApiResponse(200, { complaint, statusHistory }, 'Complaint details retrieved')
  );
});

export const getComplaints = asyncHandler(async (req, res) => {
  const { page, limit, searchRegex } = processPaginationAndSearch(req.query);
  const skip = (page - 1) * limit;

  const query = {};

  if (req.query.status) query.status = String(req.query.status).toLowerCase();
  if (req.query.category) query.category = String(req.query.category).toLowerCase();
  if (req.query.priority) query.priority = String(req.query.priority).toLowerCase();
  if (req.query.department) query.department = req.query.department;

  if (searchRegex) {
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { 'location.address': searchRegex }
    ];
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('department', 'name')
      .populate('aiAnalysis.suggestedDepartment', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(query)
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  const pagination = {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        complaints,
        data: complaints,
        pagination,
        total,
        page,
        pages: totalPages
      },
      'Complaints list retrieved successfully'
    )
  );
});

export const updateComplaint = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { category, priority, department, assignedTo, status, remarks } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const prevStatus = complaint.status;

  if (category) complaint.category = String(category).toLowerCase();
  if (priority) complaint.priority = String(priority).toLowerCase();
  if (department) complaint.department = department;
  if (assignedTo) complaint.assignedTo = assignedTo;
  if (status) complaint.status = String(status).toLowerCase();

  await complaint.save();

  // Create status history if status changed or remarks provided
  if (status && String(status).toLowerCase() !== prevStatus) {
    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status: String(status).toLowerCase(),
      changedBy: req.user._id,
      remarks: remarks || `Status updated by Admin to ${status}`
    });

    const humanStatus = String(status).toLowerCase().replace(/_/g, ' ');
    NotificationService.notifyComplaintCreator(complaint._id, {
      type: status === 'resolved' ? 'complaint_resolved' : 'status_changed',
      title: status === 'resolved' ? 'Complaint Resolved' : 'Complaint Status Updated',
      message: status === 'resolved'
        ? `Your complaint "${complaint.title}" has been marked as resolved. Please review the resolution.`
        : `Your complaint status has been updated to ${humanStatus}.`
    }).catch(() => {});
  }

  NotificationService.emitComplaintUpdate(complaint._id, {
    status: complaint.status,
    priority: complaint.priority,
    category: complaint.category
  });

  const updated = await Complaint.findById(id)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email')
    .populate('department', 'name');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updated }, 'Complaint updated successfully')
  );
});

export const assignWorker = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { workerId, departmentId } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  if (!workerId || !mongoose.Types.ObjectId.isValid(workerId)) {
    throw new ApiError(400, 'Valid workerId is required');
  }

  const worker = await User.findById(workerId);
  if (!worker) {
    throw new ApiError(404, 'Worker user account not found');
  }

  const workerRole = String(worker.role || '').toLowerCase();
  if (workerRole !== 'worker') {
    throw new ApiError(400, 'Assigned user must have role="worker"');
  }

  if (!worker.isActive) {
    throw new ApiError(400, 'Cannot assign an inactive worker account');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  complaint.assignedTo = worker._id;
  if (departmentId && mongoose.Types.ObjectId.isValid(departmentId)) {
    complaint.department = departmentId;
  }
  complaint.status = 'assigned';

  await complaint.save();

  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: 'assigned',
    changedBy: req.user._id,
    remarks: `Assigned to worker ${worker.name}`
  });

  // Notify assigned worker & emit complaint update
  NotificationService.notifyAssignedWorker(complaint._id, {
    type: 'complaint_assigned',
    title: 'New Complaint Assigned',
    message: `Complaint "${complaint.title}" has been assigned to you.`,
    metadata: { workerId: worker._id }
  }).catch(() => {});

  NotificationService.notifyComplaintCreator(complaint._id, {
    type: 'status_changed',
    title: 'Complaint Assigned to Worker',
    message: `Your complaint "${complaint.title}" has been assigned to field worker ${worker.name}.`
  }).catch(() => {});

  NotificationService.emitComplaintUpdate(complaint._id, {
    status: 'assigned',
    assignedTo: worker._id
  });

  const updated = await Complaint.findById(id)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email')
    .populate('department', 'name');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updated }, 'Worker assigned successfully')
  );
});

export const getAssignedComplaints = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const query = { assignedTo: req.user._id };

  if (req.query.status) {
    query.status = String(req.query.status).toLowerCase();
  }

  if (req.query.category) {
    query.category = String(req.query.category).toLowerCase();
  }

  if (req.query.priority) {
    query.priority = String(req.query.priority).toLowerCase();
  }

  if (req.query.search) {
    const searchRegex = new RegExp(String(req.query.search).trim(), 'i');
    query.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { 'location.address': searchRegex }
    ];
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(query)
      .populate('createdBy', 'name email avatar phone')
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(query)
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  const pagination = {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        complaints,
        data: complaints,
        pagination,
        total,
        page,
        pages: totalPages
      },
      'Assigned complaints retrieved'
    )
  );
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  if (!status) {
    throw new ApiError(400, 'Status is required');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  // Worker IDOR Security Check
  if (!complaint.assignedTo || complaint.assignedTo.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied: You can only update complaints assigned to you.');
  }

  const normalizedStatus = String(status).toLowerCase();
  const allowedWorkerStatuses = ['assigned', 'in_progress', 'resolved'];
  if (!allowedWorkerStatuses.includes(normalizedStatus)) {
    throw new ApiError(400, `Workers can only transition status to 'in_progress' or 'resolved'`);
  }

  complaint.status = normalizedStatus;
  await complaint.save();

  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: normalizedStatus,
    changedBy: req.user._id,
    remarks: remarks || `Status updated by worker to ${normalizedStatus}`
  });

  const humanStatus = normalizedStatus === 'in_progress' ? 'In Progress' : normalizedStatus === 'resolved' ? 'Resolved' : normalizedStatus;
  const isResolved = normalizedStatus === 'resolved';

  NotificationService.notifyComplaintCreator(complaint._id, {
    type: isResolved ? 'complaint_resolved' : 'status_changed',
    title: isResolved ? 'Complaint Resolved' : 'Complaint Status Updated',
    message: isResolved
      ? `Your complaint "${complaint.title}" has been marked as resolved. Please review the resolution.`
      : `Your complaint status has been updated to ${humanStatus}.`
  }).catch(() => {});

  NotificationService.emitComplaintUpdate(complaint._id, { status: normalizedStatus });

  return res.status(200).json(
    new ApiResponse(200, { complaint }, 'Complaint status updated successfully')
  );
});

export const verifyResolution = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { satisfied, remarks } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  // IDOR check: Citizen can verify ONLY their own complaint
  if (complaint.createdBy.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied: You can only verify resolution for your own complaint.');
  }

  const newStatus = satisfied === false ? 'in_progress' : 'closed';
  complaint.status = newStatus;
  await complaint.save();

  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: newStatus,
    changedBy: req.user._id,
    remarks: remarks || (satisfied === false ? 'Citizen rejected resolution. Reopened.' : 'Citizen verified resolution. Closed.')
  });

  const humanStatus = newStatus === 'closed' ? 'Closed' : 'Reopened';
  NotificationService.notifyAssignedWorker(complaint._id, {
    type: 'complaint_verified',
    title: 'Complaint Resolution Verified',
    message: `Citizen verified resolution for complaint "${complaint.title}". Status is now ${humanStatus}.`
  }).catch(() => {});

  NotificationService.notifyAdmins({
    type: 'complaint_verified',
    title: 'Complaint Verification',
    message: `Citizen verified resolution for complaint "${complaint.title}". Status is now ${humanStatus}.`,
    complaintId: complaint._id
  }).catch(() => {});

  NotificationService.emitComplaintUpdate(complaint._id, { status: newStatus });

  return res.status(200).json(
    new ApiResponse(200, { complaint }, 'Resolution status verified')
  );
});

// ==================== PHASE 4: AI INTELLIGENCE HANDLERS ====================

export const analyzeComplaintWithAI = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const aiAnalysis = await ComplaintAnalysisService.analyzeAndSaveComplaint(id);
  const updatedComplaint = await Complaint.findById(id)
    .populate('createdBy', 'name email avatar phone')
    .populate('assignedTo', 'name email avatar phone department')
    .populate('department', 'name description')
    .populate('aiAnalysis.suggestedDepartment', 'name code description');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updatedComplaint, aiAnalysis }, 'AI analysis completed successfully')
  );
});

export const getComplaintAIAnalysis = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id).populate('aiAnalysis.suggestedDepartment', 'name code description');
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  // IDOR Check
  const userRole = String(req.user.role || '').toLowerCase();
  const userIdStr = req.user._id.toString();
  const createdByStr = complaint.createdBy ? complaint.createdBy.toString() : '';
  const assignedToStr = complaint.assignedTo ? complaint.assignedTo.toString() : '';

  if (userRole !== 'admin') {
    if (userRole === 'citizen' && createdByStr !== userIdStr) {
      throw new ApiError(403, 'Access denied: You are not authorized to view this AI analysis.');
    }
    if (userRole === 'worker' && assignedToStr !== userIdStr) {
      throw new ApiError(403, 'Access denied: You are not assigned to this complaint.');
    }
  }

  return res.status(200).json(
    new ApiResponse(200, { aiAnalysis: complaint.aiAnalysis || null }, 'AI analysis retrieved successfully')
  );
});

export const reviewAIAnalysis = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { category, priority, severity, departmentId, applyToComplaint = true, remarks } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid complaint ID format');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  if (!complaint.aiAnalysis) {
    complaint.aiAnalysis = {};
  }

  if (category) {
    const normCat = String(category).toLowerCase();
    complaint.aiAnalysis.category = normCat;
    if (applyToComplaint) complaint.category = normCat;
  }

  if (priority) {
    const normPrio = String(priority).toLowerCase();
    complaint.aiAnalysis.priority = normPrio;
    if (applyToComplaint) complaint.priority = normPrio;
  }

  if (severity) {
    complaint.aiAnalysis.severity = String(severity).toLowerCase();
  }

  if (departmentId !== undefined) {
    if (departmentId && mongoose.Types.ObjectId.isValid(departmentId)) {
      const dept = await Department.findById(departmentId);
      if (!dept) throw new ApiError(404, 'Department not found');
      complaint.aiAnalysis.suggestedDepartment = dept._id;
      complaint.aiAnalysis.suggestedDepartmentName = dept.name;
      if (applyToComplaint) complaint.department = dept._id;
    } else if (departmentId === null || departmentId === '') {
      complaint.aiAnalysis.suggestedDepartment = null;
      complaint.aiAnalysis.suggestedDepartmentName = '';
      if (applyToComplaint) complaint.department = null;
    }
  }

  complaint.aiAnalysis.status = 'reviewed';
  complaint.aiAnalysis.analyzedAt = new Date();
  await complaint.save();

  // Log status history / audit entry
  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: complaint.status,
    changedBy: req.user._id,
    remarks: remarks || `Admin reviewed AI intelligence. Category: ${complaint.category}, Priority: ${complaint.priority}`
  });

  const updated = await Complaint.findById(id)
    .populate('createdBy', 'name email avatar phone')
    .populate('assignedTo', 'name email avatar phone department')
    .populate('department', 'name description')
    .populate('aiAnalysis.suggestedDepartment', 'name code description');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updated, aiAnalysis: updated.aiAnalysis }, 'AI analysis reviewed successfully')
  );
});

// Submit Resolution Evidence by Worker or Admin
export const submitResolutionEvidence = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { description } = req.body;

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  let imageUrl = req.body.image || '';
  if (req.file) {
    try {
      const uploadResult = await uploadImageToCloudinary(req.file.buffer);
      imageUrl = typeof uploadResult === 'string' ? uploadResult : uploadResult?.secure_url || '';
    } catch (err) {
      console.warn('[Resolution Upload Warning]', err.message);
    }
  }

  complaint.resolutionEvidence = {
    image: imageUrl,
    description: description || 'Field work completed and verified by staff.',
    resolvedAt: new Date(),
    resolvedBy: req.user._id
  };
  complaint.status = 'resolved';
  await complaint.save();

  await ComplaintStatusHistory.create({
    complaint: complaint._id,
    status: 'resolved',
    changedBy: req.user._id,
    remarks: description ? `Resolution Evidence Submitted: ${description}` : 'Field resolution evidence uploaded'
  });

  await logAuditAction({
    userId: req.user._id,
    userName: req.user.name,
    userRole: req.user.role,
    action: 'SUBMIT_RESOLUTION_EVIDENCE',
    entityType: 'Complaint',
    entityId: complaint._id,
    details: `Worker ${req.user.name} submitted resolution proof for complaint ${complaint.referenceNumber || complaint._id}`
  });

  // Send Notification to Citizen
  NotificationService.createStatusNotification(complaint, 'resolved', req.user._id).catch(() => {});

  const updated = await Complaint.findById(id)
    .populate('createdBy', 'name email avatar phone')
    .populate('assignedTo', 'name email avatar phone department')
    .populate('department', 'name description');

  return res.status(200).json(
    new ApiResponse(200, { complaint: updated }, 'Resolution evidence submitted successfully')
  );
});

// Submit Citizen Rating & Resolution Feedback
export const submitCitizenFeedback = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, satisfied = true, comments = '' } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5 stars');
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  if (complaint.createdBy.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the citizen who reported this grievance can submit feedback');
  }

  let feedbackDoc = await Feedback.findOne({ complaint: complaint._id });
  if (feedbackDoc) {
    feedbackDoc.rating = rating;
    feedbackDoc.satisfied = satisfied;
    feedbackDoc.comments = comments;
    await feedbackDoc.save();
  } else {
    feedbackDoc = await Feedback.create({
      complaint: complaint._id,
      citizen: req.user._id,
      rating,
      satisfied,
      comments
    });
  }

  if (satisfied) {
    complaint.status = 'closed';
    await complaint.save();
    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status: 'closed',
      changedBy: req.user._id,
      remarks: `Citizen verified resolution & closed ticket. Rating: ${rating}/5`
    });
  }

  await logAuditAction({
    userId: req.user._id,
    userName: req.user.name,
    userRole: 'citizen',
    action: 'SUBMIT_CITIZEN_FEEDBACK',
    entityType: 'Complaint',
    entityId: complaint._id,
    details: `Citizen submitted rating ${rating}/5 for complaint ${complaint.referenceNumber || complaint._id}`
  });

  return res.status(200).json(
    new ApiResponse(200, { feedback: feedbackDoc, status: complaint.status }, 'Feedback recorded successfully')
  );
});


