import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Department } from './models/Department.js';

dotenv.config();

const createAccounts = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('[MongoDB] Connected to Atlas');

  let dept = await Department.findOne({ code: 'ROADS' });
  if (!dept) {
    dept = await Department.create({
      name: 'Roads & Infrastructure',
      code: 'ROADS',
      description: 'Department responsible for road repair, potholes, and street maintenance'
    });
  }

  const hashedPassword = await bcrypt.hash('Password123!', 10);

  // Admin Account
  let admin = await User.findOne({ email: 'admin.demo@civicfix.org' });
  if (!admin) {
    admin = new User({
      name: 'Admin Operational Lead',
      email: 'admin.demo@civicfix.org',
      password: 'Password123!',
      role: 'admin',
      isActive: true
    });
    await admin.save();
    console.log('[Seed] Admin demo account created: admin.demo@civicfix.org');
  } else {
    admin.password = 'Password123!';
    admin.role = 'admin';
    await admin.save();
    console.log('[Seed] Admin demo account updated: admin.demo@civicfix.org');
  }

  let adminLocal = await User.findOne({ email: 'admin@civicfix.local' });
  if (!adminLocal) {
    adminLocal = new User({
      name: 'CivicFix System Admin',
      email: 'admin@civicfix.local',
      password: 'Password123!',
      role: 'admin',
      isActive: true
    });
    await adminLocal.save();
    console.log('[Seed] Admin local account created: admin@civicfix.local');
  } else {
    adminLocal.password = 'Password123!';
    adminLocal.role = 'admin';
    await adminLocal.save();
    console.log('[Seed] Admin local account updated: admin@civicfix.local');
  }

  // Worker Account
  let worker = await User.findOne({ email: 'worker.demo@civicfix.org' });
  if (!worker) {
    worker = new User({
      name: 'Field Worker Alex',
      email: 'worker.demo@civicfix.org',
      password: 'Password123!',
      role: 'worker',
      department: dept._id,
      isActive: true
    });
    await worker.save();
    console.log('[Seed] Worker demo account created: worker.demo@civicfix.org');
  } else {
    worker.password = 'Password123!';
    worker.role = 'worker';
    worker.department = dept._id;
    await worker.save();
    console.log('[Seed] Worker demo account updated: worker.demo@civicfix.org');
  }

  console.log('✅ Demo accounts ready!');
  process.exit(0);
};

createAccounts().catch((err) => {
  console.error('Error creating demo accounts:', err);
  process.exit(1);
});
