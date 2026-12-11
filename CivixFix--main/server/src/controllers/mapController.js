import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMapComplaints = asyncHandler(async (req, res) => {
  const userRole = String(req.user.role || '').toLowerCase();
  const query = {};

  // Role-based visibility scoping
  if (userRole === 'citizen') {
    query.createdBy = req.user._id;
  } else if (userRole === 'worker') {
    query.$or = [{ assignedTo: req.user._id }];
    if (req.user.department) {
      query.$or.push({ department: req.user.department });
    }
  }

  // Filters
  if (req.query.category) query.category = String(req.query.category).toLowerCase();
  if (req.query.priority) query.priority = String(req.query.priority).toLowerCase();
  if (req.query.status) query.status = String(req.query.status).toLowerCase();
  if (req.query.department && mongoose.Types.ObjectId.isValid(req.query.department)) {
    query.department = req.query.department;
  }

  // Date range filter
  if (req.query.startDate || req.query.endDate) {
    query.createdAt = {};
    if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
  }

  // Bounding box filter (north, south, east, west)
  if (
    req.query.north !== undefined &&
    req.query.south !== undefined &&
    req.query.east !== undefined &&
    req.query.west !== undefined
  ) {
    const north = parseFloat(req.query.north);
    const south = parseFloat(req.query.south);
    const east = parseFloat(req.query.east);
    const west = parseFloat(req.query.west);

    if (!isNaN(north) && !isNaN(south) && !isNaN(east) && !isNaN(west)) {
      query['location.latitude'] = { $gte: south, $lte: north };
      query['location.longitude'] = { $gte: west, $lte: east };
    }
  }

  // Fetch complaints with map markers payload
  const complaints = await Complaint.find(query)
    .populate('createdBy', 'name email')
    .populate('assignedTo', 'name email')
    .populate('department', 'name')
    .sort({ createdAt: -1 })
    .lean();

  // Compute map statistics
  const summary = {
    total: complaints.length,
    criticalCount: complaints.filter((c) => c.priority === 'critical').length,
    highCount: complaints.filter((c) => c.priority === 'high').length,
    unresolvedCount: complaints.filter((c) => ['submitted', 'under_review', 'assigned', 'in_progress'].includes(c.status)).length,
    resolvedCount: complaints.filter((c) => ['resolved', 'closed'].includes(c.status)).length
  };

  return res.status(200).json(
    new ApiResponse(200, { complaints, summary }, 'Map complaints retrieved successfully')
  );
});

export const getNearbyComplaints = asyncHandler(async (req, res) => {
  const latitude = parseFloat(req.query.latitude);
  const longitude = parseFloat(req.query.longitude);
  const radiusMeters = parseFloat(req.query.radius) || 5000;

  if (isNaN(latitude) || latitude < -90 || latitude > 90) {
    throw new ApiError(400, 'Invalid latitude. Must be a number between -90 and 90');
  }
  if (isNaN(longitude) || longitude < -180 || longitude > 180) {
    throw new ApiError(400, 'Invalid longitude. Must be a number between -180 and 180');
  }

  const safeRadius = Math.min(Math.max(radiusMeters, 1), 50000); // 50km max

  const userRole = String(req.user.role || '').toLowerCase();
  const query = {};

  // Security scoping for non-admin
  if (userRole === 'citizen') {
    query.createdBy = req.user._id;
  } else if (userRole === 'worker') {
    query.$or = [{ assignedTo: req.user._id }];
    if (req.user.department) query.$or.push({ department: req.user.department });
  }

  // MongoDB Geospatial query using 2dsphere index
  query.geoLocation = {
    $nearSphere: {
      $geometry: {
        type: 'Point',
        coordinates: [longitude, latitude] // GeoJSON [lon, lat]
      },
      $maxDistance: safeRadius
    }
  };

  let complaints;
  try {
    complaints = await Complaint.find(query)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('department', 'name')
      .limit(100)
      .lean();
  } catch (err) {
    // Haversine fallback for environments where 2dsphere index building is pending
    delete query.geoLocation;
    const all = await Complaint.find(query).populate('createdBy', 'name email').populate('assignedTo', 'name email').populate('department', 'name').lean();
    
    complaints = all.filter((c) => {
      if (!c.location || typeof c.location.latitude !== 'number' || typeof c.location.longitude !== 'number') return false;
      const dLat = (c.location.latitude - latitude) * (Math.PI / 180);
      const dLon = (c.location.longitude - longitude) * (Math.PI / 180);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(latitude * (Math.PI / 180)) * Math.cos(c.location.latitude * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const dist = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return dist <= safeRadius;
    });
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { complaints, center: { latitude, longitude }, radiusMeters: safeRadius, count: complaints.length },
      'Nearby complaints retrieved successfully'
    )
  );
});

export const getHeatmapData = asyncHandler(async (req, res) => {
  const query = {};

  if (req.query.category) query.category = String(req.query.category).toLowerCase();
  if (req.query.priority) query.priority = String(req.query.priority).toLowerCase();
  if (req.query.status) query.status = String(req.query.status).toLowerCase();
  if (req.query.department && mongoose.Types.ObjectId.isValid(req.query.department)) {
    query.department = req.query.department;
  }

  const complaints = await Complaint.find(query)
    .select('location priority category status')
    .lean();

  const priorityWeights = {
    critical: 1.0,
    high: 0.8,
    medium: 0.5,
    low: 0.3
  };

  const points = complaints
    .filter((c) => c.location && typeof c.location.latitude === 'number' && typeof c.location.longitude === 'number' && (c.location.latitude !== 0 || c.location.longitude !== 0))
    .map((c) => {
      const weight = priorityWeights[c.priority] || 0.5;
      return [c.location.latitude, c.location.longitude, weight];
    });

  return res.status(200).json(
    new ApiResponse(200, { points, count: points.length }, 'Heatmap data points retrieved')
  );
});
