import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { fetchAllOrders } from '@store/Orders/actions';
import { StatusBadge, Skeleton } from '@components/common';

function StatCard({ icon, value, label, accent }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: accent + '20' }]}>
        <Ionicons name={icon} size={20} color={accent} />
      </View>
      <Text style={[styles.statVal, { color: accent }]} numberOfLines={1}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Dashboard({ navigation, user, fetchAllOrders }) {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchAllOrders({ limit: 100 });
      setOrders(res?.data || res?.orders || []);
    } catch (e) { setOrders([]); }
  }, [fetchAllOrders]);

  useEffect(() => {
    (async () => { await load(); setLoading(false); })();
  }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const today = new Date();
  const isToday = (d) => {
    const dt = new Date(d);
    return dt.getDate() === today.getDate() && dt.getMonth() === today.getMonth() && dt.getFullYear() === today.getFullYear();
  };

  const pending = orders.filter((o) => o.orderStatus === 'pending').length;
  const todayCount = orders.filter((o) => isToday(o.createdAt)).length;
  const revenue = orders.filter((o) => o.orderStatus === 'delivered').reduce((s, o) => s + (o.totalAmount || 0), 0);
  const total = orders.length;
  const recent = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Welcome back, {user?.name ?? 'Admin'}</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} hitSlop={12}>
          <Ionicons name="refresh" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2].map((i) => <Skeleton key={i} height={wp(28)} borderRadius={wp(4)} />)}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: wp(4), paddingBottom: wp(20) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
        >
          <View style={styles.grid}>
            <StatCard icon="time-outline" value={String(pending)} label="Pending" accent={colors.pending} />
            <StatCard icon="today-outline" value={String(todayCount)} label="Today's Orders" accent={colors.confirmed} />
            <StatCard icon="cash-outline" value={currency(revenue)} label="Revenue" accent={colors.success} />
            <StatCard icon="receipt-outline" value={String(total)} label="Total Orders" accent={colors.processing} />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.action} onPress={() => navigation.navigate('AdminOrders')}>
              <Ionicons name="receipt" size={28} color={colors.text} />
              <Text style={styles.actionText}>Manage Orders</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.action} onPress={() => navigation.navigate('AdminProducts')}>
              <Ionicons name="cube" size={28} color={colors.text} />
              <Text style={styles.actionText}>Manage Products</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AdminOrders')}>
              <Text style={styles.viewAll}>View all</Text>
            </TouchableOpacity>
          </View>

          {recent.map((o) => (
            <TouchableOpacity
              key={o._id}
              style={styles.recent}
              onPress={() => navigation.navigate('AdminOrders')}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.recentNum}>#{o.orderNumber}</Text>
                <Text style={styles.recentCust}>{o.user?.name ?? 'Guest'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={styles.recentTotal}>{currency(o.totalAmount)}</Text>
                <StatusBadge status={o.orderStatus} />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3),
  },
  title: {
    color: colors.text,
    fontSize: wp(7),
    fontWeight: Black,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: wp(3.2),
    fontWeight: Regular,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(3),
    marginBottom: wp(5),
  },
  stat: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(4),
  },
  statIcon: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: wp(2.5),
  },
  statVal: {
    fontSize: wp(6),
    fontWeight: Black,
    letterSpacing: -0.5,
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: wp(3),
    fontWeight: SemiBold,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: wp(3),
    marginBottom: wp(6),
  },
  action: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(4.5),
    alignItems: 'center',
    gap: wp(2.5),
  },
  actionText: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: Bold,
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: wp(3),
  },
  sectionTitle: {
    color: colors.text,
    fontSize: wp(4.5),
    fontWeight: ExtraBold,
  },
  viewAll: {
    color: colors.textSecondary,
    fontSize: wp(3.3),
    fontWeight: SemiBold,
  },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(3.5),
    marginBottom: wp(2.5),
    gap: wp(3),
  },
  recentNum: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: Bold,
  },
  recentCust: {
    color: colors.textSecondary,
    fontSize: wp(3),
    marginTop: 2,
    fontWeight: Regular,
  },
  recentTotal: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: ExtraBold,
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, { fetchAllOrders });

export default enhancer(Dashboard);
