import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { loadCart, updateCartItem, removeCartItem } from '@store/Cart/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';
import { effectivePrice, cartSubtotal, computeTotals } from '@utils/pricing';
import { Button, EmptyState, Header } from '@components/common';

function Cart({ navigation, items, loadCart, updateCartItem, removeCartItem, showHUD, hideHUD, showToast }) {
  const insets = useSafeAreaInsets();

  const fail = (e) => showToast({ message: errorMessage(e), type: 'error' });

  useFocusEffect(useCallback(() => { loadCart().catch(fail); }, []));

  const { subtotal, shipping, tax, total } = computeTotals(cartSubtotal(items));

  const remove = async (itemId) => {
    showHUD();
    try { await removeCartItem(itemId); } catch (e) { fail(e); }
    hideHUD();
  };

  const changeQty = async (itemId, qty) => {
    if (qty < 1) return remove(itemId);
    showHUD();
    // Without the message a refused change (for example not enough stock) looked like a dead button.
    try { await updateCartItem(itemId, { quantity: qty }); } catch (e) { fail(e); }
    hideHUD();
  };

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <Header title="Cart" />
        <EmptyState
          icon="bag-handle-outline"
          title="Your cart is empty"
          description="Add a few pairs and treat yourself."
          actionLabel="Start shopping"
          onAction={() => navigation.navigate('Home')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Header title="Cart" subtitle={`${items.length} ${items.length === 1 ? 'item' : 'items'}`} />

      <FlatList
        data={items}
        keyExtractor={(it) => it._id}
        contentContainerStyle={{ padding: wp(4), paddingBottom: wp(40) }}
        renderItem={({ item }) => {
          const price = effectivePrice(item.product);
          const img = item.product?.images?.[0]?.url;
          return (
            <View style={styles.row}>
              {img ? <Image source={{ uri: img }} style={styles.thumb} /> : <View style={[styles.thumb, { backgroundColor: colors.surface }]} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.brand} numberOfLines={1}>{item.product?.brand}</Text>
                <Text style={styles.title} numberOfLines={2}>{item.product?.title}</Text>
                <Text style={styles.meta}>Size {item.size}</Text>
                <Text style={styles.price}>{currency(price * item.quantity)}</Text>
              </View>
              <View style={styles.qtyCol}>
                <TouchableOpacity onPress={() => remove(item._id)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={colors.error} />
                </TouchableOpacity>
                <View style={styles.qtyBox}>
                  <TouchableOpacity onPress={() => changeQty(item._id, item.quantity - 1)} hitSlop={6}>
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={styles.qty}>{item.quantity}</Text>
                  <TouchableOpacity onPress={() => changeQty(item._id, item.quantity + 1)} hitSlop={6}>
                    <Ionicons name="add" size={16} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.summary, { paddingBottom: insets.bottom + wp(4) }]}>
        <SummaryRow label="Subtotal" value={currency(subtotal)} />
        <SummaryRow label="Shipping" value={shipping === 0 ? 'FREE' : currency(shipping)} />
        <SummaryRow label="Tax" value={currency(tax)} />
        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{currency(total)}</Text>
        </View>
        <Button label="Checkout" onPress={() => navigation.navigate('Checkout')} size="lg" style={{ marginTop: wp(3) }} />
      </View>
    </View>
  );
}

function SummaryRow({ label, value }) {
  return (
    <View style={styles.sumRow}>
      <Text style={styles.sumLabel}>{label}</Text>
      <Text style={styles.sumValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: wp(4),
    padding: wp(3),
    marginBottom: wp(3),
    gap: wp(3),
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(3),
  },
  brand: {
    color: colors.textSecondary,
    fontSize: wp(2.8),
    fontWeight: Bold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: ExtraBold,
    marginTop: 2,
  },
  meta: {
    color: colors.textSecondary,
    fontSize: wp(3),
    marginTop: wp(1),
  },
  price: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Black,
    marginTop: wp(1),
  },
  qtyCol: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    backgroundColor: colors.surface,
    paddingHorizontal: wp(2.5),
    paddingVertical: wp(1.5),
    borderRadius: wp(2),
  },
  qty: {
    color: colors.text,
    fontWeight: Bold,
    fontSize: wp(3.5),
    minWidth: wp(4),
    textAlign: 'center',
  },
  summary: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: wp(4),
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: wp(1.5),
  },
  sumLabel: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    fontWeight: Regular,
  },
  sumValue: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: SemiBold,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: wp(2),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  totalLabel: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Black,
  },
  totalValue: {
    color: colors.text,
    fontSize: wp(6),
    fontWeight: Black,
  },
});

let connectState = (state) => ({
  items: state.Cart.cart.get('items') || [],
});

let enhancer = connect(connectState, {
  loadCart,
  updateCartItem,
  removeCartItem,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(Cart);
