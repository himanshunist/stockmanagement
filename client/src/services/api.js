import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    const details = error.response?.data?.details || null;
    const status = error.response?.status || null;

    const normalized = new Error(message);
    normalized.status = status;
    normalized.details = details;
    normalized.data = error.response?.data || null;
    return Promise.reject(normalized);
  }
);

export default api;
