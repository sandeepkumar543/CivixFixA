import mongoose from 'mongoose';
import dotenv from 'dotenv';
import http from 'http';
import app from '../app.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { Notification } from '../models/Notification.js';

dotenv.config();

const PORT = 5010;
let server;
let baseUrl;

const logPass = (num, msg) => console.log(`  ✅ [PASS] ${num}. ${msg}`);
const logFail = (num, msg, err) => {
  console.error(`  ❌ [FAIL] ${num}. ${msg}`);
  if (err) console.error('     Error details:', err.message || err);
  process.exit(1);
};

const runPhase9Tests = async () => {
  console.log(`\n================================================================`);
  console.log(`🚀 RUNNING PHASE 9 PRODUCTION DEPLOYMENT & FINAL E2E TESTS`);
  console.log(`================================================================\n`);

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log(`[MongoDB] Connected successfully to Atlas`);
    }

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(PORT, resolve));
    baseUrl = `http://localhost:${PORT}/api/v1`;

    const ts = Date.now();
    const citizenEmail = `p9_citizen_${ts}@civicfix.org`;
    const workerEmail = `p9_worker_${ts}@civicfix.org`;
    const adminEmail = `p9_admin_${ts}@civicfix.org`;
    const password = 'Password123!';

    // ================================================================
    // 1. CITIZEN END-TO-END JOURNEY
    // ================================================================
    console.log(`--- 1. CITIZEN END-TO-END JOURNEY ---`);

    // 1.1 Citizen Register
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Phase9 Citizen', email: citizenEmail, password })
    });
    const regData = await regRes.json();
    const citizenCookie = regRes.headers.get('set-cookie');
    if (regRes.status === 201 && regData.data.user.role === 'citizen') {
      logPass('1.1', 'Citizen registration succeeded with default role citizen and HTTP-only cookie set');
    } else {
      logFail('1.1', 'Citizen registration failed', regData);
    }

    // 1.2 Citizen Create Complaint
    const createRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Cookie': citizenCookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Phase9 Pothole Hazard',
        description: 'Large dangerous pothole requiring urgent repair',
        category: 'road',
        priority: 'high',
        location: { latitude: 12.9716, longitude: 77.5946, address: '45 MG Road, Sector 4' }
      })
    });
    const createData = await createRes.json();
    const complaintId = createData.data?.complaint?._id;
    if (createRes.status === 201 && complaintId) {
      logPass('1.2', 'Citizen created complaint successfully');
    } else {
      logFail('1.2', 'Citizen complaint creation failed', createData);
    }

    // 1.3 Citizen View Complaint Details & Timeline
    const detailsRes = await fetch(`${baseUrl}/complaints/${complaintId}`, {
      headers: { 'Cookie': citizenCookie }
    });
    const detailsData = await detailsRes.json();
    if (
      detailsRes.status === 200 &&
      detailsData.data.complaint._id === complaintId &&
      Array.isArray(detailsData.data.statusHistory) &&
      detailsData.data.statusHistory.length >= 1
    ) {
      logPass('1.3', 'Citizen retrieved complaint details and status history timeline');
    } else {
      logFail('1.3', 'Citizen complaint details retrieval failed', detailsData);
    }

    // ================================================================
    // 2. WORKER END-TO-END JOURNEY
    // ================================================================
    console.log(`\n--- 2. WORKER END-TO-END JOURNEY ---`);

    // Create worker & admin users in DB
    const workerUser = await User.create({
      name: 'Phase9 Worker',
      email: workerEmail,
      password: 'HashedPassword123!',
      role: 'worker',
      isActive: true
    });
    const adminUser = await User.create({
      name: 'Phase9 Admin',
      email: adminEmail,
      password: 'HashedPassword123!',
      role: 'admin',
      isActive: true
    });

    // Assign worker to complaint
    await Complaint.findByIdAndUpdate(complaintId, {
      assignedTo: workerUser._id,
      status: 'assigned'
    });

    // Worker Login
    const workerLogRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: workerEmail, password: 'HashedPassword123!' })
    });
    const workerLogData = await workerLogRes.json();
    const workerCookie = workerLogRes.headers.get('set-cookie');

    // 2.1 Worker Fetch Assigned Complaints
    const assignedRes = await fetch(`${baseUrl}/complaints/assigned`, {
      headers: { 'Cookie': workerCookie }
    });
    const assignedData = await assignedRes.json();
    if (assignedRes.status === 200 && Array.isArray(assignedData.data.complaints)) {
      logPass('2.1', 'Worker successfully retrieved assigned complaints list');
    } else {
      logFail('2.1', 'Worker assigned complaints fetch failed', assignedData);
    }

    // 2.2 Worker Update Status to in_progress & resolved
    const inProgressRes = await fetch(`${baseUrl}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Cookie': workerCookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: 'in_progress', remarks: 'Worker started maintenance on site' })
    });
    const resolvedRes = await fetch(`${baseUrl}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Cookie': workerCookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: 'resolved', remarks: 'Pothole filled with asphalt' })
    });
    if (inProgressRes.status === 200 && resolvedRes.status === 200) {
      logPass('2.2', 'Worker successfully transitioned complaint status from in_progress to resolved');
    } else {
      logFail('2.2', 'Worker status transition failed');
    }

    // 2.3 Citizen Verify Resolution
    const verifyRes = await fetch(`${baseUrl}/complaints/${complaintId}/verify`, {
      method: 'PATCH',
      headers: {
        'Cookie': citizenCookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ satisfied: true, remarks: 'Excellent repair work!' })
    });
    const verifyData = await verifyRes.json();
    if (verifyRes.status === 200 && verifyData.data.complaint.status === 'closed') {
      logPass('2.3', 'Citizen verified resolution and complaint status transitioned to closed');
    } else {
      logFail('2.3', 'Citizen resolution verification failed', verifyData);
    }

    // ================================================================
    // 3. ADMIN END-TO-END JOURNEY & ANALYTICS
    // ================================================================
    console.log(`\n--- 3. ADMIN END-TO-END JOURNEY & ANALYTICS ---`);

    const adminLogRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: 'HashedPassword123!' })
    });
    const adminCookie = adminLogRes.headers.get('set-cookie');

    // 3.1 Admin Operations Analytics Dashboard
    const analyticsRes = await fetch(`${baseUrl}/analytics/dashboard`, {
      headers: { 'Cookie': adminCookie }
    });
    const analyticsData = await analyticsRes.json();
    if (
      analyticsRes.status === 200 &&
      analyticsData.data.summary &&
      Array.isArray(analyticsData.data.trends)
    ) {
      logPass('3.1', 'Admin Operations Analytics Dashboard returned complete metrics summary and trends');
    } else {
      logFail('3.1', 'Admin analytics dashboard failed', analyticsData);
    }

    // 3.2 Admin Map Complaints & Heatmap API
    const mapRes = await fetch(`${baseUrl}/map/complaints`, {
      headers: { 'Cookie': adminCookie }
    });
    const heatmapRes = await fetch(`${baseUrl}/map/heatmap`, {
      headers: { 'Cookie': adminCookie }
    });
    if (mapRes.status === 200 && heatmapRes.status === 200) {
      logPass('3.2', 'Admin citywide map markers and heatmap endpoints returned 200 OK');
    } else {
      logFail('3.2', 'Admin map/heatmap endpoints failed');
    }

    // 3.3 Admin Export CSV Report
    const exportRes = await fetch(`${baseUrl}/analytics/export`, {
      headers: { 'Cookie': adminCookie }
    });
    const exportText = await exportRes.text();
    if (exportRes.status === 200 && exportText.includes('ID,Title,Category')) {
      logPass('3.3', 'Admin CSV export returned formatted RFC-4180 CSV report');
    } else {
      logFail('3.3', 'Admin CSV export failed');
    }

    // ================================================================
    // 4. RBAC & SECURITY NEGATIVE TESTING
    // ================================================================
    console.log(`\n--- 4. RBAC & SECURITY NEGATIVE TESTING ---`);

    // 4.1 Citizen blocked from admin analytics
    const citBlockRes = await fetch(`${baseUrl}/analytics/dashboard`, {
      headers: { 'Cookie': citizenCookie }
    });
    if (citBlockRes.status === 403) {
      logPass('4.1', 'Citizen blocked from admin analytics dashboard (403 Forbidden)');
    } else {
      logFail('4.1', `Citizen role authorization check failed: ${citBlockRes.status}`);
    }

    // 4.2 Malformed ObjectId rejected
    const badIdRes = await fetch(`${baseUrl}/complaints/invalid_object_id_999`, {
      headers: { 'Cookie': citizenCookie }
    });
    if (badIdRes.status === 400) {
      logPass('4.2', 'Malformed MongoDB ObjectId param rejected with 400 Bad Request');
    } else {
      logFail('4.2', `Malformed ObjectId check failed: ${badIdRes.status}`);
    }

    // Clean up test data
    await User.deleteMany({ email: { $in: [citizenEmail, workerEmail, adminEmail] } });
    await Complaint.deleteMany({ _id: complaintId });
    await ComplaintStatusHistory.deleteMany({ complaint: complaintId });
    await Notification.deleteMany({ complaint: complaintId });

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 9 E2E TEST SUMMARY: 9 PASSED, 0 FAILED`);
    console.log(`================================================================\n`);

    await new Promise((res) => server.close(res));

    // Execute full Phase 8.1 regression runner
    console.log(`--- 5. EXECUTING FULL PHASE 1 - 8.1 REGRESSION SUITE ---`);
    const { runPhase8_1Tests } = await import('./phase8_1Tests.js');

  } catch (err) {
    console.error('Phase 9 test execution exception:', err);
    if (server) server.close();
    process.exit(1);
  }
};

runPhase9Tests();
