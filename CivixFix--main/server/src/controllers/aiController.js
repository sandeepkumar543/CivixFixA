import { Complaint } from '../models/Complaint.js';
import { analyzeComplaintWithAI } from '../services/aiService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COMPLAINT_STATUS } from '../constants/roles.js';

export const analyzeImage = asyncHandler(async (req, res) => {
  const { description } = req.body;
  const imageFile = req.file;

  const analysis = await analyzeComplaintWithAI({
    textDescription: description || '',
    imageBuffer: imageFile ? imageFile.buffer : null,
    imageMimeType: imageFile ? imageFile.mimetype : null
  });

  return res.status(200).json(
    new ApiResponse(200, { analysis }, 'AI analysis generated successfully')
  );
});

export const checkDuplicates = asyncHandler(async (req, res) => {
  const { latitude, longitude, category } = req.body;

  if (!latitude || !longitude) {
    return res.status(200).json(
      new ApiResponse(200, { isDuplicate: false, potentialDuplicates: [] }, 'No coordinates provided for duplicate scan')
    );
  }

  // 300 meters radius query (~0.0027 degrees)
  const maxDistanceInMeters = 300;

  const potentialDuplicates = await Complaint.find({
    status: { $ne: COMPLAINT_STATUS.CLOSED },
    category: category || { $exists: true },
    location: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        },
        $maxDistance: maxDistanceInMeters
      }
    }
  })
    .populate('citizen', 'name')
    .populate('department', 'name')
    .limit(5);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        isDuplicate: potentialDuplicates.length > 0,
        count: potentialDuplicates.length,
        potentialDuplicates
      },
      potentialDuplicates.length > 0
        ? `Found ${potentialDuplicates.length} nearby active complaint(s) in this location`
        : 'No duplicate complaints detected nearby'
    )
  );
});
