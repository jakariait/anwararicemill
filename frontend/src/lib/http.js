import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// No automatic Authorization injection: admin and user tokens live in
// separate localStorage keys and must be attached per-call so an admin
// session never leaks into customer endpoints (and vice-versa).
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const authHeader = error?.config?.headers?.Authorization || '';
      const userToken = localStorage.getItem('user_token');
      const adminToken = localStorage.getItem('token');

      if (adminToken && authHeader === `Bearer ${adminToken}`) {
        localStorage.removeItem('token');
        window.location.href = '/admin/login';
      } else if (userToken && authHeader === `Bearer ${userToken}`) {
        localStorage.removeItem('user_token');
      }
    }
    return Promise.reject(error);
  },
);

export default http;
