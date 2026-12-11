import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from './models/User.js';

dotenv.config();

const testLogin = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({ email: 'admin.demo@civicfix.org' }).select('+password');
  if (!user) {
    console.log('User not found');
    process.exit(1);
  }
  const isMatch = await user.comparePassword('Password123!');
  console.log('Password match:', isMatch);
  process.exit(0);
};

testLogin();
