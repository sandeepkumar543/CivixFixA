# CivicFix — Production Deployment & Operations Guide

This guide provides step-by-step instructions for deploying, configuring, monitoring, and operating the **CivicFix** platform in production environments.

---

## 📋 Prerequisites

Before deploying CivicFix, ensure you have:

1. **Node.js**: v18.x or v20.x LTS installed.
2. **MongoDB Atlas**: A production MongoDB Atlas cluster with network access IP whitelist configured.
3. **Cloudinary Account**: Cloudinary Cloud Name, API Key, and API Secret for image hosting.
4. **Google Gemini API Key**: API key for Gemini Flash AI complaint intelligence engine.
5. **Hosting Services**:
   - Backend: Render / Railway / AWS EC2 / Google Cloud Run / Docker.
   - Frontend: Vercel / Netlify / Render Static / AWS CloudFront.

---

## ⚙️ Environment Variables

### Backend Configuration (`server/.env`)

```env
PORT=5000
NODE_ENV=production

# MongoDB Connection String (Atlas cluster)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/civicfix?retryWrites=true&w=majority

# Database Seeding (Set false in production)
SEED_DATABASE=false

# Authentication & JWT Security
JWT_SECRET=your_super_strong_random_jwt_secret_key_production
JWT_EXPIRES_IN=7d

# Cloudinary Storage Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
MAX_IMAGE_SIZE_MB=5

# Gemini AI API Engine
GEMINI_API_KEY=your_gemini_api_key

# Production Frontend Client URL (For CORS & HTTP-Only Cookie SameSite matching)
CLIENT_URL=https://your-civicfix-domain.com
```

### Frontend Configuration (`client/.env`)

```env
# Production Backend API Endpoint URL
VITE_API_URL=https://api.your-civicfix-domain.com/api/v1
```

---

## 🚀 Deployment Instructions

### 1. Backend Deployment (Node.js / Express)

1. **Install Dependencies**:
   ```bash
   cd server
   npm install --production
   ```
2. **Start Server**:
   ```bash
   npm start
   ```
   *Note: In production hosting environments (e.g. Render / Railway), set the build command to `npm install` and start command to `npm start`.*

### 2. Frontend Deployment (React / Vite)

1. **Build Production Bundle**:
   ```bash
   cd client
   npm install
   npm run build
   ```
2. **Deploy Build Directory**:
   - The compiled static files located in `client/dist` are ready to serve.
   - Ensure Single Page Application (SPA) fallback redirect is configured (route `/*` to `index.html`).

---

## 🛡️ Production Security & Architecture Audit

1. **HTTP-Only Cookie Authentication**:
   - The authentication token (`civicfix_token`) is transmitted exclusively via `httpOnly`, `secure`, and `sameSite=lax` cookies.
   - `localStorage` and `sessionStorage` contain **zero** JWT tokens.
2. **Strict CORS**:
   - Restricted to `CLIENT_URL` with `credentials: true`.
3. **Defense-in-Depth Security**:
   - `helmet` security headers enabled across API endpoints.
   - ObjectId parameter validation rejecting malformed IDs before database queries execute.
   - Rate limiting applied to authentication, complaint creation, AI analysis, and export routes.
   - Regex escaping on complaint search to prevent NoSQL injection.
   - File magic byte header verification for JPEG, PNG, and WebP uploads.
4. **Cloudinary Safeguards**:
   - In `NODE_ENV=production`, if Cloudinary credentials are missing, image uploads return a controlled HTTP 53 error (`Image storage is currently unavailable`). Complaints without images succeed normally.

---

## 🩺 Monitoring & Health Check

- **Health Check API**: `GET /api/v1/health`
- **Expected Response**:
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-09-06T03:00:00.000Z"
  }
  ```

---

## 🔄 Rollback Procedure

If a production incident occurs:

1. **Identify Last Known-Good Commit**:
   ```bash
   git log --oneline -n 5
   ```
2. **Redeploy Backend & Frontend**:
   ```bash
   git checkout <last-stable-commit-hash>
   cd server && npm install && npm start
   cd ../client && npm install && npm run build
   ```
3. **Verify Health Endpoint & System Status**:
   - Run health check: `curl -s https://api.your-civicfix-domain.com/api/v1/health`
   - Test login and complaint submission.
