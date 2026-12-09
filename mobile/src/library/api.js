import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/constant';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });
          const newToken = data?.data?.accessToken;
          const newRefresh = data?.data?.refreshToken;
          if (newToken) {
            await AsyncStorage.setItem('accessToken', newToken);
            if (newRefresh) await AsyncStorage.setItem('refreshToken', newRefresh);
            original.headers.Authorization = `Bearer ${newToken}`;
            return api(original);
          }
        } catch (e) {
          await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
        }
      }
    }
    return Promise.reject(error);
  },
);

const unwrap = (response) => response.data?.data ?? response.data;

const errorMessage = (err) => {
  const first = err?.response?.data?.errors?.[0];
  if (first) return `${first.field}: ${first.message}`;
  return err?.response?.data?.message || err?.message || 'Something went wrong';
};

export default api;
export { unwrap, errorMessage };
