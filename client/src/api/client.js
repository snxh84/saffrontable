import axios from 'axios';

// Same-origin unified deploy → '/api'. Split deploy → VITE_API_URL (e.g. https://api.yourdomain.com).
const ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const BASE_URL = `${ORIGIN}/api`;

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

/** Resolve a server-relative asset (e.g. /uploads/x.jpg) against the API origin. */
export const assetUrl = (path = '') => {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};

/* ----------------------------- token handling ----------------------------- */
export const TOKEN_KEY = 'st_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ------------------------------ error handling ----------------------------- */
export const getError = (err) => {
  if (err?.response?.data) {
    const d = err.response.data;
    return { message: d.message || 'Something went wrong.', errors: d.errors, status: err.response.status };
  }
  if (err?.code === 'ECONNABORTED') return { message: 'Request timed out. Please try again.', status: 0 };
  return { message: err?.message || 'Network error. Please check your connection.', status: 0 };
};

/** Throwing helper: returns data or throws {message, errors}. */
export const handle = async (promise) => {
  try {
    const res = await promise;
    return res.data?.data ?? res.data;
  } catch (err) {
    const e = getError(err);
    const error = new Error(e.message);
    error.errors = e.errors;
    error.status = e.status;
    throw error;
  }
};

/* Convenience verbs ------------------------------------------------------- */
export const get = (url, config) => handle(api.get(url, config));
export const post = (url, body, config) => handle(api.post(url, body, config));
export const put = (url, body, config) => handle(api.put(url, body, config));
export const patch = (url, body, config) => handle(api.patch(url, body, config));
export const del = (url, config) => handle(api.delete(url, config));

/** Multipart upload helper (auto sets multipart header). */
export const postForm = (url, formData, config) =>
  handle(api.post(url, formData, { ...config, headers: { 'Content-Type': 'multipart/form-data' } }));

export default api;
