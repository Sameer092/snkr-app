import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Bold, Regular, SemiBold } from '@fonts';
import { wp, formatTimeAgo } from '@utils/utilities';
import { fetchMyOrders } from '@store/Orders/actions';
import { Header, EmptyState, Skeleton } from '@components/common';

const PRESET = {
  pending: { icon: 'receipt-outline', color: colors.pending, title: 'Order Placed', body: 'We received your order.' },
  confirmed: { icon: 'checkmark-circle-outline', color: colors.confirmed, title: 'Order Confirmed', body: 'Payment received.' },
  processing: { icon: 'cube-outline', color: colors.processing, title: 'Order Processing', body: 'Your items are being packed.' },
  shipped: { icon: 'airplane-outline', color: colors.shipped, title: 'Order Shipped', body: 'Your order is on its way.' },
  delivered: { icon: 'checkmark-done-circle', color: colors.delivered, title: 'Delivered', body: 'Enjoy your new kicks!' },
  cancelled: { icon: 'close-circle-outline', color: colors.cancelled, title: 'Order Cancelled', body: 'Your order has been cancelled.' },
  refunded: { icon: 'cash-outline', color: colors.refunded, title: 'Refund Issued', body: 'Your refund has been processed.' },
};

function Notifications({ navigation, fetchMyOrders }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await fetchMyOrders({ limit: 30 });
      setOrders(res?.data || res?.orders || []);
    } catch (e) {
      setOrders([]);
    }
  };

  useEffect(() => {
    (async () => { await load(); setLoading(false); })();
  }, []);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const items = useMemo(() => {
    const out = [];
    for (const o of orders) {
      const events = o.trackingEvents || [];
      if (events.length) {
        for (const e of events) {
          const p = PRESET[e.status];
          if (!p) continue;
          out.push({
            id: `${o._id}-${e._id ?? e.timestamp}`,
            orderId: o._id,
            ...p,
            body: `${p.body} · #${o.orderNumber}`,
            timestamp: e.timestamp,
          });
        }
      } else {
        const p = PRESET[o.orderStatus];
        if (p) {
          out.push({
            id: o._id,
            orderId: o._id,
            ...p,
            body: `${p.body} · #${o.orderNumber}`,
            timestamp: o.updatedAt || o.createdAt,
          });
        }
      }
    }
    out.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return out;
  }, [orders]);

  return (
    <View style={styles.container}>
      <Header title="Notifications" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={wp(20)} borderRadius={wp(3)} />)}
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => navigation.navigate('OrderDetail', { orderId: item.orderId })}
              style={styles.item}
            >
              <View style={[styles.iconBox, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.header}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.time}>{formatTimeAgo(item.timestamp)}</Text>
                </View>
                <Text style={styles.body} numberOfLines={2}>{item.body}</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title="No notifications yet"
              description="You will get updates about your orders here."
            />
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
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  iconBox: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(3.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  title: {
    color: colors.text,
    fontWeight: Bold,
    fontSize: wp(3.5),
    flex: 1,
    marginRight: wp(2),
  },
  time: {
    color: colors.textTertiary,
    fontSize: wp(2.8),
    fontWeight: Regular,
  },
  body: {
    color: colors.textSecondary,
    fontSize: wp(3.2),
    fontWeight: Regular,
  },
});

let enhancer = connect(null, { fetchMyOrders });

export default enhancer(Notifications);
