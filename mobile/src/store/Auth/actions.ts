import { getRefreshToken, setTokens, clearTokens } from '../../library/tokenStorage';
import { getPushToken, forgetPushToken } from '../../library/push';
import * as Api from './api';

const setCredentials = (payload) => async (dispatch) => {
  await setTokens(payload);
  // Tokens stay in secure storage only; the persisted Redux state holds just the user.
  dispatch({ type: 'AUTH_SET_CREDENTIALS', payload: { user: payload.user } });
};

const signIn = (body) => async (dispatch) => {
  const data = await Api.login(body);
  await dispatch(setCredentials(data));
  return data;
};

const signUp = (body) => async (dispatch) => {
  const data = await Api.register(body);
  await dispatch(setCredentials(data));
  return data;
};

const signInWithGoogle = (body) => async (dispatch) => {
  const data = await Api.googleAuth(body);
  await dispatch(setCredentials(data));
  return data;
};

const loadCurrentUser = () => async (dispatch) => {
  const user = await Api.me();
  dispatch({ type: 'AUTH_UPDATE_USER', payload: user });
  return user;
};

const signOut = () => async (dispatch) => {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    // Signing out must work offline too; the server session then simply expires.
    try { await Api.logoutApi(refreshToken, getPushToken()); } catch (e) { /* ignored on purpose */ }
  }
  forgetPushToken();
  await clearTokens();
  dispatch({ type: 'RESET_STATE' });
};

// Flips the switch at once and puts it back if the server refuses, so the screen never lies.
const setNotificationPreference = (key, value) => async (dispatch, getState) => {
  const previous = getState().Auth.auth.get('user')?.notificationPreferences ?? {};
  dispatch({ type: 'AUTH_UPDATE_USER', payload: { notificationPreferences: { ...previous, [key]: value } } });
  try {
    const user = await Api.updateNotificationPreferences({ [key]: value });
    dispatch({ type: 'AUTH_UPDATE_USER', payload: { notificationPreferences: user?.notificationPreferences } });
  } catch (e) {
    dispatch({ type: 'AUTH_UPDATE_USER', payload: { notificationPreferences: previous } });
    throw e;
  }
};

const updateUser = (body) => async (dispatch) => {
  const user = await Api.updateProfile(body);
  dispatch({ type: 'AUTH_UPDATE_USER', payload: user });
  return user;
};

const deleteAccount = (body) => async (dispatch) => {
  await Api.deleteAccount(body);
  await clearTokens();
  dispatch({ type: 'RESET_STATE' });
};

const forgotPassword = (body) => async () => Api.forgotPassword(body);
const resetPassword = (body) => async () => Api.resetPassword(body);

export { setCredentials, signIn, signUp, signInWithGoogle, signOut, loadCurrentUser, updateUser, forgotPassword, resetPassword, deleteAccount, setNotificationPreference };
