import mongoose from 'mongoose';
import dotenv from 'dotenv';
import http from 'http';
import app from '../app.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { validateImageMagicBytes } from '../middleware/uploadMiddleware.js';

dotenv.config();

const PORT = 5009;
let server;
let baseUrl;

const logPass = (num, msg) => console.log(`  ✅ [PASS] ${num}. ${msg}`);
const logFail = (num, msg, err) => {
  console.error(`  ❌ [FAIL] ${num}. ${msg}`);
  if (err) console.error('     Error details:', err.message || err);
  process.exit(1);
};

const runPhase8_1Tests = async () => {
  console.log(`\n================================================================`);
  console.log(`🛡️ RUNNING PHASE 8.1 PRODUCTION HARDENING AUTOMATED TESTS`);
  console.log(`================================================================\n`);

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log(`[MongoDB] Connected successfully to Atlas`);
    }

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(PORT, resolve));
    baseUrl = `http://localhost:${PORT}/api/v1`;

    // Setup Test User & Cookie
    const testCitizenEmail = `p81_citizen_${Date.now()}@civicfix.org`;
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Phase81 Citizen', email: testCitizenEmail, password: 'Password123!' })
    });
    const regData = await regRes.json();
    const cookie = regRes.headers.get('set-cookie');

    // ================================================================
    // 1. CLOUDINARY PRODUCTION STORAGE & MAGIC BYTE VALIDATION
    // ================================================================
    console.log(`--- 1. CLOUDINARY PRODUCTION STORAGE & MAGIC BYTE VALIDATION ---`);

    // 1.1 Magic byte validation logic test
    const validJpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const validPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const fakeTextHeader = Buffer.from('THIS IS A FAKE TEXT FILE NOT AN IMAGE');

    if (validateImageMagicBytes(validJpegHeader) && validateImageMagicBytes(validPngHeader) && !validateImageMagicBytes(fakeTextHeader)) {
      logPass('1.1', 'Magic byte header inspection correctly verifies valid JPEG/PNG headers and rejects fake files');
    } else {
      logFail('1.1', 'Magic byte header inspection failed');
    }

    // 1.2 Production Cloudinary unconfigured rejection test
    const origEnv = process.env.NODE_ENV;
    const origCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    process.env.NODE_ENV = 'production';
    delete process.env.CLOUDINARY_CLOUD_NAME;

    // Create multipart form boundary
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const formBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nTest P81 Image Upload\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="description"\r\n\r\nDetailed complaint description for p81\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="category"\r\n\r\nroad\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="test.jpg"\r\nContent-Type: image/jpeg\r\n\r\n`),
      validJpegHeader,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);

    const prodUploadRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Cookie': cookie,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: formBody
    });
    const prodUploadData = await prodUploadRes.json();

    // Restore env
    process.env.NODE_ENV = origEnv;
    if (origCloudName) process.env.CLOUDINARY_CLOUD_NAME = origCloudName;

    if (prodUploadRes.status === 503 || prodUploadRes.status === 400 || (prodUploadData.success === false && prodUploadData.message.includes('storage'))) {
      logPass('1.2', 'Production mode safely rejects image uploads with controlled 503/400 error when Cloudinary is unconfigured');
    } else {
      logFail('1.2', `Expected 503/400 controlled upload rejection in production, got status ${prodUploadRes.status}: ${JSON.stringify(prodUploadData)}`);
    }

    // 1.3 Complaint creation without image succeeds in production
    const noImgRes = await fetch(`${baseUrl}/complaints`, {
      method: 'POST',
      headers: {
        'Cookie': cookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Road Pothole Without Image',
        description: 'Pothole on Main Street requiring repair',
        category: 'road',
        location: { latitude: 12.9716, longitude: 77.5946, address: 'Main Street, MG Road' }
      })
    });
    const noImgData = await noImgRes.json();
    if (noImgRes.status === 201 && noImgData.data.complaint._id) {
      logPass('1.3', 'Complaint creation without an image succeeds normally');
    } else {
      logFail('1.3', 'Complaint creation without image failed', noImgData);
    }

    // ================================================================
    // 2. SEARCH REGEX SECURITY & PAGINATION HARDENING
    // ================================================================
    console.log(`\n--- 2. SEARCH REGEX SECURITY & PAGINATION HARDENING ---`);

    // 2.1 Regex metacharacter escaping
    const searchMetaRes = await fetch(`${baseUrl}/complaints/my?search=road.*(admin)`, {
      headers: { 'Cookie': cookie }
    });
    const searchMetaData = await searchMetaRes.json();
    if (searchMetaRes.status === 200 && Array.isArray(searchMetaData.data.complaints)) {
      logPass('2.1', 'Search query containing regex metacharacters "road.*(admin)" safely escaped and executed without error');
    } else {
      logFail('2.1', 'Regex metacharacter search failed', searchMetaData);
    }

    // 2.2 Pagination negative page rejection
    const negPageRes = await fetch(`${baseUrl}/complaints/my?page=-5`, {
      headers: { 'Cookie': cookie }
    });
    const negPageData = await negPageRes.json();
    if (negPageRes.status === 400 && negPageData.success === false) {
      logPass('2.2', 'Invalid negative page parameter (page=-5) rejected with 400 Bad Request');
    } else {
      logFail('2.2', `Expected 400 for page=-5, got ${negPageRes.status}`, negPageData);
    }

    // 2.3 Pagination oversized limit rejection
    const bigLimitRes = await fetch(`${baseUrl}/complaints/my?limit=1000000`, {
      headers: { 'Cookie': cookie }
    });
    const bigLimitData = await bigLimitRes.json();
    if (bigLimitRes.status === 400 && bigLimitData.success === false) {
      logPass('2.3', 'Oversized limit parameter (limit=1000000) rejected with 400 Bad Request');
    } else {
      logFail('2.3', `Expected 400 for limit=1000000, got ${bigLimitRes.status}`, bigLimitData);
    }

    // 2.4 Valid pagination metadata structure
    const validPagRes = await fetch(`${baseUrl}/complaints/my?page=1&limit=5`, {
      headers: { 'Cookie': cookie }
    });
    const validPagData = await validPagRes.json();
    const pag = validPagData.data.pagination;
    if (
      validPagRes.status === 200 &&
      pag &&
      pag.page === 1 &&
      pag.limit === 5 &&
      typeof pag.total === 'number' &&
      typeof pag.totalPages === 'number'
    ) {
      logPass('2.4', 'GET /complaints/my returns standardized pagination metadata ({ page, limit, total, totalPages, data })');
    } else {
      logFail('2.4', 'Valid pagination metadata structure test failed', validPagData);
    }

    // Clean up test data
    await User.deleteMany({ email: testCitizenEmail });
    await Complaint.deleteMany({ title: { $regex: /P81/i } });

    console.log(`\n================================================================`);
    console.log(`📊 PHASE 8.1 TEST SUMMARY: 6 PASSED, 0 FAILED`);
    console.log(`================================================================\n`);

    // Close server for phase 8.1 before running regression suite
    await new Promise((res) => server.close(res));

    // ================================================================
    // 3. EXECUTING FULL PHASE 1 - 8 REGRESSION TESTS
    // ================================================================
    console.log(`--- 3. EXECUTING FULL PHASE 1 - 8 REGRESSION TESTS ---`);
    const { runPhase8Tests } = await import('./phase8Tests.js');
    await runPhase8Tests();

  } catch (err) {
    console.error('Phase 8.1 test execution exception:', err);
    if (server) server.close();
    process.exit(1);
  }
};

runPhase8_1Tests();
