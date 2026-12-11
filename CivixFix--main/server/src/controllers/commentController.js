import { Comment } from '../models/Comment.js';
import { Complaint } from '../models/Complaint.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { emitToComplaintRoom } from '../config/socket.js';

export const getComments = asyncHandler(async (req, res) => {
  const { complaintId } = req.params;

  const comments = await Comment.find({ complaint: complaintId })
    .populate('author', 'name role avatar')
    .sort({ createdAt: 1 });

  return res.status(200).json(
    new ApiResponse(200, { comments }, 'Comments retrieved successfully')
  );
});

export const addComment = asyncHandler(async (req, res) => {
  const { complaintId } = req.params;
  const { text } = req.body;

  if (!text) {
    throw new ApiError(400, 'Comment text is required');
  }

  const complaint = await Complaint.findById(complaintId);
  if (!complaint) {
    throw new ApiError(404, 'Complaint ticket not found');
  }

  const comment = await Comment.create({
    complaint: complaintId,
    author: req.user._id,
    text
  });

  const populatedComment = await Comment.findById(comment._id).populate('author', 'name role avatar');

  emitToComplaintRoom(complaintId, 'comment:added', { comment: populatedComment });

  return res.status(201).json(
    new ApiResponse(201, { comment: populatedComment }, 'Comment added successfully')
  );
});
