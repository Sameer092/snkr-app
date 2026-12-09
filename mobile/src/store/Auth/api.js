import api from '../../library/api';

const register = (body) => api.post('/auth/register', body).then((r) => r.data?.data);
const login = (body) => api.post('/auth/login', body).then((r) => r.data?.data);
const googleAuth = (body) => api.post('/auth/google', body).then((r) => r.data?.data);
const logoutApi = (refreshToken, pushToken) => api.post('/auth/logout', { refreshToken, ...(pushToken && { pushToken }) });
const updateNotificationPreferences = (body) => api.patch('/auth/me/notification-preferences', body).then((r) => r.data?.data?.user);
const me = () => api.get('/auth/me').then((r) => r.data?.data?.user);
const updateProfile = (body) => api.patch('/auth/me', body).then((r) => r.data?.data?.user);
const forgotPassword = (body) => api.post('/auth/forgot-password', body);
const resetPassword = (body) => api.post('/auth/reset-password', body);
const deleteAccount = (body) => api.delete('/auth/me', { data: body });

export { register, login, googleAuth, logoutApi, me, updateProfile, forgotPassword, resetPassword, deleteAccount, updateNotificationPreferences };
