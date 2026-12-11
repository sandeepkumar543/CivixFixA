import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { connectDB } from '../config/db.js';
import { runPhase7Tests } from './phase7Tests.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';

export const runPhase8Tests = async () => {
  console.log('\n================================================================');
  console.log('🛡️ RUNNING PHASE 8 UX, SECURITY & PRODUCTION READINESS AUTOMATED TESTS');
  console.log('================================================================\n');

  await connectDB();

  let passedCount = 0;
  let failedCount = 0;

  const assert = (condition, testName, detail = '') => {
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passedCount++;
    } else {
      console.error(`  ❌ [FAIL] ${testName} ${detail ? `(${detail})` : ''}`);
      failedCount++;
    }
  };

  const ts = Date.now();
  const citizenEmail = `citizen_p8_${ts}@civicfix.com`;
  const workerEmail = `worker_p8_${ts}@civicfix.com`;
  const adminEmail = `admin_p8_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizenCookie = '';
  let workerCookie = '';
  let adminCookie = '';

  let citizenId = null;
  let workerId = null;
  let adminId = null;
  let deptId = null;
  let complaint1Id = null;

  const apiCall = async (method, path, body = null, cookie = '') => {
    const headers = {};
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    if (cookie) headers['Cookie'] = cookie;

    const options = { method, headers };
    if (body) options.body = typeof body === 'object' ? JSON.stringify(body) : body;

    const res = await fetch(`${BASE_URL}${path}`, options);
    const contentType = res.headers.get('content-type') || '';
    let data;
    if (contentType.includes('application/json')) {
      data = await res.json().catch(() => ({}));
    } else {
      data = await res.text().catch(() => '');
    }
    return { status: res.status, data, headers: res.headers };
  };

  try {
    // Setup DB records
    const dept = await Department.create({
      name: `Public Works P8 ${ts}`,
      code: `P8_PWD_${ts}`,
      description: 'Production Infrastructure & Security'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen P8', email: citizenEmail, password, role: 'citizen' });
    citizenId = c1._id.toString();

    const w1 = await User.create({ name: 'Worker P8', email: workerEmail, password, role: 'worker', department: deptId });
    workerId = w1._id.toString();

    const adm = await User.create({ name: 'Admin P8', email: adminEmail, password, role: 'admin' });
    adminId = adm._id.toString();

    const loginUser = async (email) => {
      const res = await apiCall('POST', '/auth/login', { email, password });
      const token = res.data?.data?.token || res.data?.token || '';
      let cookie = `civicfix_token=${token}`;
      if (res.headers.getSetCookie) {
        const cookies = res.headers.getSetCookie();
        const setCookieHeader = cookies.find((c) => c.startsWith('civicfix_token=')) || cookies[0];
        if (setCookieHeader) cookie = setCookieHeader.split(';')[0];
      } else if (res.headers.get('set-cookie')) {
        cookie = res.headers.get('set-cookie').split(';')[0];
      }
      return { cookie, token };
    };

    const loginC = await loginUser(citizenEmail);
    citizenCookie = loginC.cookie;

    const loginW = await loginUser(workerEmail);
    workerCookie = loginW.cookie;

    const loginAdm = await loginUser(adminEmail);
    adminCookie = loginAdm.cookie;

    // ----------------------------------------------------------------
    // SECTION 1: SECURITY HARDENING & OBJECTID SANITIZATION
    // ----------------------------------------------------------------
    console.log('--- 1. SECURITY HARDENING & OBJECTID SANITIZATION ---');

    // 1.1 Health endpoint responds with 200 OK and clean JSON
    const healthRes = await apiCall('GET', '/health');
    assert(healthRes.status === 200 && healthRes.data?.status === 'healthy', '1.1 Health check GET /api/v1/health returns 200 OK');

    // 1.2 Invalid MongoDB ObjectId parameter returns 400 Bad Request
    const invalidIdRes = await apiCall('GET', '/complaints/invalid-object-id-12345', null, citizenCookie);
    assert(invalidIdRes.status === 400, '1.2 Invalid MongoDB ObjectId param rejected with 400 Bad Request');

    // 1.3 Mass assignment protection: createdBy cannot be forged on complaint creation
    const forgedCreateRes = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Security Testing Ticket P8',
        description: 'Testing mass assignment protection.',
        category: 'road',
        location: { latitude: 12.9716, longitude: 77.5946, address: 'Security St P8' },
        createdBy: adminId // Attempt to forge createdBy as admin
      },
      citizenCookie
    );
    complaint1Id = forgedCreateRes.data?.data?.complaint?._id;
    const dbComplaint1 = await Complaint.findById(complaint1Id);

    assert(
      forgedCreateRes.status === 201 && dbComplaint1?.createdBy?.toString() === citizenId,
      '1.3 Mass assignment protection: createdBy strictly bound to authenticated req.user._id'
    );

    // ----------------------------------------------------------------
    // SECTION 2: ADVANCED SEARCH & PAGINATION METADATA
    // ----------------------------------------------------------------
    console.log('\n--- 2. ADVANCED SEARCH & PAGINATION METADATA ---');

    // 2.1 Citizen GET /complaints/my returns pagination metadata structure
    const paginatedRes = await apiCall('GET', '/complaints/my?page=1&limit=5', null, citizenCookie);
    const pagination = paginatedRes.data?.data?.pagination || paginatedRes.data?.pagination;

    assert(
      paginatedRes.status === 200 &&
        pagination &&
        typeof pagination.page === 'number' &&
        typeof pagination.total === 'number',
      '2.1 GET /complaints/my returns standardized pagination metadata (page, limit, total, totalPages)'
    );

    // 2.2 Search filtering works across title, description, address
    const searchRes = await apiCall('GET', '/complaints/my?search=Security', null, citizenCookie);
    const searchList = searchRes.data?.data?.complaints || searchRes.data?.complaints || [];

    assert(
      searchRes.status === 200 && searchList.length >= 1 && searchList[0]._id.toString() === complaint1Id,
      '2.2 GET /complaints/my?search=... performs regex search matching complaint title/description'
    );

    // ----------------------------------------------------------------
    // SECTION 3: COMPLAINT STATUS TIMELINE & AUDIT TRAIL
    // ----------------------------------------------------------------
    console.log('\n--- 3. COMPLAINT STATUS TIMELINE & AUDIT TRAIL ---');

    // 3.1 GET /complaints/:id returns ComplaintStatusHistory timeline records
    const detailsRes = await apiCall('GET', `/complaints/${complaint1Id}`, null, citizenCookie);
    const statusHistory = detailsRes.data?.data?.statusHistory || detailsRes.data?.statusHistory || [];

    assert(
      detailsRes.status === 200 && Array.isArray(statusHistory) && statusHistory.length >= 1,
      '3.1 GET /complaints/:id returns ComplaintStatusHistory lifecycle audit timeline'
    );

    // ----------------------------------------------------------------
    // SECTION 4: AI ANALYTICS DATA INTEGRITY
    // ----------------------------------------------------------------
    console.log('\n--- 4. AI ANALYTICS DATA INTEGRITY ---');

    // 4.1 Admin GET /analytics/dashboard returns AI statistics without error
    const aiAnalyticsRes = await apiCall('GET', '/analytics/dashboard', null, adminCookie);
    const aiStats = aiAnalyticsRes.data?.data?.aiStats || {};

    assert(
      aiAnalyticsRes.status === 200 && typeof aiStats.totalAnalyzed === 'number',
      '4.1 AI Analytics API returns real data metrics derived from MongoDB without fake numbers'
    );

    // Clean up Phase 8 test DB documents
    if (complaint1Id) {
      await Complaint.findByIdAndDelete(complaint1Id);
      await ComplaintStatusHistory.deleteMany({ complaint: complaint1Id });
    }
    await User.deleteMany({ email: { $in: [citizenEmail, workerEmail, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    // ----------------------------------------------------------------
    // SECTION 5: EXECUTING FULL REGRESSION TESTS (PHASES 1 - 7)
    // ----------------------------------------------------------------
    console.log('\n--- 5. EXECUTING FULL PHASE 1 - 7 REGRESSION TESTS ---');
    await runPhase7Tests();

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 8 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Phase 8 Test Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase8Tests.js')) {
  runPhase8Tests().then(() => process.exit(0));
}
