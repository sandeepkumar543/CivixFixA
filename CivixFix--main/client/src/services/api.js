import axios from 'axios';

const RAW_API_URL = (
  import.meta.env.VITE_API_URL || 'https://civixfix-backend.onrender.com'
).replace(/\/+$/, '');

export const API_ORIGIN = RAW_API_URL.replace(/\/api\/v1$/, '');
export const API_BASE_URL = RAW_API_URL.endsWith('/api/v1')
  ? RAW_API_URL
  : `${RAW_API_URL}/api/v1`;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    // Send Bearer token fallback for cross-origin browsers where third-party cookies are blocked
    const token = localStorage.getItem('civicfix_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || 'API request failed';
    if (error.response?.status === 401) {
      localStorage.removeItem('civicfix_user');
      localStorage.removeItem('civicfix_token');
    }
    return Promise.reject(new Error(message));
  }
);

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me')
};

export const complaintService = {
  createComplaint: (data) => {
    if (data instanceof FormData) {
      return api.post('/complaints', data, {
        headers: { 'Content-Type': undefined }
      });
    }
    return api.post('/complaints', data);
  },
  getMyComplaints: (params) => api.get('/complaints/my', { params }),
  getComplaintById: (id) => api.get(`/complaints/${id}`),
  getAllComplaints: (params) => api.get('/complaints', { params }),
  updateComplaint: (id, data) => api.patch(`/complaints/${id}`, data),
  assignComplaint: (id, data) => api.patch(`/complaints/${id}/assign`, data),
  getAssignedComplaints: (params) => api.get('/complaints/assigned', { params }),
  updateComplaintStatus: (id, data) => api.patch(`/complaints/${id}/status`, data),
  verifyComplaint: (id, data) => api.patch(`/complaints/${id}/verify`, data),
  submitResolutionEvidence: (id, formData) =>
    api.post(`/complaints/${id}/resolution-evidence`, formData, {
      headers: { 'Content-Type': undefined }
    }),
  submitFeedback: (id, data) => api.post(`/complaints/${id}/feedback`, data)
};

export const publicService = {
  trackComplaint: (referenceNumber) => api.get(`/public/track/${referenceNumber}`),
  getServices: () => api.get('/public/services')
};

export const aiService = {
  analyzeComplaint: (id) => api.post(`/complaints/${id}/analyze`),
  getAIAnalysis: (id) => api.get(`/complaints/${id}/ai-analysis`),
  reviewAIAnalysis: (id, data) => api.patch(`/complaints/${id}/ai-review`, data)
};

export const notificationService = {
  getNotifications: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all')
};

export const mapService = {
  getMapComplaints: (params) => api.get('/map/complaints', { params }),
  getNearbyComplaints: (params) => api.get('/map/nearby', { params }),
  getHeatmapData: (params) => api.get('/map/heatmap', { params })
};

export const analyticsService = {
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
  exportCSV: (params) => api.get('/analytics/export', { params, responseType: 'blob' }),
  getOverview: (params) => api.get('/analytics/overview', { params }),
  getByCategory: (params) => api.get('/analytics/by-category', { params }),
  getByDepartment: (params) => api.get('/analytics/by-department', { params }),
  getAreaStats: (params) => api.get('/analytics/area-stats', { params })
};

export const commentService = {
  getComments: (complaintId) => api.get(`/comments/${complaintId}`),
  addComment: (complaintId, data) => api.post(`/comments/${complaintId}`, data)
};

export const ratingService = {
  createRating: (complaintId, data) => api.post(`/ratings/${complaintId}`, data),
  getRatingByComplaint: (complaintId) => api.get(`/ratings/${complaintId}`)
};

export default api;
