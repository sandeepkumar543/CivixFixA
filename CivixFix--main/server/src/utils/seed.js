import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { Complaint } from '../models/Complaint.js';
import { StatusHistory } from '../models/StatusHistory.js';
import { ROLES, CATEGORIES, SEVERITIES, PRIORITIES, COMPLAINT_STATUS } from '../constants/roles.js';

dotenv.config();

export const seedDatabase = async () => {
  // Check SEED_DATABASE environment flag
  const isSeedEnabled = String(process.env.SEED_DATABASE).toLowerCase() === 'true';

  if (!isSeedEnabled) {
    console.log('[Seed Script] SEED_DATABASE is false. Skipping database seeding.');
    return;
  }

  try {
    const connStr = process.env.MONGODB_URI;
    if (!connStr) {
      throw new Error('MONGODB_URI environment variable is not configured');
    }
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(connStr, { dbName: 'civicfix' });
    }
    console.log('[Seed Script] Connected to MongoDB for seeding.');

    // 1. Create Default Departments (Idempotent)
    const departmentsData = [
      { name: 'Roads & Infrastructure', code: 'ROADS', description: 'Handles potholes, street paving, sidewalk repair, and traffic signals.', contactPhone: '+1-800-555-ROAD' },
      { name: 'Sanitation & Waste Management', code: 'SAN', description: 'Manages garbage collection, illegal dumping, street sweeping, and recycling.', contactPhone: '+1-800-555-WASTE' },
      { name: 'Electrical & Street Lighting', code: 'ELEC', description: 'Maintains street lamps, electrical lines, transformers, and public lighting.', contactPhone: '+1-800-555-ELEC' },
      { name: 'Water Resources & Supply', code: 'WATER', description: 'Fixes water main leaks, pipe bursts, pressure issues, and meter repairs.', contactPhone: '+1-800-555-H2O0' },
      { name: 'Sewerage & Storm Drainage', code: 'DRAIN', description: 'Clears clogged gutters, storm drains, sewage overflows, and flood control.', contactPhone: '+1-800-555-DRAIN' }
    ];

    const departments = [];
    for (const d of departmentsData) {
      let dept = await Department.findOne({ code: d.code });
      if (!dept) {
        dept = await Department.create(d);
      }
      departments.push(dept);
    }

    // 2. Create Admin User (Using ADMIN_PASSWORD env if available)
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
    let admin = await User.findOne({ email: 'admin@civicfix.gov' });
    if (!admin) {
      admin = await User.create({
        name: 'Chief Admin',
        email: 'admin@civicfix.gov',
        password: adminPassword,
        role: ROLES.ADMIN,
        phone: '+1-555-0199'
      });
    }

    // 3. Create Workers for Departments
    let worker1 = await User.findOne({ email: 'roads.worker@civicfix.gov' });
    if (!worker1) {
      worker1 = await User.create({
        name: 'Alex Rivera (Roads Inspector)',
        email: 'roads.worker@civicfix.gov',
        password: process.env.WORKER_PASSWORD || 'ChangeMe123!',
        role: ROLES.WORKER,
        department: departments[0]._id,
        phone: '+1-555-0144'
      });
    }

    let worker2 = await User.findOne({ email: 'water.worker@civicfix.gov' });
    if (!worker2) {
      worker2 = await User.create({
        name: 'Sarah Connor (Water Specialist)',
        email: 'water.worker@civicfix.gov',
        password: process.env.WORKER_PASSWORD || 'ChangeMe123!',
        role: ROLES.WORKER,
        department: departments[3]._id,
        phone: '+1-555-0188'
      });
    }

    // 4. Create Citizen User
    let citizen = await User.findOne({ email: 'citizen@civicfix.com' });
    if (!citizen) {
      citizen = await User.create({
        name: 'John Citizen',
        email: 'citizen@civicfix.com',
        password: process.env.CITIZEN_PASSWORD || 'ChangeMe123!',
        role: ROLES.CITIZEN,
        phone: '+1-555-0101'
      });
    }

    console.log('[Seed Script] Seed operation completed safely.');

    // 5. Create Sample Complaints if none exist
    const count = await Complaint.countDocuments();
    if (count === 0) {
      const c1 = await Complaint.create({
        ticketId: 'CF-2026-10001',
        title: 'Hazardous Pothole on 5th Avenue Crossing',
        description: 'Large 4-inch deep pothole right near the pedestrian crosswalk causing vehicle tire damage.',
        category: CATEGORIES.POTHOLE,
        department: departments[0]._id,
        citizen: citizen._id,
        assignedWorker: worker1._id,
        status: COMPLAINT_STATUS.IN_PROGRESS,
        severity: SEVERITIES.HIGH,
        priority: PRIORITIES.URGENT,
        images: [{ url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80', publicId: 'demo_1' }],
        location: {
          type: 'Point',
          coordinates: [-73.98513, 40.748817],
          address: '450 5th Ave, New York, NY 10018',
          city: 'Metro City'
        },
        aiAnalysis: {
          analyzed: true,
          detectedCategory: CATEGORIES.POTHOLE,
          estimatedSeverity: SEVERITIES.HIGH,
          suggestedPriority: PRIORITIES.URGENT,
          summary: 'Critical road pavement defect detected posing immediate safety risk to vehicles and pedestrians.',
          confidenceScore: 0.95
        }
      });

      await StatusHistory.create({
        complaint: c1._id,
        status: COMPLAINT_STATUS.IN_PROGRESS,
        updatedBy: worker1._id,
        remarks: 'Inspected site, scheduled asphalt repair crew.'
      });

      const c2 = await Complaint.create({
        ticketId: 'CF-2026-10002',
        title: 'Major Water Pipe Leakage near Central Park Gate',
        description: 'Clean drinking water spewing onto sidewalk for past 6 hours.',
        category: CATEGORIES.WATER_LEAKAGE,
        department: departments[3]._id,
        citizen: citizen._id,
        assignedWorker: worker2._id,
        status: COMPLAINT_STATUS.SUBMITTED,
        severity: SEVERITIES.CRITICAL,
        priority: PRIORITIES.URGENT,
        images: [{ url: 'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=800&q=80', publicId: 'demo_2' }],
        location: {
          type: 'Point',
          coordinates: [-73.96535, 40.782865],
          address: '79th St & 5th Ave, New York, NY 10021',
          city: 'Metro City'
        },
        aiAnalysis: {
          analyzed: true,
          detectedCategory: CATEGORIES.WATER_LEAKAGE,
          estimatedSeverity: SEVERITIES.CRITICAL,
          suggestedPriority: PRIORITIES.URGENT,
          summary: 'Pressurized water pipe rupture emitting high volume flow.',
          confidenceScore: 0.98
        }
      });

      await StatusHistory.create({
        complaint: c2._id,
        status: COMPLAINT_STATUS.SUBMITTED,
        updatedBy: citizen._id,
        remarks: 'Reported by citizen.'
      });
    }
  } catch (err) {
    console.error('[Seed Error]', err.message);
  }
};

// Execute if run directly via CLI
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase().then(() => {
    console.log('[Seed Script] CLI execution finished.');
    process.exit(0);
  });
}
