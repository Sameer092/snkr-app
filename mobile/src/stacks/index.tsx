import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import { connect } from 'react-redux';
import { loadCurrentUser } from '@store/Auth/actions';
import AuthStack from './AuthStack';
import CustomerStack from './CustomerStack';
import AdminStack from './AdminStack';
import colors from '@colors';
import Realtime from '@components/Realtime';

const navigationRef = createNavigationContainerRef<any>();

function Main({ user, isAuthenticated, loadCurrentUser }) {
  const [ready, setReady] = React.useState(false);
  useEffect(() => {
    (async () => {
      if (isAuthenticated) { try { await loadCurrentUser(); } catch (e) {} }
      setReady(true);
    })();
  }, []);
  const theme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.text,
    },
  };
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }
  let stack;
  if (!user || !isAuthenticated) stack = <AuthStack />;
  else if (user.role === 'admin' || user.role === 'super_admin') stack = <AdminStack />;
  else stack = <CustomerStack />;
  return (
    <NavigationContainer ref={navigationRef} theme={theme}>
      {stack}
      <Realtime navigationRef={navigationRef} />
    </NavigationContainer>
  );
}

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
  isAuthenticated: state.Auth.auth.get('isAuthenticated'),
});

let enhancer = connect(connectState, { loadCurrentUser });

export default enhancer(Main);
