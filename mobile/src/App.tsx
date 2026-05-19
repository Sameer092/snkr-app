import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import { View, Text, StyleSheet, Animated } from 'react-native';

import { store } from './redux/store';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AppNavigator } from './navigation';
import { useAppSelector } from './redux/store';

const Toast = () => {
  const { theme } = useTheme();
  const { toastMessage, toastType } = useAppSelector((s) => s.ui);
  const opacity = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (toastMessage) {
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(2500),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [toastMessage]);

  if (!toastMessage) return null;

  const bgColors: Record<string, string> = {
    success: theme.colors.success,
    error: theme.colors.error,
    info: theme.colors.surface,
  };

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: bgColors[toastType ?? 'info'] || theme.colors.surface, opacity },
      ]}
    >
      <Text style={styles.toastText}>{toastMessage}</Text>
    </Animated.View>
  );
};

const AppContent = () => {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator />
      <Toast />
    </>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Provider store={store}>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 100,
    left: 24,
    right: 24,
    borderRadius: 14,
    padding: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
