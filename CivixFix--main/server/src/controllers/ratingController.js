import { Rating } from '../models/Rating.js';
import { Complaint } from '../models/Complaint.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRating = asyncHandler(async (req, res) => {
  const { complaintId } = req.params;
  const { rating, feedback } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating score must be between 1 and 5');
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const existingRating = await Rating.findOne({ complaint: complaintId });
  if (existingRating) {
    existingRating.rating = rating;
    existingRating.feedback = feedback || '';
    await existingRating.save();
    return res.status(200).json(
      new ApiResponse(200, { rating: existingRating }, 'Feedback rating updated')
    );
  }

  const ratingDoc = await Rating.create({
    complaint: complaintId,
    citizen: req.user._id,
    rating,
    feedback: feedback || ''
  });

  return res.status(201).json(
    new ApiResponse(201, { rating: ratingDoc }, 'Feedback rating submitted')
  );
});

export const getRatingByComplaint = asyncHandler(async (req, res) => {
  const { complaintId } = req.params;
  const ratingDoc = await Rating.findOne({ complaint: complaintId }).populate('citizen', 'name avatar');

  return res.status(200).json(
    new ApiResponse(200, { rating: ratingDoc }, 'Rating retrieved')
  );
});
