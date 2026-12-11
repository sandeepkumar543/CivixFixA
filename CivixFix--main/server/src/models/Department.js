import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true
    },
    code: {
      type: String,
      uppercase: true,
      trim: true,
      default: function() {
        return this.name ? this.name.substring(0, 5).toUpperCase().replace(/\s+/g, '') : 'DEPT';
      }
    },
    description: {
      type: String,
      default: ''
    },
    contactPhone: {
      type: String,
      default: ''
    },
    headWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const Department = mongoose.model('Department', departmentSchema);
