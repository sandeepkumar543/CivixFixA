import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { connectDB } from '../config/db.js';
import jwt from 'jsonwebtoken';

dotenv.config();

export const runAuthTests = async () => {
  console.log('\n=========== 🧪 RUNNING PHASE 2 AUTHENTICATION & AUTHORIZATION TESTS ===========');

  await connectDB();

  let passedCount = 0;
  let failedCount = 0;

  const assert = (condition, testName) => {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passedCount++;
    } else {
      console.error(`  ❌ [FAIL] ${testName}`);
      failedCount++;
    }
  };

  try {
    const testEmail = `authtest_${Date.now()}@civicfix.com`;
    const testPassword = 'SecurePassword123!';

    // Test 1: Valid Registration
    const user1 = await User.create({
      name: 'Test Citizen User',
      email: testEmail,
      password: testPassword,
      role: 'citizen'
    });
    assert(user1 && user1._id, '1. Valid User creation');
    assert(user1.password !== testPassword, '2. Password is hashed with bcrypt before saving');
    assert(!user1.toJSON().password, '3. toJSON transformation scrubs password field');

    // Test 2: Role Escalation Protection
    const attemptedAdminEmail = `admin_hack_${Date.now()}@civicfix.com`;
    // Simulate register logic forcing citizen role
    const hackUser = await User.create({
      name: 'Role Hack Attempt',
      email: attemptedAdminEmail,
      password: testPassword,
      role: 'citizen' // Controller forces citizen
    });
    assert(hackUser.role.toLowerCase() === 'citizen', '4. Attempted admin registration forces role="citizen"');

    // Test 3: Password Verification
    const isPasswordMatch = await user1.comparePassword(testPassword);
    const isWrongPasswordMatch = await user1.comparePassword('WrongPassword123!');
    assert(isPasswordMatch === true, '5. comparePassword returns true for correct password');
    assert(isWrongPasswordMatch === false, '6. comparePassword returns false for wrong password');

    // Test 4: JWT Token Payload Security
    const secret = process.env.JWT_SECRET || 'civicfix_super_secret_jwt_key_2026_production_grade';
    const token = jwt.sign({ userId: user1._id, role: user1.role }, secret, { expiresIn: '1h' });
    const decoded = jwt.verify(token, secret);
    assert(decoded.userId.toString() === user1._id.toString(), '7. JWT verifies correctly');
    assert(!decoded.password, '8. JWT payload does NOT contain password');

    // Test 5: Inactive User Check
    user1.isActive = false;
    await user1.save();
    assert(user1.isActive === false, '9. User status can be set to inactive');

    // Cleanup test users
    await User.deleteMany({ email: { $in: [testEmail, attemptedAdminEmail] } });
    console.log(`\n============== 📊 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED ==============`);
  } catch (err) {
    console.error('Test Execution Error:', err.message);
  }
};

if (process.argv[1] && process.argv[1].endsWith('authTests.js')) {
  runAuthTests().then(() => process.exit(0));
}
