import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { io as ioClient } from '../../../client/node_modules/socket.io-client/build/esm/index.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { Notification } from '../models/Notification.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { connectDB } from '../config/db.js';
import { runPhase4Tests } from './phase4Tests.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';
const SOCKET_URL = process.env.TEST_SOCKET_URL || 'http://localhost:5000';

export const runPhase5Tests = async () => {
  console.log('\n================================================================');
  console.log('🔔 RUNNING PHASE 5 REAL-TIME NOTIFICATIONS & TRACKING TESTS');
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
  const citizen1Email = `c1_p5_${ts}@civicfix.com`;
  const citizen2Email = `c2_p5_${ts}@civicfix.com`;
  const worker1Email = `w1_p5_${ts}@civicfix.com`;
  const adminEmail = `admin_p5_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizen1Cookie = '';
  let citizen2Cookie = '';
  let worker1Cookie = '';
  let adminCookie = '';

  let citizen1Token = '';
  let citizen2Token = '';

  let citizen1Id = null;
  let citizen2Id = null;
  let worker1Id = null;
  let adminId = null;
  let deptId = null;
  let complaint1Id = null;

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
    // Setup DB records
    const dept = await Department.create({
      name: `Sanitation Dept ${ts}`,
      code: `SAN_${ts}`,
      description: 'Sanitation & Waste Management'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen One P5', email: citizen1Email, password, role: 'citizen' });
    citizen1Id = c1._id.toString();

    const c2 = await User.create({ name: 'Citizen Two P5', email: citizen2Email, password, role: 'citizen' });
    citizen2Id = c2._id.toString();

    const w1 = await User.create({ name: 'Worker One P5', email: worker1Email, password, role: 'worker', department: dept._id });
    worker1Id = w1._id.toString();

    const adm = await User.create({ name: 'Admin Boss P5', email: adminEmail, password, role: 'admin' });
    adminId = adm._id.toString();

    // Robust login helper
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

    const loginC1 = await loginUser(citizen1Email);
    citizen1Cookie = loginC1.cookie;
    citizen1Token = loginC1.token;

    const loginC2 = await loginUser(citizen2Email);
    citizen2Cookie = loginC2.cookie;
    citizen2Token = loginC2.token;

    const loginW1 = await loginUser(worker1Email);
    worker1Cookie = loginW1.cookie;

    const loginAdm = await loginUser(adminEmail);
    adminCookie = loginAdm.cookie;

    // ----------------------------------------------------------------
    // SECTION 1: NOTIFICATION MODEL & REST APIS
    // ----------------------------------------------------------------
    console.log('--- 1. NOTIFICATION REST APIS & IDOR SECURITY ---');

    // 1.1 Create test notification directly
    const notif1 = await Notification.create({
      recipient: citizen1Id,
      type: 'complaint_created',
      title: 'Complaint Registered',
      message: 'Your complaint was registered successfully.',
      isRead: false
    });
    assert(notif1._id, '1.1 Notification model creates document with required fields');

    // 1.2 GET /api/v1/notifications for citizen 1
    const getNotifRes = await apiCall('GET', '/notifications', null, citizen1Cookie);
    assert(
      getNotifRes.status === 200 && getNotifRes.data?.data?.notifications?.length >= 1,
      '1.2 GET /notifications retrieves list for authenticated user'
    );

    // 1.3 GET /api/v1/notifications/unread-count
    const unreadRes = await apiCall('GET', '/notifications/unread-count', null, citizen1Cookie);
    assert(
      unreadRes.status === 200 && unreadRes.data?.data?.count >= 1,
      '1.3 GET /notifications/unread-count returns correct unread count'
    );

    // 1.4 IDOR Protection: Citizen 2 cannot mark Citizen 1's notification as read
    const idorRes = await apiCall('PATCH', `/notifications/${notif1._id}/read`, {}, citizen2Cookie);
    assert(idorRes.status === 404 || idorRes.status === 403, '1.4 IDOR Protection: User cannot modify another user notification (404/403)');

    // 1.5 Citizen 1 marks own notification as read
    const markReadRes = await apiCall('PATCH', `/notifications/${notif1._id}/read`, {}, citizen1Cookie);
    assert(
      markReadRes.status === 200 && markReadRes.data?.data?.notification?.isRead === true,
      '1.5 User can mark own notification as read'
    );

    // 1.6 Mark all as read
    await Notification.create({
      recipient: citizen1Id,
      type: 'status_changed',
      title: 'Status Updated',
      message: 'Status updated to IN_PROGRESS',
      isRead: false
    });
    const markAllRes = await apiCall('PATCH', '/notifications/read-all', {}, citizen1Cookie);
    assert(markAllRes.status === 200, '1.6 Mark all notifications as read succeeds');

    const unreadAfterMarkAll = await Notification.countDocuments({ recipient: citizen1Id, isRead: false });
    assert(unreadAfterMarkAll === 0, '1.7 All notifications successfully updated to isRead: true');

    // ----------------------------------------------------------------
    // SECTION 2: E2E EVENT-DRIVEN NOTIFICATIONS & SOCKET ISOLATION
    // ----------------------------------------------------------------
    console.log('\n--- 2. END-TO-END NOTIFICATIONS & SOCKET ROOM ISOLATION ---');

    // Setup sockets for Citizen 1 and Citizen 2
    const socket1 = ioClient(SOCKET_URL, {
      auth: { token: citizen1Token },
      extraHeaders: { Authorization: `Bearer ${citizen1Token}` },
      transports: ['websocket', 'polling'],
      reconnection: false
    });

    const socket2 = ioClient(SOCKET_URL, {
      auth: { token: citizen2Token },
      extraHeaders: { Authorization: `Bearer ${citizen2Token}` },
      transports: ['websocket', 'polling'],
      reconnection: false
    });

    await new Promise((resolve) => setTimeout(resolve, 800));

    let c1ReceivedNotif = null;
    let c2ReceivedNotif = null;

    socket1.on('notification:new', (data) => {
      c1ReceivedNotif = data;
    });

    socket2.on('notification:new', (data) => {
      c2ReceivedNotif = data;
    });

    // 2.1 Citizen 1 creates a complaint -> triggers complaint_created notification
    const createRes = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Overflowing garbage bin on 5th Main',
        description: 'Trash has spilled onto sidewalk blocking pedestrian traffic.',
        category: 'garbage',
        priority: 'high',
        location: { latitude: 12.97, longitude: 77.59, address: '5th Main Rd' }
      },
      citizen1Cookie
    );

    complaint1Id = createRes.data?.data?.complaint?._id;
    assert(
      createRes.status === 201 && complaint1Id,
      '2.1 Complaint created successfully',
      `status: ${createRes.status}, msg: ${createRes.data?.message}`
    );

    await new Promise((resolve) => setTimeout(resolve, 1000));

    assert(
      c1ReceivedNotif !== null && (c1ReceivedNotif.type === 'complaint_created' || c1ReceivedNotif.type === 'ai_analysis_completed'),
      '2.2 Socket.IO real-time event notification received by creator'
    );
    assert(c2ReceivedNotif === null, '2.3 Room Isolation: Unrelated citizen socket received 0 notifications');

    // 2.4 Test complaint room tracking isolation
    socket1.emit('complaint:join', complaint1Id);
    socket2.emit('complaint:join', complaint1Id);

    await new Promise((resolve) => setTimeout(resolve, 400));

    let c1UpdatedEvent = null;
    let c2UpdatedEvent = null;

    socket1.on('complaint:updated', (data) => {
      c1UpdatedEvent = data;
    });

    socket2.on('complaint:updated', (data) => {
      c2UpdatedEvent = data;
    });

    // 2.5 Admin assigns worker -> triggers complaint_assigned notification
    const assignRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/assign`,
      { workerId: worker1Id },
      adminCookie
    );
    assert(
      assignRes.status === 200,
      '2.5 Admin assigns complaint to worker',
      `status: ${assignRes.status}, msg: ${assignRes.data?.message}`
    );

    await new Promise((resolve) => setTimeout(resolve, 800));

    assert(c1UpdatedEvent !== null, '2.6 Authorized socket received complaint:updated room event');
    assert(c2UpdatedEvent === null, '2.7 Room Isolation: Unauthorized citizen blocked from joining complaint room');

    // 2.8 Worker updates status to in_progress
    const statusRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/status`,
      { status: 'in_progress', remarks: 'Work crew dispatched to location' },
      worker1Cookie
    );
    assert(
      statusRes.status === 200,
      '2.8 Worker updates complaint status to in_progress',
      `status: ${statusRes.status}, msg: ${statusRes.data?.message}`
    );

    // 2.9 Worker updates status to resolved
    const resolveRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/status`,
      { status: 'resolved', remarks: 'Garbage cleaned up and bin sanitized' },
      worker1Cookie
    );
    assert(
      resolveRes.status === 200,
      '2.9 Worker resolves complaint',
      `status: ${resolveRes.status}, msg: ${resolveRes.data?.message}`
    );

    // 2.10 Citizen verifies complaint resolution
    const verifyRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/verify`,
      { satisfied: true, remarks: 'Great job!' },
      citizen1Cookie
    );
    assert(
      verifyRes.status === 200,
      '2.10 Citizen verifies resolution',
      `status: ${verifyRes.status}, msg: ${verifyRes.data?.message}`
    );

    // Check notifications generated for citizen 1
    const notifCount = await Notification.countDocuments({ recipient: citizen1Id });
    assert(notifCount >= 3, `2.11 Full E2E complaint event notifications logged for citizen (Count: ${notifCount})`);

    // Clean up Sockets
    socket1.disconnect();
    socket2.disconnect();

    // Clean up Phase 5 test DB documents
    await Notification.deleteMany({ recipient: { $in: [citizen1Id, citizen2Id, worker1Id, adminId] } });
    await Complaint.deleteMany({ createdBy: { $in: [citizen1Id, citizen2Id] } });
    await ComplaintStatusHistory.deleteMany({ complaint: complaint1Id });
    await User.deleteMany({ email: { $in: [citizen1Email, citizen2Email, worker1Email, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    // ----------------------------------------------------------------
    // SECTION 3: EXECUTING FULL PHASE 1-4 REGRESSION SUITES
    // ----------------------------------------------------------------
    console.log('\n--- 3. EXECUTING FULL PHASE 1 - 4 REGRESSION TESTS ---');
    await runPhase4Tests();

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 5 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Phase 5 Test Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase5Tests.js')) {
  runPhase5Tests().then(() => process.exit(0));
}
