import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true
    },
    status: {
      type: String,
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    remarks: {
      type: String,
      default: ''
    },
    images: [{ type: String }]
  },
  { timestamps: true }
);

export const StatusHistory = mongoose.model('StatusHistory', statusHistorySchema);
