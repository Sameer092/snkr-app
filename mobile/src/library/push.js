import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import api from './api';

// Push notifications. They need a real phone and an Expo (EAS) project id in app.json
// (expo.extra.eas.projectId, added by `eas init`). Until both exist every function here
// returns quietly, so the rest of the app is unaffected.

let currentToken = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const projectId = () =>
  Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId ?? null;

const getPushToken = () => currentToken;

// Asks for permission, gets this device's Expo push token and gives it to the API.
// Returns the token, or null when push is not available here.
const registerForPush = async () => {
  try {
    if (!Device.isDevice || !projectId()) return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Order updates',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return null;

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
    await api.post('/auth/me/push-token', { token });
    currentToken = token;
    return token;
  } catch (e) {
    return null;
  }
};

const forgetPushToken = () => { currentToken = null; };

// Calls onOpen(data) when the user taps a notification, including the one that launched the app.
const onNotificationOpened = (onOpen) => {
  const handle = (response) => {
    const data = response?.notification?.request?.content?.data;
    if (data) onOpen(data);
  };
  Notifications.getLastNotificationResponseAsync().then((r) => r && handle(r)).catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
};

export { registerForPush, getPushToken, forgetPushToken, onNotificationOpened };
