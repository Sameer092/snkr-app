import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Api from './api';

const setCredentials = (payload) => async (dispatch) => {
  if (payload.accessToken) await AsyncStorage.setItem('accessToken', payload.accessToken);
  if (payload.refreshToken) await AsyncStorage.setItem('refreshToken', payload.refreshToken);
  dispatch({ type: 'AUTH_SET_CREDENTIALS', payload });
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
  const refreshToken = await AsyncStorage.getItem('refreshToken');
  if (refreshToken) {
    try { await Api.logoutApi(refreshToken); } catch (e) {}
  }
  await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
  dispatch({ type: 'RESET_STATE' });
};

const updateUser = (body) => async (dispatch) => {
  const user = await Api.updateProfile(body);
  dispatch({ type: 'AUTH_UPDATE_USER', payload: user });
  return user;
};

const deleteAccount = (body) => async (dispatch) => {
  await Api.deleteAccount(body);
  await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
  dispatch({ type: 'RESET_STATE' });
};

const forgotPassword = (body) => async () => Api.forgotPassword(body);
const resetPassword = (body) => async () => Api.resetPassword(body);

export { setCredentials, signIn, signUp, signInWithGoogle, signOut, loadCurrentUser, updateUser, forgotPassword, resetPassword, deleteAccount };
