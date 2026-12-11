import mongoose from 'mongoose';

const complaintStatusHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'closed', 'SUBMITTED', 'REJECTED', 'IN_PROGRESS', 'RESOLVED_PENDING_VERIFICATION', 'CLOSED'],
      required: true,
      lowercase: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    remarks: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

export const ComplaintStatusHistory = mongoose.model('ComplaintStatusHistory', complaintStatusHistorySchema);
export const StatusHistory = ComplaintStatusHistory;
