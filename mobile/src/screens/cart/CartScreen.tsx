import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Image,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import Animated, { FadeInDown, SlideOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import {
  useGetCartQuery,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
  useApplyCouponMutation,
} from '../../redux/api/apiSlice';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SkeletonLoader } from '../../components/loaders/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { useAppDispatch } from '../../redux/store';
import { showToast } from '../../redux/slices/uiSlice';
import { SCREEN_NAMES } from '../../constants';

const TAX_RATE = 0.08;
const SHIPPING_THRESHOLD = 100;
const SHIPPING_COST = 9.99;

const CartItemRow = ({ item, onRemove, onUpdateQty }: any) => {
  const { theme } = useTheme();
  const price = item.product.salePrice ?? item.product.price;

  return (
    <Animated.View entering={FadeInDown.springify()} exiting={SlideOutLeft} style={[styles.cartItem, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
      <Image
        source={{ uri: item.product.images[0]?.url }}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemInfo}>
        <Text style={[styles.itemBrand, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {item.product.brand}
        </Text>
        <Text style={[styles.itemTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {item.product.title}
        </Text>
        <Text style={[styles.itemMeta, { color: theme.colors.textSecondary }]}>
          Size: US {item.size}
        </Text>
        <View style={styles.itemBottom}>
          <Text style={[styles.itemPrice, { color: theme.colors.text }]}>
            ${(price * item.quantity).toFixed(0)}
          </Text>
          <View style={[styles.qtyControl, { backgroundColor: theme.colors.surface }]}>
            <TouchableOpacity
              onPress={() => onUpdateQty(item._id, item.quantity - 1)}
              style={styles.qtyBtn}
            >
              <Text style={{ color: theme.colors.text, fontSize: 16 }}>−</Text>
            </TouchableOpacity>
            <Text style={[styles.qtyValue, { color: theme.colors.text }]}>{item.quantity}</Text>
            <TouchableOpacity
              onPress={() => onUpdateQty(item._id, item.quantity + 1)}
              style={styles.qtyBtn}
            >
              <Text style={{ color: theme.colors.text, fontSize: 16 }}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <TouchableOpacity onPress={() => onRemove(item._id)} style={styles.removeBtn}>
        <Ionicons name="close" size={20} color={theme.colors.error} />
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function CartScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const { data, isLoading } = useGetCartQuery();
  const [updateItem] = useUpdateCartItemMutation();
  const [removeItem] = useRemoveFromCartMutation();
  const [applyCoupon] = useApplyCouponMutation();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const cart = data?.data?.cart;
  const items = cart?.items?.filter((i: any) => !i.savedForLater) ?? [];

  const subtotal = items.reduce((acc: number, item: any) => {
    const price = item.product?.salePrice ?? item.product?.price ?? 0;
    return acc + price * item.quantity;
  }, 0);

  const discount = cart?.couponDiscount ?? 0;
  const shipping = subtotal >= SHIPPING_THRESHOLD ? 0 : subtotal > 0 ? SHIPPING_COST : 0;
  const tax = (subtotal - discount) * TAX_RATE;
  const total = subtotal - discount + shipping + tax;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      await applyCoupon({ couponCode: couponInput.trim() }).unwrap();
      dispatch(showToast({ message: '🎉 Coupon applied!', type: 'success' }));
    } catch (err: any) {
      dispatch(showToast({ message: err?.data?.message || 'Invalid coupon', type: 'error' }));
    } finally {
      setCouponLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background, paddingTop: insets.top + 20 }]}>
        {[...Array(3)].map((_, i) => <SkeletonLoader key={i} height={120} borderRadius={12} style={{ marginHorizontal: 16, marginBottom: 12 }} />)}
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={[styles.container, styles.emptyContainer, { backgroundColor: theme.colors.background }]}>
        <Ionicons name="bag-handle-outline" size={80} color={theme.colors.textSecondary} />
        <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>Your cart is empty</Text>
        <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
          Discover premium sneakers and add your favorites.
        </Text>
        <View style={{ marginTop: 24, width: '80%' }}>
          <PrimaryButton
            title="Start Shopping"
            onPress={() => navigation.navigate(SCREEN_NAMES.HOME)}
            size="lg"
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Cart</Text>
        <Text style={[styles.headerCount, { color: theme.colors.textSecondary }]}>
          {items.length} item{items.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item: any) => item._id}
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            onRemove={(itemId: string) => removeItem(itemId)}
            onUpdateQty={(itemId: string, qty: number) => updateItem({ itemId, quantity: qty })}
          />
        )}
        contentContainerStyle={{ padding: 16, paddingBottom: 280 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListFooterComponent={
          <View style={{ marginTop: 20 }}>
            {/* Coupon */}
            <View style={[styles.couponRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <TextInput
                style={[styles.couponInput, { color: theme.colors.text }]}
                placeholder="Promo code"
                placeholderTextColor={theme.colors.placeholder}
                value={couponInput}
                onChangeText={setCouponInput}
                autoCapitalize="characters"
              />
              <TouchableOpacity
                onPress={handleApplyCoupon}
                disabled={couponLoading || !couponInput}
                style={[styles.couponBtn, { backgroundColor: couponInput ? theme.colors.text : theme.colors.border }]}
              >
                <Text style={{ color: couponInput ? theme.colors.background : theme.colors.textTertiary, fontWeight: '700', fontSize: 13 }}>
                  {couponLoading ? '...' : 'Apply'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Order summary */}
            <View style={[styles.summary, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
              <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>Order Summary</Text>

              {[
                { label: 'Subtotal', value: `$${subtotal.toFixed(2)}` },
                ...(discount > 0 ? [{ label: 'Discount', value: `-$${discount.toFixed(2)}`, isDiscount: true }] : []),
                { label: 'Shipping', value: shipping === 0 ? 'FREE 🎉' : `$${shipping.toFixed(2)}` },
                { label: 'Tax (8%)', value: `$${tax.toFixed(2)}` },
              ].map((row: any) => (
                <View key={row.label} style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: theme.colors.textSecondary }]}>{row.label}</Text>
                  <Text style={[styles.summaryValue, { color: row.isDiscount ? theme.colors.success : theme.colors.text }]}>
                    {row.value}
                  </Text>
                </View>
              ))}

              <View style={[styles.totalRow, { borderTopColor: theme.colors.border }]}>
                <Text style={[styles.totalLabel, { color: theme.colors.text }]}>Total</Text>
                <Text style={[styles.totalValue, { color: theme.colors.text }]}>${total.toFixed(2)}</Text>
              </View>

              {subtotal < SHIPPING_THRESHOLD && subtotal > 0 && (
                <Text style={[styles.shippingHint, { color: theme.colors.textSecondary }]}>
                  Add ${(SHIPPING_THRESHOLD - subtotal).toFixed(0)} more for free shipping
                </Text>
              )}
            </View>
          </View>
        }
      />

      {/* Checkout button */}
      <View style={[styles.checkoutBar, { paddingBottom: insets.bottom + 16, backgroundColor: theme.colors.background, borderTopColor: theme.colors.border }]}>
        <PrimaryButton
          title={`Checkout · $${total.toFixed(2)}`}
          onPress={() => navigation.navigate(SCREEN_NAMES.CHECKOUT)}
          size="lg"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 24, fontWeight: '800', marginTop: 20, letterSpacing: -0.5 },
  emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginTop: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
  },
  headerTitle: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  headerCount: { fontSize: 14, paddingBottom: 4 },
  cartItem: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 0.5,
    overflow: 'hidden',
    padding: 12,
  },
  itemImage: { width: 90, height: 90, borderRadius: 10, backgroundColor: '#111' },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemBrand: { fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 2 },
  itemTitle: { fontSize: 14, fontWeight: '600', lineHeight: 18, marginBottom: 4 },
  itemMeta: { fontSize: 12, marginBottom: 8 },
  itemBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemPrice: { fontSize: 18, fontWeight: '800' },
  qtyControl: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, overflow: 'hidden' },
  qtyBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qtyValue: { width: 28, textAlign: 'center', fontSize: 14, fontWeight: '700' },
  removeBtn: { padding: 8, alignSelf: 'flex-start' },
  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  couponInput: { flex: 1, height: 48, paddingHorizontal: 16, fontSize: 14, letterSpacing: 1 },
  couponBtn: { height: 48, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  summary: { borderRadius: 16, padding: 16, borderWidth: 0.5 },
  summaryTitle: { fontSize: 16, fontWeight: '800', marginBottom: 14, letterSpacing: -0.3 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14 },
  summaryValue: { fontSize: 14, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, borderTopWidth: 1, marginTop: 4 },
  totalLabel: { fontSize: 18, fontWeight: '800' },
  totalValue: { fontSize: 22, fontWeight: '900' },
  shippingHint: { fontSize: 12, textAlign: 'center', marginTop: 10 },
  checkoutBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 0.5,
  },
});
