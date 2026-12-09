import axios from 'axios';
import { API_BASE_URL } from '../config/constant';
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from './tokenStorage';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

// The store registers a callback here so this module does not import the store (a cycle).
let onSessionExpired = () => {};
const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh tokens rotate: each one works once. When several requests get a 401 together
// they must share one refresh call, or the second call would use a token that is already
// spent and sign the user out.
let refreshing = null;

const refreshSession = async () => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token');
  const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken }, { timeout: 20000 });
  const tokens = data?.data;
  if (!tokens?.accessToken) throw new Error('Refresh failed');
  await setTokens(tokens);
  return tokens.accessToken;
};

const isAuthCall = (url = '') => /\/auth\/(login|register|google|refresh-token|forgot-password|reset-password)/.test(url);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || !original || original._retry || isAuthCall(original.url)) {
      return Promise.reject(error);
    }
    original._retry = true;

    try {
      refreshing = refreshing || refreshSession().finally(() => { refreshing = null; });
      const newToken = await refreshing;
      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch (refreshError) {
      // Only a rejected refresh ends the session. A network error keeps the user signed in.
      if (refreshError?.response?.status === 401 || refreshError?.message === 'No refresh token') {
        await clearTokens();
        onSessionExpired();
      }
      return Promise.reject(error);
    }
  },
);

const unwrap = (response) => response.data?.data ?? response.data;

const errorMessage = (err) => {
  const first = err?.response?.data?.errors?.[0];
  if (first) return first.field ? `${first.field}: ${first.message}` : first.message;
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ECONNABORTED') return 'The server took too long to answer. Please try again.';
  if (err?.request && !err?.response) return 'Cannot reach the server. Check your connection.';
  return err?.message || 'Something went wrong';
};

export default api;
export { unwrap, errorMessage, setSessionExpiredHandler };
