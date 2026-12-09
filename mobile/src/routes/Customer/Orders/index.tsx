import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { connect } from 'react-redux';
import colors from '@colors';
import { Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp, currency, formatDate } from '@utils/utilities';
import { fetchMyOrders } from '@store/Orders/actions';
import { onOrderUpdate } from '@library/socket';
import { Header, StatusBadge, EmptyState, Skeleton } from '@components/common';

function Orders({ navigation, fetchMyOrders }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchMyOrders({ limit: 30 });
      setOrders(res?.data || res?.orders || []);
    } catch (e) {
      setOrders([]);
    }
  }, [fetchMyOrders]);

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  // Reload when one of the user's orders changes on the server.
  useEffect(() => {
    const off = onOrderUpdate(() => { load(); });
    return () => { off(); };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <Header title="My Orders" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={wp(26)} borderRadius={wp(4)} />)}
        </View>
      ) : orders.length === 0 ? (
        <EmptyState
          icon="cube-outline"
          title="No orders yet"
          description="Your orders will appear here once you make a purchase."
        />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o._id}
          contentContainerStyle={{ padding: wp(4), gap: wp(3) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('OrderDetail', { orderId: item._id })}
              activeOpacity={0.8}
            >
              <View style={styles.top}>
                <Text style={styles.num}>{item.orderNumber}</Text>
                <StatusBadge status={item.orderStatus} />
              </View>
              <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
              <View style={styles.bottom}>
                <Text style={styles.count}>
                  {item.items?.length ?? 0} item{(item.items?.length ?? 0) !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.total}>{currency(item.totalAmount)}</Text>
              </View>
            </TouchableOpacity>
          )}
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
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    padding: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: wp(1),
  },
  num: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: Bold,
  },
  date: {
    color: colors.textSecondary,
    fontSize: wp(3),
    marginBottom: wp(2.5),
    fontWeight: Regular,
  },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  count: {
    color: colors.textSecondary,
    fontSize: wp(3.3),
    fontWeight: SemiBold,
  },
  total: {
    color: colors.text,
    fontSize: wp(4.5),
    fontWeight: ExtraBold,
  },
});

let enhancer = connect(null, { fetchMyOrders });

export default enhancer(Orders);
