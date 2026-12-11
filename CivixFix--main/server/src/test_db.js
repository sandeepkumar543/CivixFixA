import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Department } from './models/Department.js';
import { User } from './models/User.js';

dotenv.config();

const testDb = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const departments = await Department.find();
  const workers = await User.find({ role: { $in: ['worker', 'WORKER'] } });
  
  console.log('Departments:', departments.length, departments.map(d => d.name));
  console.log('Workers:', workers.length, workers.map(w => w.email));
  process.exit(0);
};

testDb();
