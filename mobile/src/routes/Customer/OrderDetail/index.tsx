import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp, currency, formatDate, capitalize } from '@utils/utilities';
import { fetchOrder, cancelOrder } from '@store/Orders/actions';
import { onOrderUpdate, followOrder } from '@library/socket';
import { Header, Button, Skeleton, EmptyState } from '@components/common';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

function OrderDetail({ navigation, route, fetchOrder, cancelOrder, showToast }) {
  const { orderId } = route.params;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const [failed, setFailed] = useState(false);

  // Same request as load(), without swapping the screen for a skeleton.
  const refresh = async () => {
    try {
      const res = await fetchOrder(orderId);
      setOrder(res?.order || res);
    } catch (e) { /* the visible order stays; pull to retry */ }
  };

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetchOrder(orderId);
      setOrder(res?.order || res);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Follow this order while the screen is open and refresh it when its status changes.
  useEffect(() => {
    const unfollow = followOrder(orderId);
    const off = onOrderUpdate((event) => {
      if (event.fromRoom || event.orderId === orderId) refresh();
    });
    return () => { unfollow(); off(); };
  }, [orderId]);

  const onCancel = () => {
    Alert.alert('Cancel Order', 'Are you sure?', [
      { text: 'Keep Order', style: 'cancel' },
      {
        text: 'Cancel Order',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await cancelOrder(orderId, 'Customer request');
            showToast({ message: 'Order cancelled', type: 'success' });
            navigation.goBack();
          } catch (e) {
            showToast({ message: errorMessage(e), type: 'error' });
          }
          setCancelling(false);
        },
      },
    ]);
  };

  if (failed || (!loading && !order)) {
    return (
      <View style={styles.container}>
        <Header title="Order" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load this order"
          description="Check your connection and try again."
          actionLabel="Retry"
          onAction={load}
        />
      </View>
    );
  }

  if (loading || !order) {
    return (
      <View style={styles.container}>
        <Header title="Order" onBack={() => navigation.goBack()} />
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2, 3].map((i) => <Skeleton key={i} height={wp(30)} borderRadius={wp(4)} />)}
        </View>
      </View>
    );
  }

  const currentStep = STEPS.indexOf(order.orderStatus);
  const canCancel = ['pending', 'confirmed'].includes(order.orderStatus);

  return (
    <View style={styles.container}>
      <Header title={order.orderNumber} subtitle={formatDate(order.createdAt)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: wp(4), paddingBottom: wp(20) }}>
        {currentStep >= 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Tracking</Text>
            {STEPS.map((s, i) => {
              const done = i <= currentStep;
              const active = i === currentStep;
              return (
                <View key={s} style={styles.step}>
                  <View style={styles.stepLeft}>
                    <View style={[styles.dot, done && { backgroundColor: colors.success }, active && { borderColor: colors.success }]}>
                      {done ? <Ionicons name="checkmark" size={10} color={colors.white} /> : null}
                    </View>
                    {i < STEPS.length - 1 ? <View style={[styles.line, done && { backgroundColor: colors.success }]} /> : null}
                  </View>
                  <Text style={[styles.stepLabel, active && { color: colors.text, fontWeight: Bold }]}>
                    {capitalize(s)}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Items</Text>
          {(order.items || []).map((it, idx) => (
            <View key={it._id || idx} style={styles.item}>
              {it.image ? <Image source={{ uri: it.image }} style={styles.itemImg} /> : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle} numberOfLines={2}>{it.title}</Text>
                <Text style={styles.itemMeta}>Size: {it.size} · Qty: {it.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>{currency(it.totalPrice || (it.price * it.quantity))}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <Row label="Subtotal" value={currency(order.subtotal)} />
          <Row label="Shipping" value={order.shippingCost === 0 ? 'FREE' : currency(order.shippingCost)} />
          <Row label="Tax" value={currency(order.taxAmount)} />
          {order.discountAmount > 0 ? <Row label="Discount" value={`-${currency(order.discountAmount)}`} positive /> : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal}>{currency(order.totalAmount)}</Text>
          </View>
        </View>

        {canCancel ? (
          <Button label="Cancel Order" onPress={onCancel} loading={cancelling} variant="danger" />
        ) : null}
      </ScrollView>
    </View>
  );
}

function Row({ label, value, positive = false }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rLabel}>{label}</Text>
      <Text style={[styles.rVal, positive && { color: colors.success }]}>{value}</Text>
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
    marginBottom: wp(3),
  },
  cardTitle: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: ExtraBold,
    marginBottom: wp(3.5),
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepLeft: {
    alignItems: 'center',
    marginRight: wp(3),
    width: wp(5),
  },
  dot: {
    width: wp(5),
    height: wp(5),
    borderRadius: wp(2.5),
    backgroundColor: colors.border,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    width: 2,
    height: wp(6),
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  stepLabel: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    paddingTop: 2,
    paddingBottom: wp(6),
    fontWeight: Regular,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    paddingVertical: wp(2.5),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  itemImg: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(2),
    backgroundColor: colors.surface,
  },
  itemTitle: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: SemiBold,
  },
  itemMeta: {
    color: colors.textSecondary,
    fontSize: wp(3),
    fontWeight: Regular,
  },
  itemPrice: {
    color: colors.text,
    fontWeight: Bold,
    fontSize: wp(3.5),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: wp(2),
  },
  rLabel: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    fontWeight: Regular,
  },
  rVal: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: SemiBold,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: wp(3),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: wp(2),
  },
  totalLabel: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: ExtraBold,
  },
  totalVal: {
    color: colors.text,
    fontSize: wp(5),
    fontWeight: Black,
  },
});

let enhancer = connect(null, {
  fetchOrder,
  cancelOrder,
  showToast,
});

export default enhancer(OrderDetail);
