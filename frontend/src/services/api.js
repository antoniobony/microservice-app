import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email, password) => api.post('/api/users/login', { email, password }),
  register: (name, email, password) => api.post('/api/users/register', { name, email, password }),
  getProfile: () => api.get('/api/users/profile'),
  updateProfile: (data) => api.put('/api/users/profile', data),
  listUsers: (page = 1) => api.get(`/api/users?page=${page}`),
};

// ─── Products ─────────────────────────────────────────────────────────────────
export const productsAPI = {
  list: (params = {}) => api.get('/api/products', { params }),
  get: (id) => api.get(`/api/products/${id}`),
  create: (data) => api.post('/api/products', data),
  update: (id, data) => api.put(`/api/products/${id}`, data),
  delete: (id) => api.delete(`/api/products/${id}`),
  categories: () => api.get('/api/products/meta/categories'),
  updateStock: (id, quantity, operation) => api.patch(`/api/products/${id}/stock`, { quantity, operation }),
};

// ─── Health ───────────────────────────────────────────────────────────────────
export const healthAPI = {
  gateway: () => api.get('/health'),
  users: () => api.get('/api/users/health'),
  products: () => api.get('/api/products/health'),
};

export default api;


