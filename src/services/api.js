import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

let accessTokenMemory = null;

export const setAccessToken = (token) => {
  accessTokenMemory = token || null;
};

export const getAccessToken = () => accessTokenMemory;

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (accessTokenMemory) {
    config.headers.Authorization = `Bearer ${accessTokenMemory}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/admin-bootstrap');

    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${BASE_URL}/auth/refresh`, {}, {
              withCredentials: true,
              headers: { 'X-Requested-With': 'XMLHttpRequest' },
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const res = await refreshPromise;
        if (res.data?.accessToken) {
          setAccessToken(res.data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${res.data.accessToken}`;
          return api(originalRequest);
        }
      } catch {
        setAccessToken(null);
      }
    }

    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  updateAvatar: (formData) =>
    api.post('/auth/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updatePassword: (data) => api.patch('/auth/password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getAdminBootstrapStatus: () => api.get('/auth/admin-bootstrap/status'),
  claimAdminBootstrap: (data) => api.post('/auth/admin-bootstrap/claim', data),
  listUsers: () => api.get('/auth/users'),
};

export const dashboardApi = {
  getOverview: () => api.get('/dashboard/overview'),
};

export const lostFoundApi = {
  getAll: (params) => api.get('/lost-found', { params }),
  getById: (id) => api.get(`/lost-found/${id}`),
  create: (formData) =>
    api.post('/lost-found', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, status) => api.patch(`/lost-found/${id}/status`, { status }),
  remove: (id) => api.delete(`/lost-found/${id}`),
};

export const complaintsApi = {
  getAll: (params) => api.get('/complaints', { params }),
  create: (formData) =>
    api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, payload) => api.patch(`/complaints/${id}/status`, payload),
  remove: (id) => api.delete(`/complaints/${id}`),
};

export const volunteersApi = {
  getAll: (params) => api.get('/volunteers', { params }),
  register: (data) => api.post('/volunteers', data),
  updateStatus: (id, status) => api.patch(`/volunteers/${id}/status`, { status }),
  remove: (id) => api.delete(`/volunteers/${id}`),
};

export const eventsApi = {
  getAll: () => api.get('/events'),
  create: (data) => api.post('/events', data),
  remove: (id) => api.delete(`/events/${id}`),
};

export const chatApi = {
  getUsers: () => api.get('/chat/users'),
  getConversations: () => api.get('/chat/conversations'),
  createOrGetConversation: (data) => api.post('/chat/conversations', data),
  getMessages: (conversationId) => api.get(`/chat/conversations/${conversationId}/messages`),
  sendMessage: (conversationId, formData) =>
    api.post(`/chat/conversations/${conversationId}/messages`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  markRead: (conversationId) => api.patch(`/chat/conversations/${conversationId}/read`),
};

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export default api;
