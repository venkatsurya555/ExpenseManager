import axios from 'axios';
import { getAdminIdToken } from '../config/firebase';

export const adminApiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminApiClient.interceptors.request.use(async (config) => {
  const token = await getAdminIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
