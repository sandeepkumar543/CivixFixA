import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    category: {
      type: String,
      enum: ['road', 'streetlight', 'garbage', 'water', 'drainage', 'electricity', 'public_safety', 'other', 'POTHOLE', 'GARBAGE', 'STREETLIGHT', 'WATER_LEAKAGE', 'DRAINAGE', 'OTHER'],
      required: [true, 'Category is required'],
      lowercase: true,
      index: true
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical', 'LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL'],
      default: 'medium',
      lowercase: true,
      index: true
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'assigned', 'in_progress', 'resolved', 'closed', 'SUBMITTED', 'REJECTED', 'IN_PROGRESS', 'RESOLVED_PENDING_VERIFICATION', 'CLOSED'],
      default: 'submitted',
      lowercase: true,
      index: true
    },
    image: {
      type: String,
      default: ''
    },
    location: {
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 },
      address: { type: String, default: '' }
    },
    geoLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude] GeoJSON order
        default: undefined
      }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true
    },
    referenceNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true
    },
    resolutionEvidence: {
      image: { type: String, default: '' },
      description: { type: String, default: '' },
      resolvedAt: { type: Date, default: null },
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
      }
    },
    slaDueDate: {
      type: Date,
      default: null,
      index: true
    },
    isEscalated: {
      type: Boolean,
      default: false,
      index: true
    },
    escalationDetails: {
      escalatedAt: { type: Date, default: null },
      reason: { type: String, default: '' }
    },
    aiAnalysis: {
      category: { type: String, default: '' },
      priority: { type: String, default: '' },
      severity: {
        type: String,
        enum: ['low', 'moderate', 'high', 'critical', 'LOW', 'MODERATE', 'HIGH', 'CRITICAL', ''],
        default: 'moderate'
      },
      suggestedDepartment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
      },
      suggestedDepartmentName: { type: String, default: '' },
      summary: { type: String, default: '' },
      reasoning: { type: String, default: '' },
      confidence: { type: Number, default: 0 },
      analyzedAt: { type: Date, default: null },
      status: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'reviewed'],
        default: 'pending'
      }
    }
  },
  { timestamps: true }
);

// Indexes as requested by specification
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ geoLocation: '2dsphere' });

// Pre-save hook to ensure GeoJSON coordinates, referenceNumber, and slaDueDate are set
complaintSchema.pre('save', function (next) {
  if (
    this.location &&
    typeof this.location.latitude === 'number' &&
    typeof this.location.longitude === 'number' &&
    !isNaN(this.location.latitude) &&
    !isNaN(this.location.longitude) &&
    (this.location.latitude !== 0 || this.location.longitude !== 0)
  ) {
    this.geoLocation = {
      type: 'Point',
      coordinates: [this.location.longitude, this.location.latitude]
    };
  }

  // Generate Reference Number if missing
  if (!this.referenceNumber) {
    const year = this.createdAt ? new Date(this.createdAt).getFullYear() : new Date().getFullYear();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    this.referenceNumber = `CF-${year}-${randomSuffix}`;
  }

  // Calculate SLA Due Date if missing
  if (!this.slaDueDate) {
    const created = this.createdAt ? new Date(this.createdAt) : new Date();
    const priorityLower = String(this.priority || 'medium').toLowerCase();
    let slaHours = 72; // default medium: 3 days
    if (priorityLower === 'critical') slaHours = 24;
    else if (priorityLower === 'high') slaHours = 48;
    else if (priorityLower === 'low') slaHours = 120;
    this.slaDueDate = new Date(created.getTime() + slaHours * 60 * 60 * 1000);
  }

  next();
});

// Virtual aliases for compatibility
complaintSchema.virtual('citizen').get(function() {
  return this.createdBy;
});
complaintSchema.virtual('assignedWorker').get(function() {
  return this.assignedTo;
});
complaintSchema.virtual('ticketId').get(function() {
  return this.referenceNumber || `CF-${this.createdAt ? this.createdAt.getFullYear() : '2026'}-${this._id.toString().substring(18)}`;
});

complaintSchema.set('toJSON', { virtuals: true });
complaintSchema.set('toObject', { virtuals: true });

export const Complaint = mongoose.model('Complaint', complaintSchema);
