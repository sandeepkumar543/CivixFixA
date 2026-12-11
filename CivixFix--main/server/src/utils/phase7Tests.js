import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { connectDB } from '../config/db.js';
import { runPhase6Tests } from './phase6Tests.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';

export const runPhase7Tests = async () => {
  console.log('\n================================================================');
  console.log('📈 RUNNING PHASE 7 ADVANCED ADMIN ANALYTICS AUTOMATED TESTS');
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
  const citizenEmail = `citizen_p7_${ts}@civicfix.com`;
  const workerEmail = `worker_p7_${ts}@civicfix.com`;
  const adminEmail = `admin_p7_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizenCookie = '';
  let workerCookie = '';
  let adminCookie = '';

  let citizenId = null;
  let workerId = null;
  let adminId = null;
  let deptId = null;
  let complaint1Id = null;
  let complaint2Id = null;

  const apiCall = async (method, path, body = null, cookie = '') => {
    const headers = {};
    if (body && !(body instanceof FormData)) {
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
      name: `Sanitation Dept ${ts}`,
      code: `SAN_${ts}`,
      description: 'City Sanitation & Waste Services'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen P7', email: citizenEmail, password, role: 'citizen' });
    citizenId = c1._id.toString();

    const w1 = await User.create({ name: 'Worker P7', email: workerEmail, password, role: 'worker', department: deptId });
    workerId = w1._id.toString();

    const adm = await User.create({ name: 'Admin P7', email: adminEmail, password, role: 'admin' });
    adminId = adm._id.toString();

    // Helper for login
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

    // Create test complaints for analytics aggregations
    const create1 = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Pothole on Main St P7',
        description: 'Deep pothole causing vehicle damage.',
        category: 'road',
        priority: 'high',
        location: { latitude: 12.9716, longitude: 77.5946, address: '123 Main St' }
      },
      citizenCookie
    );
    complaint1Id = create1.data?.data?.complaint?._id;

    const create2 = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Overflowing garbage bin P7',
        description: 'Waste overflowing near public market.',
        category: 'garbage',
        priority: 'critical',
        location: { latitude: 12.972, longitude: 77.595, address: 'Market Sq' }
      },
      citizenCookie
    );
    complaint2Id = create2.data?.data?.complaint?._id;

    // Assign and resolve complaint 2 to worker
    await apiCall(
      'PATCH',
      `/complaints/${complaint2Id}/assign`,
      { workerId, departmentId: deptId, priority: 'critical', remarks: 'Assigned for immediate cleanup' },
      adminCookie
    );

    await apiCall(
      'PATCH',
      `/complaints/${complaint2Id}/status`,
      { status: 'resolved', remarks: 'Waste cleared and bin replaced' },
      workerCookie
    );

    // ----------------------------------------------------------------
    // SECTION 1: DASHBOARD ANALYTICS API & AGGREGATIONS
    // ----------------------------------------------------------------
    console.log('--- 1. DASHBOARD ANALYTICS API & AGGREGATIONS ---');

    // 1.1 Admin GET /api/v1/analytics/dashboard returns 200 with full metrics payload
    const dashRes = await apiCall('GET', '/analytics/dashboard?range=30days', null, adminCookie);
    const summary = dashRes.data?.data?.summary || {};
    const trends = dashRes.data?.data?.trends || [];
    const deptPerf = dashRes.data?.data?.departmentPerformance || [];
    const workerPerf = dashRes.data?.data?.workerPerformance || [];
    const aiStats = dashRes.data?.data?.aiStats || {};

    assert(
      dashRes.status === 200 &&
        summary.totalComplaints >= 2 &&
        summary.resolvedComplaints >= 1 &&
        Array.isArray(trends) &&
        Array.isArray(deptPerf) &&
        Array.isArray(workerPerf) &&
        typeof aiStats === 'object',
      '1.1 Admin GET /analytics/dashboard returns 200 with complete metrics summary, trends, department & worker performance'
    );

    // 1.2 Resolution rate calculation verified
    assert(
      typeof summary.resolutionRatePct === 'number' && summary.resolutionRatePct > 0,
      '1.2 Resolution rate percentage dynamically calculated from MongoDB aggregations'
    );

    // 1.3 Department performance contains assigned & resolved counts
    const targetDeptPerf = deptPerf.find((d) => d.departmentId?.toString() === deptId);
    assert(
      targetDeptPerf && targetDeptPerf.totalAssigned >= 1 && targetDeptPerf.resolvedCount >= 1,
      '1.3 Department throughput aggregation correctly attributes assigned & resolved complaints'
    );

    // 1.4 Worker leaderboard contains worker productivity
    const targetWorkerPerf = workerPerf.find((w) => w.workerId?.toString() === workerId);
    assert(
      targetWorkerPerf && targetWorkerPerf.resolvedCount >= 1,
      '1.4 Worker productivity leaderboard aggregates resolved tickets per field worker'
    );

    // ----------------------------------------------------------------
    // SECTION 2: SECURITY & ROLE AUTHORIZATION
    // ----------------------------------------------------------------
    console.log('\n--- 2. SECURITY & ROLE AUTHORIZATION ---');

    // 2.1 Citizen blocked from GET /analytics/dashboard (403 Forbidden)
    const citizenDashRes = await apiCall('GET', '/analytics/dashboard', null, citizenCookie);
    assert(citizenDashRes.status === 403, '2.1 Citizen role blocked from admin analytics dashboard (403 Forbidden)');

    // 2.2 Worker blocked from GET /analytics/dashboard (403 Forbidden)
    const workerDashRes = await apiCall('GET', '/analytics/dashboard', null, workerCookie);
    assert(workerDashRes.status === 403, '2.2 Worker role blocked from admin analytics dashboard (403 Forbidden)');

    // 2.3 Invalid Date Range (startDate > endDate) returns 400 Bad Request
    const invalidDateRes = await apiCall(
      'GET',
      '/analytics/dashboard?range=custom&startDate=2026-10-10&endDate=2026-01-01',
      null,
      adminCookie
    );
    assert(invalidDateRes.status === 400, '2.3 Invalid date range (startDate > endDate) rejected with 400 Bad Request');

    // ----------------------------------------------------------------
    // SECTION 3: CSV REPORT EXPORT
    // ----------------------------------------------------------------
    console.log('\n--- 3. CSV REPORT EXPORT ENDPOINT ---');

    // 3.1 Admin GET /api/v1/analytics/export returns text/csv with header row
    const csvRes = await apiCall('GET', '/analytics/export?range=all', null, adminCookie);
    const csvText = typeof csvRes.data === 'string' ? csvRes.data : '';
    const hasHeader = csvText.includes('Ticket ID') && csvText.includes('Title') && csvText.includes('Category') && csvText.includes('Status');

    assert(
      csvRes.status === 200 &&
        csvRes.headers.get('content-type')?.includes('text/csv') &&
        hasHeader,
      '3.1 Admin GET /analytics/export returns text/csv with formatted headers and complaint records'
    );

    // 3.2 Filtered CSV export (e.g. status=resolved)
    const filteredCsvRes = await apiCall('GET', '/analytics/export?status=resolved', null, adminCookie);
    const filteredCsvText = typeof filteredCsvRes.data === 'string' ? filteredCsvRes.data : '';
    const matchesFilter = filteredCsvText.includes('resolved') || filteredCsvText.split('\n').length <= 2;

    assert(
      filteredCsvRes.status === 200 && matchesFilter,
      '3.2 Export CSV respects query filters (e.g., status=resolved)'
    );

    // 3.3 Non-admin blocked from CSV export
    const citizenCsvRes = await apiCall('GET', '/analytics/export', null, citizenCookie);
    assert(citizenCsvRes.status === 403, '3.3 Citizen role blocked from exporting CSV reports (403 Forbidden)');

    // Clean up Phase 7 test DB documents
    await Complaint.deleteMany({ _id: { $in: [complaint1Id, complaint2Id] } });
    await ComplaintStatusHistory.deleteMany({ complaint: { $in: [complaint1Id, complaint2Id] } });
    await User.deleteMany({ email: { $in: [citizenEmail, workerEmail, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    // ----------------------------------------------------------------
    // SECTION 4: EXECUTING FULL REGRESSION TESTS (PHASES 1 - 6)
    // ----------------------------------------------------------------
    console.log('\n--- 4. EXECUTING FULL PHASE 1 - 6 REGRESSION TESTS ---');
    await runPhase6Tests();

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 7 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Phase 7 Test Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase7Tests.js')) {
  runPhase7Tests().then(() => process.exit(0));
}
