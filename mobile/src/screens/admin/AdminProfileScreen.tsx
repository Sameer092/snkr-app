import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppDispatch, useAppSelector } from '../../redux/store';
import { logout } from '../../redux/slices/authSlice';
import { useLogoutMutation } from '../../redux/api/apiSlice';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const ProfileMenuItem = ({ icon, label, onPress, theme, isDestructive }: any) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.menuItem, { borderBottomColor: theme.colors.border }]}
    activeOpacity={0.7}
  >
    <View style={[styles.menuIcon, { backgroundColor: theme.colors.surface }]}>
      <Ionicons name={icon} size={18} color={isDestructive ? theme.colors.error : theme.colors.text} />
    </View>
    <Text style={[styles.menuLabel, { color: isDestructive ? theme.colors.error : theme.colors.text }]}>
      {label}
    </Text>
    <Ionicons name="chevron-forward" size={16} color={theme.colors.textTertiary} style={{ marginLeft: 'auto' }} />
  </TouchableOpacity>
);

export default function AdminProfileScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [serverLogout] = useLogoutMutation();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          const refreshToken = await AsyncStorage.getItem('refreshToken');
          if (refreshToken) {
            try { await serverLogout({ refreshToken }).unwrap(); } catch {}
          }
          dispatch(logout());
        },
      },
    ]);
  };

  const menuItems = [
    { icon: 'settings-outline', label: 'Settings', onPress: () => navigation.navigate(SCREEN_NAMES.SETTINGS) },
    { icon: 'notifications-outline', label: 'Notifications', onPress: () => navigation.navigate(SCREEN_NAMES.NOTIFICATIONS) },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <LinearGradient
        colors={['#0a0a0a', '#161616', '#0a0a0a']}
        style={[styles.hero, { paddingTop: insets.top + 20 }]}
      >
        <Animated.View entering={FadeInDown.springify()} style={styles.avatarContainer}>
          {user?.avatar?.url ? (
            <Image source={{ uri: user.avatar.url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.colors.surface }]}>
              <Text style={{ fontSize: 36, fontWeight: '700', color: theme.colors.text }}>
                {user?.name?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.userInfo}>
          <Text style={styles.userName}>{user?.name ?? 'Admin'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>
              {user?.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
            </Text>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Menu */}
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>Account</Text>
          <View style={[styles.sectionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
            {menuItems.map((item) => (
              <ProfileMenuItem key={item.label} {...item} theme={theme} />
            ))}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(280).springify()}
          style={[styles.sectionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
        >
          <ProfileMenuItem
            icon="log-out-outline"
            label="Sign Out"
            onPress={handleLogout}
            theme={theme}
            isDestructive
          />
        </Animated.View>

        <Text style={[styles.version, { color: theme.colors.textTertiary }]}>SNKR Admin v1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { padding: 24, paddingBottom: 32, alignItems: 'center' },
  avatarContainer: { marginBottom: 16 },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: { alignItems: 'center' },
  userName: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5, marginBottom: 4 },
  userEmail: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },
  adminBadge: {
    marginTop: 10,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#C9A84C',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  adminBadgeText: { color: '#C9A84C', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8, marginLeft: 4 },
  sectionCard: { borderRadius: 16, overflow: 'hidden', borderWidth: 0.5 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    gap: 12,
  },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 15, fontWeight: '600', flex: 1 },
  version: { textAlign: 'center', fontSize: 12, marginTop: 24, marginBottom: 8 },
});
