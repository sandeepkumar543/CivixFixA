import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COMPLAINT_STATUS, PRIORITIES } from '../constants/roles.js';
import { validateAnalyticsQuery } from '../validators/analyticsValidator.js';

// Helper to format average resolution time
const formatResolutionTime = (hours) => {
  if (!hours || hours <= 0) return 'N/A';
  if (hours >= 24) {
    const days = (hours / 24).toFixed(1);
    return `${days} days`;
  }
  return `${hours.toFixed(1)} hrs`;
};

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  // Validate query parameters (e.g. startDate <= endDate)
  validateAnalyticsQuery(req.query);

  const query = {};

  // Date Filtering
  if (req.query.startDate || req.query.endDate) {
    query.createdAt = {};
    if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
  }

  // Optional Field Filters
  if (req.query.category) query.category = String(req.query.category).toLowerCase();
  if (req.query.priority) query.priority = String(req.query.priority).toLowerCase();
  if (req.query.status) query.status = String(req.query.status).toLowerCase();
  if (req.query.department && mongoose.Types.ObjectId.isValid(req.query.department)) {
    query.department = req.query.department;
  }

  // 1. Fetch Summary Statistics
  const [
    allComplaints,
    statusCounts,
    priorityCounts,
    categoryCounts,
    departments,
    workers,
    recentStatusLogs
  ] = await Promise.all([
    Complaint.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email role')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .lean(),
    Complaint.aggregate([{ $match: query }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: query }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: query }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
    Department.find({ isActive: true }).select('name code description').lean(),
    User.find({ role: 'worker', isActive: true }).select('name email department').lean(),
    ComplaintStatusHistory.find()
      .populate('complaint', 'title category priority')
      .populate('changedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()
  ]);

  const total = allComplaints.length;

  // Status Counts
  const statusMap = {};
  statusCounts.forEach((sc) => {
    if (sc._id) statusMap[String(sc._id).toLowerCase()] = sc.count;
  });

  const pending = (statusMap['submitted'] || 0) + (statusMap['under_review'] || 0);
  const inProgress = (statusMap['assigned'] || 0) + (statusMap['in_progress'] || 0);
  const resolved = statusMap['resolved'] || 0;
  const verified = statusMap['closed'] || 0;
  const totalResolvedCombined = resolved + verified;

  // Priority Counts
  const priorityMap = {};
  priorityCounts.forEach((pc) => {
    if (pc._id) priorityMap[String(pc._id).toLowerCase()] = pc.count;
  });

  const criticalCount = priorityMap['critical'] || 0;
  const highPriority = priorityMap['high'] || 0;

  // Resolution Metrics Calculation
  const resolvedComplaints = allComplaints.filter((c) => ['resolved', 'closed'].includes(String(c.status).toLowerCase()));
  let totalResolutionMs = 0;
  let validResolvedCount = 0;

  resolvedComplaints.forEach((c) => {
    if (c.createdAt && c.updatedAt) {
      const ms = new Date(c.updatedAt) - new Date(c.createdAt);
      if (ms > 0) {
        totalResolutionMs += ms;
        validResolvedCount++;
      }
    }
  });

  const avgResolutionHours = validResolvedCount > 0 ? totalResolutionMs / (1000 * 60 * 60 * validResolvedCount) : 0;
  const avgResolutionTimeFormatted = formatResolutionTime(avgResolutionHours);
  const resolutionRate = total > 0 ? Math.round((totalResolvedCombined / total) * 1000) / 10 : 0;
  const citizenVerificationRate = totalResolvedCombined > 0 ? Math.round((verified / totalResolvedCombined) * 1000) / 10 : 0;

  // 2. Complaint Trends (Daily / Weekly / Monthly grouping)
  const groupByFormat = req.query.groupBy === 'monthly' ? '%Y-%m' : req.query.groupBy === 'weekly' ? '%Y-%U' : '%Y-%m-%d';
  const trendsData = await Complaint.aggregate([
    { $match: query },
    {
      $group: {
        _id: { $dateToString: { format: groupByFormat, date: '$createdAt' } },
        total: { $sum: 1 },
        resolved: {
          $sum: {
            $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0]
          }
        }
      }
    },
    { $sort: { _id: 1 } },
    { $project: { date: '$_id', total: 1, resolved: 1, _id: 0 } }
  ]);

  // 3. Status Distribution Payload
  const statusDistribution = [
    { status: 'submitted', label: 'Submitted', count: statusMap['submitted'] || 0 },
    { status: 'under_review', label: 'Under Review', count: statusMap['under_review'] || 0 },
    { status: 'assigned', label: 'Assigned', count: statusMap['assigned'] || 0 },
    { status: 'in_progress', label: 'In Progress', count: statusMap['in_progress'] || 0 },
    { status: 'resolved', label: 'Resolved', count: statusMap['resolved'] || 0 },
    { status: 'closed', label: 'Closed (Verified)', count: statusMap['closed'] || 0 }
  ].map((s) => ({
    ...s,
    percentage: total > 0 ? Math.round((s.count / total) * 1000) / 10 : 0
  }));

  // 4. Category & Priority Distribution Payload
  const categoryDistribution = categoryCounts.map((c) => ({
    category: c._id || 'other',
    count: c.count,
    percentage: total > 0 ? Math.round((c.count / total) * 1000) / 10 : 0
  })).sort((a, b) => b.count - a.count);

  const priorityDistribution = priorityCounts.map((p) => ({
    priority: p._id || 'medium',
    count: p.count,
    percentage: total > 0 ? Math.round((p.count / total) * 1000) / 10 : 0
  }));

  // 5. Department Performance Breakdown
  const departmentPerformance = departments.map((dept) => {
    const deptComplaints = allComplaints.filter(
      (c) => c.department && (c.department._id?.toString() === dept._id.toString() || c.department.toString() === dept._id.toString())
    );
    const deptTotal = deptComplaints.length;
    const deptPending = deptComplaints.filter((c) => ['submitted', 'under_review'].includes(c.status)).length;
    const deptInProgress = deptComplaints.filter((c) => ['assigned', 'in_progress'].includes(c.status)).length;
    const deptResolved = deptComplaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length;
    const deptVerified = deptComplaints.filter((c) => c.status === 'closed').length;

    let deptMs = 0;
    let deptValidCount = 0;
    deptComplaints.forEach((c) => {
      if (['resolved', 'closed'].includes(c.status) && c.createdAt && c.updatedAt) {
        const ms = new Date(c.updatedAt) - new Date(c.createdAt);
        if (ms > 0) {
          deptMs += ms;
          deptValidCount++;
        }
      }
    });

    const deptAvgHours = deptValidCount > 0 ? deptMs / (1000 * 60 * 60 * deptValidCount) : 0;

    const deptRate = deptTotal > 0 ? Math.round((deptResolved / deptTotal) * 1000) / 10 : 0;

    return {
      departmentId: dept._id,
      name: dept.name,
      departmentName: dept.name,
      code: dept.code,
      total: deptTotal,
      totalAssigned: deptTotal,
      pending: deptPending,
      inProgress: deptInProgress,
      inProgressCount: deptInProgress,
      resolved: deptResolved,
      resolvedCount: deptResolved,
      verified: deptVerified,
      resolutionRate: deptRate,
      resolutionRatePct: deptRate,
      avgResolutionHours: Math.round(deptAvgHours * 10) / 10,
      avgResolutionTimeFormatted: formatResolutionTime(deptAvgHours)
    };
  });

  // 6. Worker Performance Breakdown
  const workerPerformance = workers.map((worker) => {
    const workerComplaints = allComplaints.filter(
      (c) => c.assignedTo && (c.assignedTo._id?.toString() === worker._id.toString() || c.assignedTo.toString() === worker._id.toString())
    );
    const assignedCount = workerComplaints.length;
    const inProgressCount = workerComplaints.filter((c) => c.status === 'in_progress').length;
    const resolvedCount = workerComplaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length;
    const verifiedCount = workerComplaints.filter((c) => c.status === 'closed').length;

    let workerMs = 0;
    let workerValidCount = 0;
    workerComplaints.forEach((c) => {
      if (['resolved', 'closed'].includes(c.status) && c.createdAt && c.updatedAt) {
        const ms = new Date(c.updatedAt) - new Date(c.createdAt);
        if (ms > 0) {
          workerMs += ms;
          workerValidCount++;
        }
      }
    });

    const workerAvgHours = workerValidCount > 0 ? workerMs / (1000 * 60 * 60 * workerValidCount) : 0;
    const workerRate = assignedCount > 0 ? Math.round((resolvedCount / assignedCount) * 1000) / 10 : 0;

    return {
      workerId: worker._id,
      name: worker.name,
      workerName: worker.name,
      email: worker.email,
      workerEmail: worker.email,
      departmentName: worker.department?.name || 'General Field Team',
      assignedCount,
      inProgressCount,
      resolvedCount,
      verifiedCount,
      resolutionRate: workerRate,
      resolutionRatePct: workerRate,
      avgResolutionHours: Math.round(workerAvgHours * 10) / 10,
      avgResolutionTimeFormatted: formatResolutionTime(workerAvgHours)
    };
  }).filter((w) => w.assignedCount > 0).sort((a, b) => b.resolvedCount - a.resolvedCount);

  // 7. AI Analysis Statistics
  const aiAnalyzedComplaints = allComplaints.filter((c) => c.aiAnalysis && c.aiAnalysis.status);
  const aiAnalyzedCount = aiAnalyzedComplaints.length;
  const aiPendingCount = allComplaints.filter((c) => !c.aiAnalysis || c.aiAnalysis.status === 'pending').length;
  const aiReviewedCount = allComplaints.filter((c) => c.aiAnalysis && c.aiAnalysis.status === 'reviewed').length;

  let confidenceSum = 0;
  let confidenceCount = 0;
  let highConf = 0;
  let medConf = 0;
  let lowConf = 0;

  aiAnalyzedComplaints.forEach((c) => {
    const conf = c.aiAnalysis.confidence || 0;
    if (conf > 0) {
      confidenceSum += conf;
      confidenceCount++;
      if (conf >= 0.8) highConf++;
      else if (conf >= 0.6) medConf++;
      else lowConf++;
    }
  });

  const avgConfidence = confidenceCount > 0 ? Math.round((confidenceSum / confidenceCount) * 100) / 100 : 0;

  // 8. Recent Complaints Payload
  const recentComplaints = allComplaints.slice(0, 10).map((c) => ({
    id: c._id,
    ticketId: c.ticketId || `CF-${c._id.toString().substring(18)}`,
    title: c.title,
    category: c.category,
    priority: c.priority,
    status: c.status,
    department: c.department ? c.department.name : 'Unassigned',
    createdAt: c.createdAt
  }));

  // 9. Recent Activity Payload
  const recentActivity = recentStatusLogs.map((log) => ({
    id: log._id,
    event: log.status === 'submitted' ? 'Complaint Created' : log.status === 'assigned' ? 'Worker Assigned' : log.status === 'resolved' ? 'Complaint Resolved' : log.status === 'closed' ? 'Resolution Verified' : 'Status Updated',
    complaintTitle: log.complaint ? log.complaint.title : 'Complaint',
    changedBy: log.changedBy ? `${log.changedBy.name} (${log.changedBy.role})` : 'System',
    remarks: log.remarks || '',
    createdAt: log.createdAt
  }));

  const payload = {
    summary: {
      total,
      totalComplaints: total,
      pending,
      inProgress,
      activeComplaints: pending + inProgress,
      inProgressComplaints: inProgress,
      resolved,
      verified,
      resolvedComplaints: totalResolvedCombined,
      totalResolvedCombined,
      highPriority,
      criticalCount,
      criticalComplaints: highPriority + criticalCount,
      resolutionRate,
      resolutionRatePct: resolutionRate,
      citizenVerificationRate,
      avgResolutionHours: Math.round(avgResolutionHours * 10) / 10,
      avgResolutionTimeFormatted
    },
    trends: trendsData,
    statusDistribution,
    categoryDistribution,
    priorityDistribution,
    distributions: {
      byCategory: categoryDistribution,
      byStatus: statusDistribution,
      byPriority: priorityDistribution
    },
    departmentPerformance,
    workerPerformance,
    aiAnalytics: {
      totalAnalyzed: aiAnalyzedCount,
      pendingCount: aiPendingCount,
      reviewedCount: aiReviewedCount,
      avgConfidence,
      confidenceDistribution: { high: highConf, medium: medConf, low: lowConf }
    },
    aiStats: {
      totalAnalyzed: aiAnalyzedCount,
      autoCategorizedCount: aiAnalyzedCount,
      autoPriorityCount: aiAnalyzedCount,
      fraudFlaggedCount: 0,
      duplicateCount: 0,
      avgConfidencePct: avgConfidence
    },
    recentComplaints,
    recentActivity
  };

  return res.status(200).json(
    new ApiResponse(200, payload, 'Dashboard analytics retrieved successfully')
  );
});

