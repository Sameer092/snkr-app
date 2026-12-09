import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Session tokens live in the Keychain (iOS) / Keystore-backed storage (Android),
// not in AsyncStorage, which is a plain file other code on a rooted device can read.

const ACCESS = 'snkr.accessToken';
const REFRESH = 'snkr.refreshToken';

const getAccessToken = () => SecureStore.getItemAsync(ACCESS);
const getRefreshToken = () => SecureStore.getItemAsync(REFRESH);

const setTokens = async ({ accessToken, refreshToken }) => {
  if (accessToken) await SecureStore.setItemAsync(ACCESS, accessToken);
  if (refreshToken) await SecureStore.setItemAsync(REFRESH, refreshToken);
};

const clearTokens = async () => {
  await SecureStore.deleteItemAsync(ACCESS);
  await SecureStore.deleteItemAsync(REFRESH);
};

// Earlier builds kept tokens in AsyncStorage and inside the persisted Redux state.
const removeLegacyTokens = () =>
  AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'persist:root']).catch(() => {});

export { getAccessToken, getRefreshToken, setTokens, clearTokens, removeLegacyTokens };
