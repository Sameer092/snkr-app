import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useGetAllOrdersQuery } from '../../redux/api/apiSlice';
import { useAppSelector } from '../../redux/store';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  processing: '#8b5cf6',
  shipped: '#06b6d4',
  delivered: '#10b981',
  cancelled: '#ef4444',
  refunded: '#6b7280',
};

const StatCard = ({ icon, value, label, accent, index, theme }: any) => (
  <Animated.View
    entering={FadeInDown.delay(index * 60).springify()}
    style={[styles.statCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
  >
    <View style={[styles.statIcon, { backgroundColor: accent + '20' }]}>
      <Ionicons name={icon} size={20} color={accent} />
    </View>
    <Text style={[styles.statValue, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
  </Animated.View>
);

export default function AdminDashboardScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppSelector((s) => s.auth.user);

  const { data, isLoading, isFetching, refetch } = useGetAllOrdersQuery({ limit: 100 });
  const orders: any[] = data?.data ?? [];

  const today = new Date();
  const isToday = (d: string) => {
    const date = new Date(d);
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const pendingCount = orders.filter((o) => o.orderStatus === 'pending').length;
  const todayCount = orders.filter((o) => isToday(o.createdAt)).length;
  const totalRevenue = orders
    .filter((o) => o.orderStatus === 'delivered')
    .reduce((sum, o) => sum + (o.totalAmount ?? 0), 0);
  const totalOrders = data?.pagination?.total ?? orders.length;

  const recent = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const formatRevenue = (n: number) =>
    `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const stats = [
    { icon: 'time-outline', value: String(pendingCount), label: 'Pending', accent: '#f59e0b' },
    { icon: 'today-outline', value: String(todayCount), label: "Today's Orders", accent: '#3b82f6' },
    { icon: 'cash-outline', value: formatRevenue(totalRevenue), label: 'Revenue', accent: '#10b981' },
    { icon: 'receipt-outline', value: String(totalOrders), label: 'Total Orders', accent: '#8b5cf6' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Dashboard</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            Welcome back, {user?.name ?? 'Admin'}
          </Text>
        </View>
        <TouchableOpacity onPress={refetch} hitSlop={12} disabled={isFetching}>
          <Ionicons
            name="refresh"
            size={22}
            color={isFetching ? theme.colors.textSecondary : theme.colors.text}
          />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.text} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={refetch}
              tintColor={theme.colors.text}
            />
          }
        >
          {/* Stats grid */}
          <View style={styles.grid}>
            {stats.map((s, i) => (
              <StatCard key={s.label} {...s} index={i} theme={theme} />
            ))}
          </View>

          {/* Quick actions */}
          <Animated.View entering={FadeInDown.delay(280).springify()} style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate(SCREEN_NAMES.ADMIN_ORDERS)}
              style={[styles.actionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Ionicons name="receipt" size={28} color={theme.colors.text} />
              <Text style={[styles.actionText, { color: theme.colors.text }]}>Manage{'\n'}Orders</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigation.navigate(SCREEN_NAMES.ADMIN_PRODUCTS)}
              style={[styles.actionCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
            >
              <Ionicons name="cube" size={28} color={theme.colors.text} />
              <Text style={[styles.actionText, { color: theme.colors.text }]}>Manage{'\n'}Products</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Recent orders */}
          <Animated.View entering={FadeInDown.delay(340).springify()} style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Recent Orders</Text>
            <TouchableOpacity onPress={() => navigation.navigate(SCREEN_NAMES.ADMIN_ORDERS)}>
              <Text style={[styles.viewAll, { color: theme.colors.textSecondary }]}>View all →</Text>
            </TouchableOpacity>
          </Animated.View>

          {recent.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
              <Ionicons name="receipt-outline" size={40} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>No orders yet</Text>
            </View>
          ) : (
            recent.map((order, i) => {
              const statusColor = STATUS_COLORS[order.orderStatus] ?? theme.colors.textSecondary;
              return (
                <Animated.View
                  key={order._id}
                  entering={FadeInDown.delay(380 + i * 50).springify()}
                >
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => navigation.navigate(SCREEN_NAMES.ADMIN_ORDERS)}
                    style={[styles.recentCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.recentNum, { color: theme.colors.text }]} numberOfLines={1}>
                        #{order.orderNumber}
                      </Text>
                      <Text style={[styles.recentCust, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                        {order.user?.name ?? 'Guest'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text style={[styles.recentTotal, { color: theme.colors.text }]}>
                        ${order.totalAmount?.toFixed(2) ?? '0.00'}
                      </Text>
                      <View style={[styles.statusPill, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
                        <Text style={[styles.statusText, { color: statusColor }]}>{order.orderStatus}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  title: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    minHeight: 110,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  actionCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  actionText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  viewAll: { fontSize: 13, fontWeight: '600' },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 14 },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  recentNum: { fontSize: 15, fontWeight: '700' },
  recentCust: { fontSize: 12, marginTop: 2 },
  recentTotal: { fontSize: 15, fontWeight: '800' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
});
