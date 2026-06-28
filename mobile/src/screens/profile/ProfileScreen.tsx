import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGetMyOrdersQuery, useLogoutMutation } from '../../redux/api/apiSlice';
import { useAppDispatch, useAppSelector } from '../../redux/store';
import { logout } from '../../redux/slices/authSlice';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const ProfileMenuItem = ({ icon, label, value, onPress, theme, isDestructive, badge }: any) => (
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
    {badge ? (
      <View style={{
        marginLeft: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        backgroundColor: theme.colors.text,
      }}>
        <Text style={{ color: theme.colors.background, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }}>
          {badge}
        </Text>
      </View>
    ) : null}
    {value ? <Text style={[styles.menuValue, { color: theme.colors.textSecondary }]}>{value}</Text> : null}
    <Ionicons name="chevron-forward" size={16} color={theme.colors.textTertiary} style={{ marginLeft: 'auto' }} />
  </TouchableOpacity>
);

export default function ProfileScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { data: ordersData } = useGetMyOrdersQuery({ limit: 1 });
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

  const menuSections: { title: string; items: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; badge?: string }[] }[] = [
    {
      title: 'Shopping',
      items: [
        { icon: 'cube-outline', label: 'My Orders', onPress: () => navigation.navigate(SCREEN_NAMES.ORDERS) },
        { icon: 'heart-outline', label: 'Wishlist', onPress: () => navigation.navigate(SCREEN_NAMES.WISHLIST) },
        { icon: 'location-outline', label: 'Addresses', onPress: () => {} },
        { icon: 'card-outline', label: 'Payment Methods', onPress: () => {} },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: 'notifications-outline', label: 'Notifications', onPress: () => navigation.navigate(SCREEN_NAMES.NOTIFICATIONS) },
        { icon: 'settings-outline', label: 'Settings', onPress: () => navigation.navigate(SCREEN_NAMES.SETTINGS) },
        { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {} },
        { icon: 'document-text-outline', label: 'Terms & Privacy', onPress: () => {} },
      ],
    },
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
          <Text style={styles.userName}>{user?.name ?? 'Sneaker Fan'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
          {user?.role === 'admin' && (
            <View style={styles.adminBadge}>
              <Text style={styles.adminBadgeText}>ADMIN</Text>
            </View>
          )}
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(200).springify()} style={[styles.stats, { backgroundColor: theme.colors.surface }]}>
          {[
            { label: 'Orders', value: ordersData?.pagination?.total ?? 0 },
            { label: 'Wishlist', value: user?.wishlist?.length ?? 0 },
            { label: 'Reviews', value: 0 },
          ].map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Text style={[styles.statValue, { color: theme.colors.text }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{stat.label}</Text>
            </View>
          ))}
        </Animated.View>
      </LinearGradient>

      {/* Menu sections */}
      <View style={{ paddingHorizontal: 16 }}>
        {menuSections.map((section, si) => (
          <Animated.View key={section.title} entering={FadeInDown.delay(300 + si * 100).springify()} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>{section.title}</Text>
            <View style={[styles.sectionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
              {section.items.map((item, i) => (
                <ProfileMenuItem key={item.label} {...item} theme={theme} />
              ))}
            </View>
          </Animated.View>
        ))}

        {/* Sign out */}
        <Animated.View entering={FadeInDown.delay(500).springify()} style={[styles.sectionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          <ProfileMenuItem icon="log-out-outline" label="Sign Out" onPress={handleLogout} theme={theme} isDestructive />
        </Animated.View>

        <Text style={[styles.version, { color: theme.colors.textTertiary }]}>SNKR v1.0.0</Text>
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
  userInfo: { alignItems: 'center', marginBottom: 20 },
  userName: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5, marginBottom: 4 },
  userEmail: { fontSize: 14, color: 'rgba(255,255,255,0.5)' },
  adminBadge: { marginTop: 6, backgroundColor: '#C9A84C', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  adminBadgeText: { color: '#000', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  stats: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', width: '100%' },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statValue: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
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
  menuValue: { fontSize: 13 },
  version: { textAlign: 'center', fontSize: 12, marginTop: 24, marginBottom: 8 },
});