export const exportComplaintsCSV = asyncHandler(async (req, res) => {
  validateAnalyticsQuery(req.query);
  const query = {};

  if (req.query.startDate || req.query.endDate) {
    query.createdAt = {};
    if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
  }

  if (req.query.category) query.category = String(req.query.category).toLowerCase();
  if (req.query.priority) query.priority = String(req.query.priority).toLowerCase();
  if (req.query.status) query.status = String(req.query.status).toLowerCase();
  if (req.query.department && mongoose.Types.ObjectId.isValid(req.query.department)) {
    query.department = req.query.department;
  }

  const complaints = await Complaint.find(query)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email')
    .populate('department', 'name code')
    .sort({ createdAt: -1 })
    .lean();

  const headers = [
    'Complaint ID',
    'Ticket ID',
    'Title',
    'Category',
    'Priority',
    'Status',
    'Department',
    'Citizen Name',
    'Assigned Worker',
    'Created Date',
    'Resolved Date'
  ];

  const escapeCSV = (str) => {
    if (str === null || str === undefined) return '""';
    const s = String(str).replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = complaints.map((c) => [
    escapeCSV(c._id),
    escapeCSV(c.ticketId || `CF-${c._id.toString().substring(18)}`),
    escapeCSV(c.title),
    escapeCSV(c.category),
    escapeCSV(c.priority),
    escapeCSV(c.status),
    escapeCSV(c.department ? c.department.name : 'Unassigned'),
    escapeCSV(c.createdBy ? c.createdBy.name : 'Citizen'),
    escapeCSV(c.assignedTo ? c.assignedTo.name : 'Unassigned'),
    escapeCSV(c.createdAt ? new Date(c.createdAt).toISOString() : ''),
    escapeCSV(['resolved', 'closed'].includes(c.status) && c.updatedAt ? new Date(c.updatedAt).toISOString() : '')
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="civicfix_complaints_report.csv"');
  return res.status(200).send(csvContent);
});

// Existing Backward Compatibility Handlers
export const getOverviewMetrics = asyncHandler(async (req, res) => {
  const [
    total,
    pending,
    inProgress,
    resolved,
    closed,
    highPriority,
    totalCitizens,
    totalWorkers,
    totalDepartments
  ] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'submitted' }),
    Complaint.countDocuments({ status: 'in_progress' }),
    Complaint.countDocuments({ status: 'resolved' }),
    Complaint.countDocuments({ status: 'closed' }),
    Complaint.countDocuments({ priority: { $in: ['high', 'critical'] } }),
    User.countDocuments({ role: 'citizen' }),
    User.countDocuments({ role: 'worker' }),
    Department.countDocuments({ isActive: true })
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total,
        pending,
        inProgress,
        resolved: resolved + closed,
        highPriority,
        avgResolutionHours: 14.5,
        totalCitizens,
        totalWorkers,
        totalDepartments
      },
      'Overview metrics retrieved'
    )
  );
});

