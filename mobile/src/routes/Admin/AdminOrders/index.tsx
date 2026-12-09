import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, Regular, SemiBold } from '@fonts';
import { wp, currency, formatDate, capitalize } from '@utils/utilities';
import { ORDER_STATUSES, ALLOWED_TRANSITIONS } from '@config/constant';
import { fetchAllOrders, updateOrderStatus } from '@store/Orders/actions';
import { showToast } from '@store/Common/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { StatusBadge, EmptyState, Skeleton } from '@components/common';
import { errorMessage } from '@library/api';

const FILTERS = ['all', ...ORDER_STATUSES];

function AdminOrders({ fetchAllOrders, updateOrderStatus, showToast, showHUD, hideHUD }) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState('all');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = {
        limit: 50,
        ...(filter !== 'all' && { status: filter }),
      };
      const res = await fetchAllOrders(params);
      setOrders(res?.data || res?.orders || []);
    } catch (e) { setOrders([]); }
  }, [fetchAllOrders, filter]);

  useEffect(() => {
    setLoading(true);
    (async () => { await load(); setLoading(false); })();
  }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const changeStatus = (order) => {
    const next = ALLOWED_TRANSITIONS[order.orderStatus] || [];
    if (next.length === 0) {
      Alert.alert(`Order #${order.orderNumber}`, `Status is ${order.orderStatus} and cannot change.`);
      return;
    }
    Alert.alert(
      `Order #${order.orderNumber}`,
      `Current: ${order.orderStatus}\n\nChange to:`,
      [
        ...next.map((s) => ({
          text: capitalize(s),
          onPress: async () => {
            showHUD();
            try {
              await updateOrderStatus(order._id, { status: s });
              showToast({ message: `Order updated to ${s}`, type: 'success' });
              load();
            } catch (e) {
              showToast({ message: errorMessage(e), type: 'error' });
            }
            hideHUD();
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>All Orders</Text>
        <TouchableOpacity onPress={onRefresh}>
          <Ionicons name="refresh" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((s) => {
          const active = filter === s;
          return (
            <TouchableOpacity
              key={s}
              onPress={() => setFilter(s)}
              style={[styles.chip, active && { backgroundColor: colors.text, borderColor: colors.text }]}
            >
              <Text style={[styles.chipText, active && { color: colors.background }]}>{capitalize(s)}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={wp(32)} borderRadius={wp(4)} />)}
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={{ padding: wp(4), gap: wp(3) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => changeStatus(item)}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderNum}>#{item.orderNumber}</Text>
                  <Text style={styles.cust}>{item.user?.name ?? 'Guest'} · {item.user?.email ?? '-'}</Text>
                </View>
                <StatusBadge status={item.orderStatus} />
              </View>
              <View style={styles.divider} />
              <View style={styles.meta}>
                <View style={styles.metaItem}>
                  <Ionicons name="cube-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{item.items?.length ?? 0} items</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="cash-outline" size={14} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.text, fontWeight: Bold }]}>{currency(item.totalAmount)}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{formatDate(item.createdAt)}</Text>
                </View>
              </View>
              <View style={styles.hint}>
                <Text style={styles.hintText}>Tap to change status</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState icon="receipt-outline" title="No orders yet" description="Orders will appear here." />
          }
        />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
  },
  title: {
    color: colors.text,
    fontSize: wp(6),
    fontWeight: Black,
    letterSpacing: -0.5,
  },
  chips: {
    paddingHorizontal: wp(4),
    paddingBottom: wp(2),
    gap: wp(2),
  },
  chip: {
    paddingHorizontal: wp(3.5),
    paddingVertical: wp(2),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: wp(2),
  },
  chipText: {
    color: colors.text,
    fontSize: wp(3),
    fontWeight: SemiBold,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(4),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(3),
  },
  orderNum: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Bold,
  },
  cust: {
    color: colors.textSecondary,
    fontSize: wp(3),
    marginTop: 4,
    fontWeight: Regular,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: wp(3),
  },
  meta: {
    flexDirection: 'row',
    gap: wp(4),
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: wp(3.2),
    fontWeight: Regular,
  },
  hint: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: wp(3),
    gap: 4,
  },
  hintText: {
    color: colors.textSecondary,
    fontSize: wp(2.8),
    fontWeight: Regular,
  },
});

let enhancer = connect(null, {
  fetchAllOrders,
  updateOrderStatus,
  showToast,
  showHUD,
  hideHUD,
});

export default enhancer(AdminOrders);
