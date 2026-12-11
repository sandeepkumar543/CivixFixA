import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { ComplaintStatusHistory } from '../models/ComplaintStatusHistory.js';
import { ComplaintAnalysisService } from '../services/ai/complaintAnalysisService.js';
import { connectDB } from '../config/db.js';
import { runPhase3Tests } from './phase3Tests.js';

dotenv.config();

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api/v1';

export const runPhase4Tests = async () => {
  console.log('\n================================================================');
  console.log('🤖 RUNNING PHASE 4 AI INTELLIGENCE & REGRESSION AUTOMATED TESTS');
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
  const citizen1Email = `c1_p4_${ts}@civicfix.com`;
  const citizen2Email = `c2_p4_${ts}@civicfix.com`;
  const worker1Email = `w1_p4_${ts}@civicfix.com`;
  const adminEmail = `admin_p4_${ts}@civicfix.com`;
  const password = 'Password123!';

  let citizen1Cookie = '';
  let citizen2Cookie = '';
  let worker1Cookie = '';
  let adminCookie = '';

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
    // 1. UNIT & SERVICE LOGIC TESTS
    console.log('--- 1. AI SERVICE & VALIDATION UNIT TESTS ---');

    // Test 1.1: Result normalization with valid input
    const normalized1 = await ComplaintAnalysisService.validateAndNormalizeResult({
      category: 'road',
      priority: 'high',
      severity: 'critical',
      confidence: 0.94,
      summary: 'Dangerous pothole',
      reasoning: 'Road risk'
    });
    assert(
      normalized1.category === 'road' && normalized1.priority === 'high' && normalized1.severity === 'critical' && normalized1.confidence === 0.94,
      '1.1 AI service validates & normalizes compliant JSON'
    );

    // Test 1.2: Out-of-bounds confidence score validation
    const normalized2 = await ComplaintAnalysisService.validateAndNormalizeResult({
      category: 'road',
      priority: 'high',
      severity: 'critical',
      confidence: 1.85, // Invalid > 1.0
      summary: 'Pothole'
    });
    assert(normalized2.confidence <= 1.0 && normalized2.confidence >= 0.0, '1.2 Out-of-bounds confidence score safely corrected');

    // Test 1.3: Invalid category enum rejection & fallback
    const normalized3 = await ComplaintAnalysisService.validateAndNormalizeResult({
      category: 'super_fake_category',
      priority: 'medium',
      severity: 'moderate',
      confidence: 0.8
    });
    assert(normalized3.category === 'other', '1.3 Invalid AI category enum normalized to fallback "other"');

    // Setup DB records for API integration testing
    const dept = await Department.create({
      name: `Public Works Dept ${ts}`,
      code: `PWD_${ts}`,
      description: 'Roads & Infrastructure'
    });
    deptId = dept._id.toString();

    const c1 = await User.create({ name: 'Citizen One P4', email: citizen1Email, password, role: 'citizen' });
    citizen1Id = c1._id.toString();

    const c2 = await User.create({ name: 'Citizen Two P4', email: citizen2Email, password, role: 'citizen' });
    citizen2Id = c2._id.toString();

    const w1 = await User.create({ name: 'Worker One P4', email: worker1Email, password, role: 'worker', department: dept._id });
    worker1Id = w1._id.toString();

    const adm = await User.create({ name: 'Admin Boss P4', email: adminEmail, password, role: 'admin' });
    adminId = adm._id.toString();

    const getCookie = async (email) => {
      const res = await apiCall('POST', '/auth/login', { email, password });
      const cookieHeader = res.headers.get('set-cookie');
      return cookieHeader ? cookieHeader.split(';')[0] : '';
    };

    citizen1Cookie = await getCookie(citizen1Email);
    citizen2Cookie = await getCookie(citizen2Email);
    worker1Cookie = await getCookie(worker1Email);
    adminCookie = await getCookie(adminEmail);

    // Create a complaint as citizen
    const createRes = await apiCall(
      'POST',
      '/complaints',
      {
        title: 'Deep pothole causing vehicle damage',
        description: 'Road asphalt is severely cracked near the intersection after heavy rainfall.',
        category: 'road',
        priority: 'high',
        location: { latitude: 12.97, longitude: 77.59, address: '456 Ring Road' }
      },
      citizen1Cookie
    );

    complaint1Id = createRes.data?.data?.complaint?._id;
    assert(createRes.status === 201 && complaint1Id, '2.1 Complaint created & automatic AI analysis triggered');

    // Wait 500ms for async AI trigger to complete in background
    await new Promise((r) => setTimeout(r, 500));

    const complaintAfterAI = await Complaint.findById(complaint1Id);
    assert(
      complaintAfterAI?.aiAnalysis && ['completed', 'failed'].includes(complaintAfterAI.aiAnalysis.status),
      '2.2 AI analysis stored on complaint document'
    );

    console.log('\n--- 2. AI ENDPOINTS & AUTHORIZATION TESTS ---');

    // 2.3 Unauthenticated access rejected
    const unauthRes = await apiCall('POST', `/complaints/${complaint1Id}/analyze`);
    assert(unauthRes.status === 401, '2.3 Unauthenticated AI request rejected with 401');

    // 2.4 Citizen cannot trigger manual AI re-analysis
    const citizenTriggerRes = await apiCall('POST', `/complaints/${complaint1Id}/analyze`, {}, citizen1Cookie);
    assert(citizenTriggerRes.status === 403, '2.4 Citizen blocked from triggering AI re-analysis (403)');

    // 2.5 Worker cannot trigger manual AI re-analysis
    const workerTriggerRes = await apiCall('POST', `/complaints/${complaint1Id}/analyze`, {}, worker1Cookie);
    assert(workerTriggerRes.status === 403, '2.5 Worker blocked from triggering AI re-analysis (403)');

    // 2.6 Admin can trigger manual AI re-analysis
    const adminTriggerRes = await apiCall('POST', `/complaints/${complaint1Id}/analyze`, {}, adminCookie);
    assert(adminTriggerRes.status === 200 && adminTriggerRes.data?.data?.aiAnalysis, '2.6 Admin can trigger AI re-analysis (200)');

    // 2.7 Citizen can view AI analysis for own complaint
    const ownAIRes = await apiCall('GET', `/complaints/${complaint1Id}/ai-analysis`, null, citizen1Cookie);
    assert(ownAIRes.status === 200 && ownAIRes.data?.data?.aiAnalysis, '2.7 Citizen can view own complaint AI analysis');

    // 2.8 Citizen cannot view AI analysis for another citizen's complaint
    const otherAIRes = await apiCall('GET', `/complaints/${complaint1Id}/ai-analysis`, null, citizen2Cookie);
    assert(otherAIRes.status === 403, '2.8 Citizen blocked from viewing another user AI analysis (403)');

    console.log('\n--- 3. ADMIN AI REVIEW & AUDIT TRAIL TESTS ---');

    // 3.1 Citizen cannot submit AI review
    const citizenReviewRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/ai-review`,
      { category: 'road', priority: 'high', severity: 'critical' },
      citizen1Cookie
    );
    assert(citizenReviewRes.status === 403, '3.1 Citizen blocked from reviewing AI recommendations (403)');

    // 3.2 Admin can approve / modify AI analysis and update complaint fields
    const adminReviewRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/ai-review`,
      {
        category: 'road',
        priority: 'critical',
        severity: 'critical',
        departmentId: deptId,
        applyToComplaint: true,
        remarks: 'Admin approved AI recommendation for road pothole'
      },
      adminCookie
    );

    assert(
      adminReviewRes.status === 200 &&
        adminReviewRes.data?.data?.complaint?.priority === 'critical' &&
        adminReviewRes.data?.data?.aiAnalysis?.status === 'reviewed',
      '3.2 Admin can review AI recommendations and update complaint fields'
    );

    // 3.3 Audit trail created in ComplaintStatusHistory
    const historyCount = await ComplaintStatusHistory.countDocuments({ complaint: complaint1Id });
    assert(historyCount >= 2, `3.3 Audit record logged in status history (count: ${historyCount})`);

    // 3.4 Invalid priority in AI review rejected by validator
    const invalidReviewRes = await apiCall(
      'PATCH',
      `/complaints/${complaint1Id}/ai-review`,
      { priority: 'invalid_super_priority' },
      adminCookie
    );
    assert(invalidReviewRes.status === 400, '3.4 Invalid enum values in AI review body rejected (400)');

    // Cleanup Phase 4 test data
    await Complaint.deleteMany({ createdBy: { $in: [citizen1Id, citizen2Id] } });
    await ComplaintStatusHistory.deleteMany({ complaint: complaint1Id });
    await User.deleteMany({ email: { $in: [citizen1Email, citizen2Email, worker1Email, adminEmail] } });
    await Department.findByIdAndDelete(deptId);

    console.log('\n--- 4. EXECUTING FULL PHASE 1 - 3 REGRESSION TESTS ---');
    await runPhase3Tests();

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 4 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`================================================================\n`);
  } catch (err) {
    console.error('Fatal Phase 4 Test Error:', err);
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('phase4Tests.js')) {
  runPhase4Tests().then(() => process.exit(0));
}
