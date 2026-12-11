import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Public Tracking: Track Complaint by Reference Number or ID without exposing private citizen data
export const trackPublicComplaint = asyncHandler(async (req, res) => {
  const { referenceNumber } = req.params;

  if (!referenceNumber) {
    throw new ApiError(400, 'Complaint reference number is required');
  }

  const query = {};
  if (mongoose.Types.ObjectId.isValid(referenceNumber)) {
    query.$or = [{ _id: referenceNumber }, { referenceNumber: referenceNumber.toUpperCase() }];
  } else {
    query.referenceNumber = new RegExp(`^${referenceNumber.trim()}$`, 'i');
  }

  const complaint = await Complaint.findOne(query)
    .populate('department', 'name code description contactPhone')
    .populate('assignedTo', 'name role')
    .lean();

  if (!complaint) {
    throw new ApiError(404, `No grievance found with reference number: ${referenceNumber}`);
  }

  const statusHistory = await ComplaintStatusHistory.find({ complaint: complaint._id })
    .select('status remarks createdAt')
    .sort({ createdAt: 1 })
    .lean();

  const now = new Date();
  const isOverdue = complaint.slaDueDate
    ? now > new Date(complaint.slaDueDate) && !['resolved', 'closed'].includes(String(complaint.status).toLowerCase())
    : false;

  // Sanitized public data payload (protects citizen identity/privacy)
  const publicData = {
    _id: complaint._id,
    referenceNumber: complaint.referenceNumber || complaint.ticketId || `CF-${complaint._id.toString().substring(18)}`,
    ticketId: complaint.referenceNumber || complaint.ticketId,
    title: complaint.title,
    description: complaint.description,
    category: complaint.category,
    priority: complaint.priority,
    status: complaint.status,
    image: complaint.image,
    department: complaint.department ? { name: complaint.department.name, code: complaint.department.code } : null,
    location: {
      address: complaint.location?.address || 'Municipal Location',
      latitude: complaint.location?.latitude || 0,
      longitude: complaint.location?.longitude || 0
    },
    slaDueDate: complaint.slaDueDate,
    isOverdue,
    resolutionEvidence: complaint.resolutionEvidence || null,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    timeline: statusHistory.map((h) => ({
      status: h.status,
      remarks: h.remarks,
      date: h.createdAt
    }))
  };

  return res.status(200).json(
    new ApiResponse(200, { complaint: publicData }, 'Public complaint status retrieved successfully')
  );
});

// Public Municipal Services Directory
export const getPublicServices = asyncHandler(async (req, res) => {
  const departments = await Department.find({ isActive: true }).select('name code description contactPhone').lean();

  const defaultServices = [
    {
      id: 'roads',
      name: 'Road Repair & Pothole Maintenance',
      category: 'road',
      departmentCode: 'ROADS',
      slaHours: 48,
      description: 'Report hazardous potholes, damaged street pavement, broken curbs, and missing road signage.',
      requiredInfo: 'Photo of defect, exact street address, and approximate width/depth of pothole.'
    },
    {
      id: 'water',
      name: 'Water Supply & Main Pipeline Leaks',
      category: 'water',
      departmentCode: 'WATER',
      slaHours: 24,
      description: 'Report pipe bursts, clean water leakage, low water pressure, or contaminated supply lines.',
      requiredInfo: 'Location of leak, duration of issue, and pipeline visibility.'
    },
    {
      id: 'electricity',
      name: 'Street Lighting & Power Lines',
      category: 'streetlight',
      departmentCode: 'ELEC',
      slaHours: 24,
      description: 'Report unlit street lamps, flickering lights, exposed electrical wires, and transformer sparks.',
      requiredInfo: 'Pole identification number (if visible), photo of pole, street location.'
    },
    {
      id: 'garbage',
      name: 'Solid Waste & Garbage Collection',
      category: 'garbage',
      departmentCode: 'SAN',
      slaHours: 24,
      description: 'Report overflowed public dumpsters, uncollected residential waste, and illegal dumping sites.',
      requiredInfo: 'Photo of waste accumulation, volume estimate, and landmark address.'
    },
    {
      id: 'drainage',
      name: 'Sewerage & Stormwater Drainage',
      category: 'drainage',
      departmentCode: 'DRAIN',
      slaHours: 48,
      description: 'Report clogged street gutters, overflowing sewage manholes, and monsoon waterlogging.',
      requiredInfo: 'Address of clogged drain, blockage severity, and flood level.'
    }
  ];

  return res.status(200).json(
    new ApiResponse(200, { services: defaultServices, departments }, 'Public municipal services directory retrieved')
  );
});

// Sanitized Public Portal Overview Stats & Recent Public Activity (no PII)
export const getPublicOverview = asyncHandler(async (req, res) => {
  const [total, resolvedCount, closedCount, departments, recentRaw] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'resolved' }),
    Complaint.countDocuments({ status: 'closed' }),
    Department.countDocuments({ isActive: true }),
    Complaint.find()
      .select('referenceNumber title category status location.address createdAt')
      .sort({ createdAt: -1 })
      .limit(4)
      .lean()
  ]);

  const recentComplaints = recentRaw.map((c) => ({
    _id: c._id,
    ticketId: c.referenceNumber || `CF-${c._id.toString().substring(18)}`,
    title: c.title,
    category: c.category,
    status: c.status,
    location: { address: c.location?.address || 'Municipal Area' },
    createdAt: c.createdAt
  }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total,
        resolved: resolvedCount + closedCount,
        departments,
        recentComplaints
      },
      'Public portal overview retrieved successfully'
    )
  );
});
