import axios from 'axios';

/**
 * Base Axios instance configured with API URL and credentials.
 * withCredentials: true ensures httpOnly cookies are included in requests.
 * Request interceptor attaches Bearer token from localStorage as a cross-origin fallback
 * when frontend and backend are hosted on separate domains.
 */
const rawApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');

const api = axios.create({
  baseURL:
    rawApiUrl ||
    (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
