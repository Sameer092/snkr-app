import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { useAppDispatch, useAppSelector } from '../redux/store';
import { setCredentials, setLoading } from '../redux/slices/authSlice';
import { selectCartItemCount } from '../redux/slices/cartSlice';
import { useTheme } from '../context/ThemeContext';
import { palette } from '../theme';
import { SCREEN_NAMES } from '../constants';

// Screens
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import HomeScreen from '../screens/home/HomeScreen';
import SearchScreen from '../screens/search/SearchScreen';
import CartScreen from '../screens/cart/CartScreen';
import WishlistScreen from '../screens/wishlist/WishlistScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import ProductDetailScreen from '../screens/product/ProductDetailScreen';
import CheckoutScreen from '../screens/checkout/CheckoutScreen';
import OrderSuccessScreen from '../screens/checkout/OrderSuccessScreen';
import OrderDetailScreen from '../screens/profile/OrderDetailScreen';
import OrdersScreen from '../screens/profile/OrdersScreen';
import AdminOrdersScreen from '../screens/admin/AdminOrdersScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminProductsScreen from '../screens/admin/AdminProductsScreen';
import AdminProfileScreen from '../screens/admin/AdminProfileScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabIcon = ({ name, focused, count }: { name: string; focused: boolean; count?: number }) => {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withTiming(focused ? 1.1 : 1, { duration: 150 });
  }, [focused]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const icons: Record<string, { active: any; inactive: any }> = {
    Home: { active: 'home', inactive: 'home-outline' },
    Search: { active: 'search', inactive: 'search-outline' },
    Cart: { active: 'bag-handle', inactive: 'bag-handle-outline' },
    Wishlist: { active: 'heart', inactive: 'heart-outline' },
    Profile: { active: 'person', inactive: 'person-outline' },
    Dashboard: { active: 'grid', inactive: 'grid-outline' },
    Orders: { active: 'receipt', inactive: 'receipt-outline' },
    Products: { active: 'cube', inactive: 'cube-outline' },
  };

  const iconName = focused ? icons[name].active : icons[name].inactive;
  const color = focused ? theme.colors.text : theme.colors.textSecondary;

  return (
    <Animated.View style={[styles.tabIcon, animStyle]}>
      <Ionicons name={iconName} size={24} color={color} />
      {(count ?? 0) > 0 && (
        <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
          <Text style={styles.badgeText}>{count! > 99 ? '99+' : count}</Text>
        </View>
      )}
    </Animated.View>
  );
};

const MainTabs = () => {
  const { theme } = useTheme();
  const cartCount = useAppSelector(selectCartItemCount);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopColor: theme.colors.tabBarBorder,
          borderTopWidth: 0.5,
          height: 85,
          paddingBottom: 20,
          paddingTop: 8,
        },
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.5,
          marginTop: -4,
        },
        tabBarActiveTintColor: theme.colors.text,
        tabBarInactiveTintColor: theme.colors.textTertiary,
      }}
    >
      <Tab.Screen
        name={SCREEN_NAMES.HOME}
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="Home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.SEARCH}
        component={SearchScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="Search" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.CART}
        component={CartScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="Cart" focused={focused} count={cartCount} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.WISHLIST}
        component={WishlistScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="Wishlist" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.PROFILE}
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="Profile" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

const AdminTabs = () => {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopColor: theme.colors.tabBarBorder,
          borderTopWidth: 0.5,
          height: 85,
          paddingBottom: 20,
          paddingTop: 8,
        },
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.5,
          marginTop: -4,
        },
        tabBarActiveTintColor: theme.colors.text,
        tabBarInactiveTintColor: theme.colors.textTertiary,
      }}
    >
      <Tab.Screen
        name={SCREEN_NAMES.ADMIN_DASHBOARD}
        component={AdminDashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ focused }) => <TabIcon name="Dashboard" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.ADMIN_ORDERS}
        component={AdminOrdersScreen}
        options={{
          tabBarLabel: 'Orders',
          tabBarIcon: ({ focused }) => <TabIcon name="Orders" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.ADMIN_PRODUCTS}
        component={AdminProductsScreen}
        options={{
          tabBarLabel: 'Products',
          tabBarIcon: ({ focused }) => <TabIcon name="Products" focused={focused} />,
        }}
      />
      <Tab.Screen
        name={SCREEN_NAMES.ADMIN_PROFILE}
        component={AdminProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon name="Profile" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
    <Stack.Screen name={SCREEN_NAMES.WELCOME} component={WelcomeScreen} />
    <Stack.Screen name={SCREEN_NAMES.LOGIN} component={LoginScreen} />
    <Stack.Screen name={SCREEN_NAMES.REGISTER} component={RegisterScreen} />
    <Stack.Screen name={SCREEN_NAMES.FORGOT_PASSWORD} component={ForgotPasswordScreen} />
  </Stack.Navigator>
);

const AppStack = () => {
  const user = useAppSelector((s) => s.auth.user);
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={isAdmin ? AdminTabs : MainTabs} />
      {!isAdmin && (
        <>
          <Stack.Screen
            name={SCREEN_NAMES.PRODUCT_DETAIL}
            component={ProductDetailScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name={SCREEN_NAMES.CHECKOUT}
            component={CheckoutScreen}
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name={SCREEN_NAMES.ORDER_SUCCESS}
            component={OrderSuccessScreen}
            options={{ animation: 'fade', gestureEnabled: false }}
          />
          <Stack.Screen name={SCREEN_NAMES.ORDER_DETAIL} component={OrderDetailScreen} />
          <Stack.Screen name={SCREEN_NAMES.ORDERS} component={OrdersScreen} />
        </>
      )}
      <Stack.Screen name={SCREEN_NAMES.NOTIFICATIONS} component={NotificationsScreen} />
      <Stack.Screen name={SCREEN_NAMES.SETTINGS} component={SettingsScreen} />
    </Stack.Navigator>
  );
};

const LoadingScreen = () => {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={theme.colors.text} />
    </View>
  );
};

export const AppNavigator = () => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading } = useAppSelector((s) => s.auth);
  const { theme, isDark } = useTheme();

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [accessToken, refreshToken] = await AsyncStorage.multiGet(['accessToken', 'refreshToken']);
        if (accessToken[1]) {
          // Fetch the real user so we know their role
          const { API_BASE_URL } = await import('../constants');
          const res = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${accessToken[1]}` },
          });
          if (res.ok) {
            const json = await res.json();
            const user = json?.data?.user ?? json?.data ?? json?.user;
            if (user) {
              dispatch(setCredentials({
                user,
                accessToken: accessToken[1],
                refreshToken: refreshToken[1] ?? undefined,
              }));
            }
          } else {
            // Token invalid/expired — clear it
            await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
          }
        }
      } catch {
        // ignore — user stays logged out
      } finally {
        dispatch(setLoading(false));
      }
    };
    bootstrap();
  }, []);

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: theme.colors.background,
      card: theme.colors.card,
      text: theme.colors.text,
      border: theme.colors.border,
    },
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabIcon: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
