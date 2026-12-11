import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { io as ioClient } from '../../../client/node_modules/socket.io-client/build/esm/index.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { connectDB } from '../config/db.js';
import { runPhase5Tests } from './phase5Tests.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';
const SOCKET_URL = process.env.TEST_SOCKET_URL || 'http://localhost:5000';

export const runPhase6Tests = async () => {
  console.log('\n================================================================');
  console.log('🗺️ RUNNING PHASE 6 MAPS, GPS & GEOSPATIAL AUTOMATED TESTS');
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
  const citizen1Email = `c1_p6_${ts}@civicfix.com`;
  const citizen2Email = `c2_p6_${ts}@civicfix.com`;
  const adminEmail = `admin_p6_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizen1Cookie = '';
  let citizen2Cookie = '';
  let adminCookie = '';

  let citizen1Token = '';

  let citizen1Id = null;
  let citizen2Id = null;
  let adminId = null;
  let deptId = null;
  let complaint1Id = null;
  let complaint2Id = null;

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
      name: `Public Safety Dept ${ts}`,
      code: `PSD_${ts}`,
      description: 'Public Safety & Emergency Infrastructure'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen One P6', email: citizen1Email, password, role: 'citizen' });
    citizen1Id = c1._id.toString();

    const c2 = await User.create({ name: 'Citizen Two P6', email: citizen2Email, password, role: 'citizen' });
    citizen2Id = c2._id.toString();

    const adm = await User.create({ name: 'Admin Boss P6', email: adminEmail, password, role: 'admin' });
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

    const loginC1 = await loginUser(citizen1Email);
    citizen1Cookie = loginC1.cookie;
    citizen1Token = loginC1.token;

    const loginC2 = await loginUser(citizen2Email);
    citizen2Cookie = loginC2.cookie;

    const loginAdm = await loginUser(adminEmail);
    adminCookie = loginAdm.cookie;

    // ----------------------------------------------------------------
    // SECTION 1: LOCATION VALIDATION & GEOJSON SCHEMA
    // ----------------------------------------------------------------
    console.log('--- 1. LOCATION VALIDATION & GEOJSON MODEL TESTS ---');

    // 1.1 Create complaint with valid location & verify GeoJSON coordinates ordering [lon, lat]
    const createRes1 = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Water pipe burst at Central Junction',
        description: 'Clean drinking water is flooding the street.',
        category: 'water',
        priority: 'critical',
        location: { latitude: 12.9716, longitude: 77.5946, address: 'Central Junction, Mg Road' }
      },
      citizen1Cookie
    );

    complaint1Id = createRes1.data?.data?.complaint?._id;
    assert(createRes1.status === 201 && complaint1Id, '1.1 Complaint created with valid location coordinates');

    const dbComplaint1 = await Complaint.findById(complaint1Id);
    assert(
      dbComplaint1?.geoLocation?.type === 'Point' &&
        dbComplaint1.geoLocation.coordinates[0] === 77.5946 &&
        dbComplaint1.geoLocation.coordinates[1] === 12.9716,
      '1.2 GeoJSON coordinates automatically formatted as [longitude, latitude]'
    );

    // 1.3 Create second complaint for citizen 2 in a nearby location
    const createRes2 = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Fallen tree branch blocking lane',
        description: 'Tree branch broke after thunderstorm.',
        category: 'road',
        priority: 'high',
        location: { latitude: 12.975, longitude: 77.598, address: '4th Cross Street' }
      },
      citizen2Cookie
    );
    complaint2Id = createRes2.data?.data?.complaint?._id;

    // ----------------------------------------------------------------
    // SECTION 2: GEOSPATIAL REST APIS & RADIUS QUERIES
    // ----------------------------------------------------------------
    console.log('\n--- 2. GEOSPATIAL REST APIS & MAP ENDPOINTS ---');

    // 2.1 Admin GET /api/v1/map/complaints retrieves citywide map data
    const adminMapRes = await apiCall('GET', '/map/complaints', null, adminCookie);
    assert(
      adminMapRes.status === 200 && adminMapRes.data?.data?.complaints?.length >= 2,
      '2.1 Admin GET /map/complaints retrieves citywide complaint markers & summary'
    );

    // 2.2 GET /api/v1/map/nearby with valid radius
    const nearbyRes = await apiCall('GET', '/map/nearby?latitude=12.9716&longitude=77.5946&radius=5000', null, adminCookie);
    assert(
      nearbyRes.status === 200 && nearbyRes.data?.data?.complaints?.length >= 1,
      '2.2 GET /map/nearby radius query returns complaints within 5km radius'
    );

    // 2.3 GET /api/v1/map/nearby with invalid latitude rejected
    const invalidLatRes = await apiCall('GET', '/map/nearby?latitude=150&longitude=77.5946', null, adminCookie);
    assert(invalidLatRes.status === 400, '2.3 Out-of-bounds latitude (150) rejected with 400');

    // 2.4 Admin GET /api/v1/map/heatmap retrieves density weight points
    const heatmapRes = await apiCall('GET', '/map/heatmap', null, adminCookie);
    assert(
      heatmapRes.status === 200 && Array.isArray(heatmapRes.data?.data?.points) && heatmapRes.data.data.points.length >= 2,
      '2.4 Admin GET /map/heatmap returns density weighted coordinate points [lat, lng, weight]'
    );

    // ----------------------------------------------------------------
    // SECTION 3: ROLE-BASED ACCESS & IDOR SECURITY
    // ----------------------------------------------------------------
    console.log('\n--- 3. ROLE-BASED ACCESS & IDOR SECURITY ---');

    // 3.1 Citizen blocked from accessing Admin Heatmap API
    const citizenHeatmapRes = await apiCall('GET', '/map/heatmap', null, citizen1Cookie);
    assert(citizenHeatmapRes.status === 403, '3.1 Citizen blocked from admin heatmap endpoint (403 Forbidden)');

    // 3.2 Citizen GET /map/complaints sees ONLY their own complaint locations
    const citizenMapRes = await apiCall('GET', '/map/complaints', null, citizen1Cookie);
    const hasOtherCitizenLocation = citizenMapRes.data?.data?.complaints?.some(
      (c) => (c.createdBy?._id || c.createdBy)?.toString() === citizen2Id
    );
    assert(
      citizenMapRes.status === 200 && !hasOtherCitizenLocation,
      '3.2 IDOR Security: Citizen GET /map/complaints strictly scoped to own complaint markers'
    );

    // ----------------------------------------------------------------
    // SECTION 4: REAL-TIME SOCKET MAP UPDATES
    // ----------------------------------------------------------------
    console.log('\n--- 4. SOCKET.IO REAL-TIME MAP UPDATE INTEGRATION ---');

    const socket1 = ioClient(SOCKET_URL, {
      auth: { token: citizen1Token },
      extraHeaders: { Authorization: `Bearer ${citizen1Token}` },
      transports: ['websocket', 'polling'],
      reconnection: false
    });

    await new Promise((resolve) => setTimeout(resolve, 500));

    socket1.emit('complaint:join', complaint1Id);

    let mapUpdateEvent = null;
    socket1.on('complaint:updated', (data) => {
      mapUpdateEvent = data;
    });

    // Admin updates complaint category/priority -> emits complaint:updated
    await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}`,
      { priority: 'critical', remarks: 'Escalated priority on map' },
      adminCookie
    );

    await new Promise((resolve) => setTimeout(resolve, 800));

    assert(mapUpdateEvent !== null, '4.1 Socket.IO complaint:updated event received for real-time map pin update');

    socket1.disconnect();

    // Clean up Phase 6 test DB documents
    await Complaint.deleteMany({ createdBy: { $in: [citizen1Id, citizen2Id] } });
    await ComplaintStatusHistory.deleteMany({ complaint: { $in: [complaint1Id, complaint2Id] } });
    await User.deleteMany({ email: { $in: [citizen1Email, citizen2Email, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    // ----------------------------------------------------------------
    // SECTION 5: EXECUTING FULL REGRESSION TESTS (PHASES 1 - 5)
    // ----------------------------------------------------------------
    console.log('\n--- 5. EXECUTING FULL PHASE 1 - 5 REGRESSION TESTS ---');
    await runPhase5Tests();

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 6 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Phase 6 Test Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase6Tests.js')) {
  runPhase6Tests().then(() => process.exit(0));
}
