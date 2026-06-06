import axios from 'axios';

// ─── Configuration de base ────────────────────────────────────────────────────
const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

// ─── Intercepteur REQUEST ─────────────────────────────────────────────────────
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Intercepteur RESPONSE ────────────────────────────────────────────────────
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:    (email, password) => API.post('/auth/login', { email, password }),
  register: (data)            => API.post('/auth/register', data),
  me:       ()                => API.get('/auth/me'),
  meWithToken: (token) => API.get('/auth/me', {
    headers: { Authorization: `Bearer ${token}` }
  }),
  sendOTP: (email, purpose = 'inscription') =>
    API.post('/auth/send-otp', { email, purpose }),
  registerWithOTP: (data) =>
    API.post('/auth/register-with-otp', data),
  forgotPassword: (email) =>
    API.post('/auth/forgot-password', { email, purpose: 'reset_password' }),
  resetPassword: (email, otp_code, new_password) =>
    API.post('/auth/reset-password', { email, otp_code, new_password }),
};

// ─── Offres d'emploi ──────────────────────────────────────────────────────────
export const jobsAPI = {
  getAll:   (params)   => API.get('/jobs', { params }),
  getById:  (id)       => API.get(`/jobs/${id}`),
  create:   (data)     => API.post('/jobs', data),
  update:   (id, data) => API.patch(`/jobs/${id}`, data),
  delete:   (id)       => API.delete(`/jobs/${id}`),
};

// ─── CVs / Candidats ─────────────────────────────────────────────────────────
export const candidatesAPI = {
  upload: (jobId, file) => {
    const form = new FormData();
    form.append('file', file);
    if (jobId) form.append('job_id', jobId);
    return API.post('/candidates/upload-cv', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getAll:              (params)   => API.get('/candidates', { params }),
  getById:             (id)       => API.get(`/candidates/${id}`),
  update:              (id, data) => API.patch(`/candidates/${id}`, data),
  delete:              (id)       => API.delete(`/candidates/${id}`),
  regenerateQuestions: (id)       => API.post(`/candidates/${id}/regenerate-questions`),
  scheduleInterview:   (id, data) => API.post(`/candidates/${id}/schedule-interview`, data),
};

// ─── Dashboard stats ──────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats: () => API.get('/reports/dashboard'),
};

// ─── Rapport PDF ──────────────────────────────────────────────────────────────
export const reportAPI = {
  generate: (jobId, topN = 5) =>
    API.get(`/reports/job/${jobId}/pdf`, {
      params: { top_n: topN },
      responseType: 'blob',
    }),
};

export default API;

// ─── API Candidat (token séparé) ─────────────────────────────────────────────
const CANDIDATE_API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

CANDIDATE_API.interceptors.request.use((config) => {
  const token = localStorage.getItem('candidate_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

CANDIDATE_API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('candidate_token');
      localStorage.removeItem('candidate_user');
      window.location.href = '/candidate/login';
    }
    return Promise.reject(error);
  }
);

export const candidatePublicAPI = {
  getOffers:         ()      => CANDIDATE_API.get('/jobs/public'),
  getOfferById:      (id)    => CANDIDATE_API.get(`/jobs/public/${id}`),
  submitApplication: (jobId, file) => {
    const form = new FormData();
    form.append('file', file);
    if (jobId) form.append('job_id', String(jobId));
    return CANDIDATE_API.post('/candidates/apply', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getMyApplications:    ()         => CANDIDATE_API.get('/candidates/my'),
  getMyNotifications:   ()         => CANDIDATE_API.get('/candidates/my/notifications'),
  markNotificationRead: (notifId)  => CANDIDATE_API.patch(`/candidates/my/notifications/${notifId}/read`),
};