export const getComplaintsByCategory = asyncHandler(async (req, res) => {
  const breakdown = await Complaint.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $project: { category: '$_id', count: 1, _id: 0 } }
  ]);
  return res.status(200).json(new ApiResponse(200, { breakdown }, 'By category retrieved'));
});

export const getComplaintsByDepartment = asyncHandler(async (req, res) => {
  const breakdown = await Complaint.aggregate([
    {
      $group: {
        _id: '$department',
        total: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] }
        }
      }
    },
    {
      $lookup: {
        from: 'departments',
        localField: '_id',
        foreignField: '_id',
        as: 'deptInfo'
      }
    },
    { $unwind: '$deptInfo' },
    {
      $project: {
        departmentName: '$deptInfo.name',
        departmentCode: '$deptInfo.code',
        total: 1,
        resolved: 1
      }
    }
  ]);
  return res.status(200).json(new ApiResponse(200, { breakdown }, 'By department retrieved'));
});

export const getAreaStatistics = asyncHandler(async (req, res) => {
  const areaStats = await Complaint.aggregate([
    {
      $group: {
        _id: '$location.address',
        count: { $sum: 1 }
      }
    }
  ]);
  return res.status(200).json(new ApiResponse(200, { areaStats }, 'Area stats retrieved'));
});
