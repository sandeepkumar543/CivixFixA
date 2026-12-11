# CivicFix — Smart Civic Complaint & Resolution Platform

CivicFix is a modern full-stack web application for smart civic complaint registration, AI-powered triage and classification, real-time notification tracking, worker assignment workflows, geospatial heatmaps, and admin operations analytics.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6 (with `React.lazy` code-splitting & route-level Suspense)
- **Charts & Data**: Recharts
- **Maps**: Leaflet + React-Leaflet
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js + Express.js
- **Database**: MongoDB Atlas + Mongoose
- **Real-Time WebSockets**: Socket.IO
- **AI Engine**: Google Gemini API (`@google/generative-ai`)
- **Image Uploads**: Multer memory storage + Cloudinary API stream upload
- **Security & Headers**: Helmet, Express Rate Limit, Cookie Parser

---

## ✨ Features Implemented (Phases 1 – 9)

1. **Authentication & Authorization (RBAC)**:
   - Citizen, Worker, and Admin role-based authorization.
   - Pure HTTP-only cookie authentication (`civicfix_token`) with `sameSite=lax` and `secure` support.
2. **Complaint Management System**:
   - Create, list, search, filter, paginate, and track civic complaint tickets.
   - Status history audit log (Submitted $\rightarrow$ Under Review $\rightarrow$ Assigned $\rightarrow$ In Progress $\rightarrow$ Resolved $\rightarrow$ Closed).
3. **AI Complaint Intelligence (Gemini AI)**:
   - Automated category suggestion, priority score assessment, severity detection, and department routing.
   - Admin AI review workflow and audit trail.
4. **Real-Time Notifications & Tracking**:
   - Socket.IO web-sockets notifying users instantly when ticket status or assignment changes.
   - Granular room isolation (`user:id`, `complaint:id`, `role:admin`).
5. **Maps, GPS & Geospatial Heatmaps**:
   - GeoJSON location queries, 5km radius search, interactive markers, and density-weighted heatmap.
6. **Advanced Operations Analytics**:
   - Aggregated KPI cards, trend charts, department throughput, worker productivity leaderboards, and RFC-4180 CSV export.
7. **Production Security & Hardening**:
   - File signature magic byte validation (JPEG, PNG, WebP).
   - Regex escaping on search inputs to prevent NoSQL injection.
   - Strict pagination limits (`page >= 1`, `1 <= limit <= 100`).
   - Production Cloudinary safeguards (safe 503 error when unconfigured).
   - 77% frontend main bundle size reduction (down to ~212 KB).

---

## 🚦 Getting Started Locally

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas cluster URI or local MongoDB instance

### Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT_SECRET
npm run dev
```
Backend API will start at `http://localhost:5000`.

### Frontend Setup
```bash
cd client
npm install
npm run dev
```
Frontend client will start at `http://localhost:5173`.

---

## 🧪 Running Automated Tests

To execute the full automated regression suite (Phases 3–9):

```bash
cd server
node src/utils/phase9Tests.js
```

---

## 📄 License & Documentation

Refer to [docs/DEPLOYMENT.md](file:///c:/Users/user/Desktop/CivicFix/docs/DEPLOYMENT.md) for production deployment instructions and operations guides.
