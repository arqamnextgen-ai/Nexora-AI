import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically inject JWT token into requests
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('nexora_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept unauthorized errors & normalize error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 1. Normalize error.response.data.detail to always be a plain string
    if (error?.response?.data?.detail) {
      const detail = error.response.data.detail;
      if (Array.isArray(detail)) {
        error.response.data.detail = detail
          .map((d: any) => (typeof d === 'string' ? d : d?.msg?.replace(/^Value error,\s*/i, '') || JSON.stringify(d)))
          .join(' | ');
      } else if (typeof detail === 'object') {
        error.response.data.detail = detail.msg || detail.message || JSON.stringify(detail);
      }
    }

    // 2. Handle 401 Unauthorized
    if (error.response && error.response.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nexora_token');
        // Redirect to login page if we are not already there
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Weather & Routing Service Helpers
export const weatherApi = {
  getCurrentWeather: async (lat: number = 26.1445, lon: number = 91.7362) => {
    const res = await api.get('/weather/current', { params: { lat, lon } });
    return res.data;
  },
  getRegionalWeather: async () => {
    const res = await api.get('/weather/regional');
    return res.data;
  },
  getStatus: async () => {
    const res = await api.get('/weather/status');
    return res.data;
  }
};

