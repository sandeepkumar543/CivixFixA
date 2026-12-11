import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';

import { MainLayout } from './layouts/MainLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

import { ProtectedRoute, RoleRoute } from './routes/ProtectedRoute';
import PageLoader from './components/common/PageLoader';

// Standard Pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { CreateComplaint } from './pages/citizen/CreateComplaint';
import { MyComplaints } from './pages/citizen/MyComplaints';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ComplaintManagement } from './pages/admin/ComplaintManagement';
import { DepartmentManagement } from './pages/admin/DepartmentManagement';
import { ServicesDirectory } from './pages/public/ServicesDirectory';
import { PublicTrackComplaint } from './pages/public/PublicTrackComplaint';
import { AboutPortal } from './pages/public/AboutPortal';

// Lazy Loaded Pages
const ComplaintDetails = lazy(() =>
  import('./pages/citizen/ComplaintDetails').then((m) => ({ default: m.ComplaintDetails }))
);
const WorkerDashboard = lazy(() =>
  import('./pages/worker/WorkerDashboard').then((m) => ({ default: m.WorkerDashboard }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/admin/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const AdminMap = lazy(() =>
  import('./pages/admin/AdminMap').then((m) => ({ default: m.AdminMap }))
);
const WorkerManagement = lazy(() =>
  import('./pages/admin/WorkerManagement').then((m) => ({ default: m.WorkerManagement }))
);
const CitizenManagement = lazy(() =>
  import('./pages/admin/CitizenManagement').then((m) => ({ default: m.CitizenManagement }))
);
const AdminSettings = lazy(() =>
  import('./pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings }))
);
const AuditLogs = lazy(() =>
  import('./pages/admin/AuditLogs').then((m) => ({ default: m.AuditLogs }))
);
const Notifications = lazy(() =>
  import('./pages/notifications/Notifications').then((m) => ({ default: m.Notifications }))
);

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <NotificationProvider>
          <Router>
            <Suspense fallback={<PageLoader label="Loading Page Modules..." />}>
              <Routes>
                {/* Public Layout Routes */}
                <Route element={<MainLayout />}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/services" element={<ServicesDirectory />} />
                  <Route path="/track" element={<PublicTrackComplaint />} />
                  <Route path="/track/:ref" element={<PublicTrackComplaint />} />
                  <Route path="/about" element={<AboutPortal />} />
                  <Route path="/complaint/:id" element={<ComplaintDetails />} />
                </Route>

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />}>
                  {/* General Notifications Page */}
                  <Route element={<DashboardLayout />}>
                    <Route path="/notifications" element={<Notifications />} />
                  </Route>

                  {/* Citizen Routes */}
                  <Route element={<RoleRoute allowedRoles={['CITIZEN', 'ADMIN', 'WORKER']} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
                      <Route path="/citizen/my-complaints" element={<MyComplaints />} />
                      <Route path="/citizen/complaints" element={<MyComplaints />} />
                    </Route>
                    <Route element={<MainLayout />}>
                      <Route path="/citizen/create-complaint" element={<CreateComplaint />} />
                      <Route path="/citizen/complaints/new" element={<CreateComplaint />} />
                      <Route path="/citizen/complaints/:id" element={<ComplaintDetails />} />
                    </Route>
                  </Route>

                  {/* Worker Routes */}
                  <Route element={<RoleRoute allowedRoles={['WORKER', 'ADMIN']} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/worker/dashboard" element={<WorkerDashboard />} />
                      <Route path="/worker/assigned" element={<WorkerDashboard />} />
                      <Route path="/worker/complaints" element={<WorkerDashboard />} />
                    </Route>
                    <Route element={<MainLayout />}>
                      <Route path="/worker/complaints/:id" element={<ComplaintDetails />} />
                    </Route>
                  </Route>

                  {/* Admin Protected Routes */}
                  <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                    <Route element={<DashboardLayout />}>
                      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="/admin/dashboard" element={<AdminDashboard />} />
                      <Route path="/admin/map" element={<AdminMap />} />
                      <Route path="/admin/complaints" element={<ComplaintManagement />} />
                      <Route path="/admin/complaints/:id" element={<ComplaintDetails />} />
                      <Route path="/admin/workers" element={<WorkerManagement />} />
                      <Route path="/admin/users" element={<CitizenManagement />} />
                      <Route path="/admin/citizens" element={<CitizenManagement />} />
                      <Route path="/admin/departments" element={<DepartmentManagement />} />
                      <Route path="/admin/analytics" element={<AnalyticsPage />} />
                      <Route path="/admin/notifications" element={<Notifications />} />
                      <Route path="/admin/settings" element={<AdminSettings />} />
                      <Route path="/admin/audit-logs" element={<AuditLogs />} />
                    </Route>
                  </Route>
                </Route>

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Router>
        </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
