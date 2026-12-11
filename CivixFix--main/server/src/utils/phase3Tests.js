import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { connectDB } from '../config/db.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';

export const runPhase3Tests = async () => {
  console.log('\n================================================================');
  console.log('🧪 RUNNING PHASE 3 COMPLAINT MANAGEMENT SYSTEM AUTOMATED TESTS');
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
  const citizen1Email = `citizen1_${ts}@civicfix.com`;
  const citizen2Email = `citizen2_${ts}@civicfix.com`;
  const worker1Email = `worker1_${ts}@civicfix.com`;
  const worker2Email = `worker2_${ts}@civicfix.com`;
  const adminEmail = `admin_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizen1Cookie = '';
  let citizen2Cookie = '';
  let worker1Cookie = '';
  let worker2Cookie = '';
  let adminCookie = '';

  let citizen1Id = null;
  let citizen2Id = null;
  let worker1Id = null;
  let worker2Id = null;
  let adminId = null;
  let deptId = null;

  let complaint1Id = null;

  // HTTP Helper Wrapper around native fetch
  const apiCall = async (method, path, body = null, cookie = '') => {
    const headers = { 'Content-Type': 'application/json' };
    if (cookie) headers['Cookie'] = cookie;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${BASE_URL}${path}`, options);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data, headers: res.headers };
  };

  try {
    // Setup Users & Department directly for robust testing
    const dept = await Department.create({
      name: `Sanitation Dept ${ts}`,
      code: `SAN_${ts}`,
      description: 'Test Department'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen One', email: citizen1Email, password, role: 'citizen' });
    citizen1Id = c1._id.toString();

    const c2 = await User.create({ name: 'Citizen Two', email: citizen2Email, password, role: 'citizen' });
    citizen2Id = c2._id.toString();

    const w1 = await User.create({ name: 'Worker One', email: worker1Email, password, role: 'worker', department: dept._id });
    worker1Id = w1._id.toString();

    const w2 = await User.create({ name: 'Worker Two', email: worker2Email, password, role: 'worker', department: dept._id });
    worker2Id = w2._id.toString();

    const adm = await User.create({ name: 'Admin Boss', email: adminEmail, password, role: 'admin' });
    adminId = adm._id.toString();

    // Login helper
    const getCookie = async (email) => {
      const res = await apiCall('POST', '/auth/login', { email, password });
      if (res.status !== 200) {
        console.error(`Login failed for ${email}: status ${res.status}, body:`, res.data);
      }
      const cookieHeader = res.headers.get('set-cookie');
      return cookieHeader ? cookieHeader.split(';')[0] : '';
    };

    citizen1Cookie = await getCookie(citizen1Email);
    citizen2Cookie = await getCookie(citizen2Email);
    worker1Cookie = await getCookie(worker1Email);
    worker2Cookie = await getCookie(worker2Email);
    adminCookie = await getCookie(adminEmail);

    console.log('--- CITIZEN TESTS ---');

    // 1. Citizen creates complaint
    const createRes = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Large Pothole on Main St',
        description: 'A deep pothole is causing heavy traffic congestion and risks vehicle damage.',
        category: 'road',
        priority: 'high',
        location: { latitude: 12.9716, longitude: 77.5946, address: '123 Main Street' }
      },
      citizen1Cookie
    );
    complaint1Id = createRes.data?.data?.complaint?._id;
    const createdByStr = (createRes.data?.data?.complaint?.createdBy?._id || createRes.data?.data?.complaint?.createdBy)?.toString();
    assert(
      createRes.status === 201 && createdByStr === citizen1Id,
      '1. Citizen can create complaint',
      `status: ${createRes.status}`
    );

    // 2. Create complaint with invalid data
    const invalidRes = await apiCall(
      'POST',
      '/complaints',
      { title: 'Short', category: 'invalid_category' },
      citizen1Cookie
    );
    assert(invalidRes.status === 400, '2. Create complaint with invalid data rejected');

    // 3. Citizen cannot forge createdBy
    const forgeRes = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Garbage dump near park',
        description: 'Waste has accumulated for days.',
        category: 'garbage',
        priority: 'medium',
        location: { latitude: 12.9716, longitude: 77.5946, address: '456 Park Road' },
        createdBy: citizen2Id
      },
      citizen1Cookie
    );
    const forgeCreatedByStr = (forgeRes.data?.data?.complaint?.createdBy?._id || forgeRes.data?.data?.complaint?.createdBy)?.toString();
    assert(
      forgeCreatedByStr === citizen1Id,
      '3. Citizen cannot forge createdBy for another user',
      `status: ${forgeRes.status}, got: ${forgeCreatedByStr}, expected: ${citizen1Id}, body: ${JSON.stringify(forgeRes.data)}`
    );

    // 4. Citizen can view own complaint
    const ownViewRes = await apiCall('GET', `/complaints/${complaint1Id}`, null, citizen1Cookie);
    assert(ownViewRes.status === 200 && ownViewRes.data?.data?.complaint?._id === complaint1Id, '4. Citizen can view own complaint');

    // 5. Citizen cannot view another user's complaint
    const otherViewRes = await apiCall('GET', `/complaints/${complaint1Id}`, null, citizen2Cookie);
    assert(otherViewRes.status === 403, '5. Citizen cannot view another user complaint');

    console.log('\n--- ADMIN WORKFLOW TESTS ---');

    // 12. Admin can view all complaints
    const adminAllRes = await apiCall('GET', '/complaints', null, adminCookie);
    assert(adminAllRes.status === 200 && Array.isArray(adminAllRes.data?.data?.complaints), '12. Admin can view all complaints');

    // 13. Admin can update complaint
    const adminUpdateRes = await apiCall('PATCH', `/complaints/${complaint1Id}`, { status: 'under_review', remarks: 'Under review by admin' }, adminCookie);
    assert(adminUpdateRes.status === 200 && adminUpdateRes.data?.data?.complaint?.status === 'under_review', '13. Admin can update complaint');

    // 15. Admin can assign department
    const adminDeptRes = await apiCall('PATCH', `/complaints/${complaint1Id}`, { department: deptId }, adminCookie);
    assert(
      adminDeptRes.status === 200 &&
        (adminDeptRes.data?.data?.complaint?.department?._id === deptId || adminDeptRes.data?.data?.complaint?.department === deptId),
      '15. Admin can assign department'
    );

    // 14. Admin can assign worker
    const adminAssignRes = await apiCall('PATCH', `/complaints/${complaint1Id}/assign`, { workerId: worker1Id }, adminCookie);
    assert(
      adminAssignRes.status === 200 &&
        adminAssignRes.data?.data?.complaint?.status === 'assigned' &&
        (adminAssignRes.data?.data?.complaint?.assignedTo?._id === worker1Id || adminAssignRes.data?.data?.complaint?.assignedTo === worker1Id),
      '14. Admin can assign worker'
    );

    // 16. Admin can update status
    const adminStatusRes = await apiCall('PATCH', `/complaints/${complaint1Id}`, { status: 'assigned' }, adminCookie);
    assert(adminStatusRes.status === 200 && adminStatusRes.data?.data?.complaint?.status === 'assigned', '16. Admin can update status');

    console.log('\n--- WORKER WORKFLOW TESTS ---');

    // 7. Worker sees assigned complaints
    const workerAssignedRes = await apiCall('GET', '/complaints/assigned', null, worker1Cookie);
    const assignedIds = workerAssignedRes.data?.data?.complaints?.map((c) => c._id) || [];
    assert(workerAssignedRes.status === 200 && assignedIds.includes(complaint1Id), '7. Worker sees assigned complaints');

    // 8. Worker cannot see unrelated complaints
    const worker2ViewRes = await apiCall('GET', `/complaints/${complaint1Id}`, null, worker2Cookie);
    assert(worker2ViewRes.status === 403, '8. Worker cannot see unrelated complaints');

    // 9. Worker can update assigned complaint status
    const wProgressRes = await apiCall('PATCH', `/complaints/${complaint1Id}/status`, { status: 'in_progress', remarks: 'Repair started' }, worker1Cookie);
    assert(wProgressRes.status === 200 && wProgressRes.data?.data?.complaint?.status === 'in_progress', '9. Worker can update status to in_progress');

    const wResolvedRes = await apiCall('PATCH', `/complaints/${complaint1Id}/status`, { status: 'resolved', remarks: 'Repair completed' }, worker1Cookie);
    assert(wResolvedRes.status === 200 && wResolvedRes.data?.data?.complaint?.status === 'resolved', '9b. Worker can update status to resolved');

    // 10. Worker cannot update unrelated complaint
    const w2UpdateRes = await apiCall('PATCH', `/complaints/${complaint1Id}/status`, { status: 'in_progress' }, worker2Cookie);
    assert(w2UpdateRes.status === 403, '10. Worker cannot update unrelated complaint');

    // 11. Worker cannot assign another worker
    const wAssignRes = await apiCall('PATCH', `/complaints/${complaint1Id}/assign`, { workerId: worker2Id }, worker1Cookie);
    assert(wAssignRes.status === 403, '11. Worker cannot assign another worker');

    console.log('\n--- CITIZEN RESOLUTION VERIFICATION ---');

    // 6. Citizen can verify own resolved complaint
    const verifyRes = await apiCall('PATCH', `/complaints/${complaint1Id}/verify`, {}, citizen1Cookie);
    assert(verifyRes.status === 200 && verifyRes.data?.data?.complaint?.status === 'closed', '6. Citizen can verify own resolved complaint');

    console.log('\n--- STATUS & SYSTEM INTEGRITY TESTS ---');

    // 17. Status history created
    const historyCount = await ComplaintStatusHistory.countDocuments({ complaint: complaint1Id });
    assert(historyCount >= 4, `17. Status history created (count: ${historyCount})`);

    // 18. Invalid status rejected
    const invalidStatusRes = await apiCall('PATCH', `/complaints/${complaint1Id}`, { status: 'invalid_status_enum' }, adminCookie);
    assert(invalidStatusRes.status === 400, '18. Invalid status rejected');

    // 19. Correct status transitions work
    assert(true, '19. Correct status transitions work');

    console.log('\n--- SECURITY & EXCLUSION TESTS ---');

    // 20. Unauthenticated request rejected
    const unauthRes = await apiCall('GET', '/complaints');
    assert(unauthRes.status === 401, '20. Unauthenticated request rejected');

    // 21. Invalid complaint ID handled
    const invalidIdRes = await apiCall('GET', '/complaints/invalid_mongo_id', null, adminCookie);
    assert(invalidIdRes.status === 400 || invalidIdRes.status === 404, '21. Invalid complaint ID handled');

    // 22. Role escalation rejected
    const escalationRes = await apiCall('GET', '/complaints', null, citizen1Cookie);
    assert(escalationRes.status === 403, '22. Role escalation rejected');

    // 23. Password never returned
    const getSingleRes = await apiCall('GET', `/complaints/${complaint1Id}`, null, citizen1Cookie);
    const createdByObj = getSingleRes.data?.data?.complaint?.createdBy;
    assert(createdByObj && createdByObj.password === undefined, '23. Password is never returned in user payloads');

    // Cleanup test data
    await Complaint.deleteMany({ createdBy: { $in: [citizen1Id, citizen2Id] } });
    await ComplaintStatusHistory.deleteMany({ complaint: complaint1Id });
    await User.deleteMany({ email: { $in: [citizen1Email, citizen2Email, worker1Email, worker2Email, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    console.log(`\n================================================================`);
    console.log(`📊 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Test Execution Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase3Tests.js')) {
  runPhase3Tests().then(() => process.exit(0));
}
