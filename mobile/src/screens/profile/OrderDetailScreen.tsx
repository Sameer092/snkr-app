import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGetOrderQuery, useCancelOrderMutation } from '../../redux/api/apiSlice';
import { SkeletonLoader } from '../../components/loaders/SkeletonLoader';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';

const STATUS_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderDetailScreen({ navigation, route }: any) {
  const { orderId } = route.params;
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useGetOrderQuery(orderId);
  const [cancelOrder, { isLoading: cancelling }] = useCancelOrderMutation();
  const order = data?.data?.order;

  const handleCancel = () => {
    Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
      { text: 'Keep Order', style: 'cancel' },
      {
        text: 'Cancel Order',
        style: 'destructive',
        onPress: async () => {
          await cancelOrder({ id: orderId, reason: 'Customer request' });
          navigation.goBack();
        },
      },
    ]);
  };

  const currentStep = order ? STATUS_STEPS.indexOf(order.orderStatus) : -1;

  if (isLoading || !order) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background, padding: 20, paddingTop: insets.top + 60 }]}>
        {[...Array(5)].map((_, i) => <SkeletonLoader key={i} height={i === 0 ? 140 : 80} borderRadius={16} style={{ marginBottom: 12 }} />)}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{order.orderNumber}</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 11, textAlign: 'center' }}>
            {new Date(order.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {/* Status timeline */}
        {currentStep >= 0 && currentStep < STATUS_STEPS.length && (
          <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Tracking</Text>
            {STATUS_STEPS.map((status, i) => {
              const completed = i <= currentStep;
              const active = i === currentStep;
              return (
                <View key={status} style={styles.timelineStep}>
                  <View style={styles.timelineLeft}>
                    <View style={[
                      styles.timelineDot,
                      { backgroundColor: completed ? theme.colors.success : theme.colors.border, borderColor: active ? theme.colors.success : 'transparent' },
                    ]}>
                      {completed && <Ionicons name="checkmark" size={12} color="#fff" />}
                    </View>
                    {i < STATUS_STEPS.length - 1 && (
                      <View style={[styles.timelineLine, { backgroundColor: completed ? theme.colors.success : theme.colors.border }]} />
                    )}
                  </View>
                  <Text style={[styles.timelineLabel, { color: active ? theme.colors.text : theme.colors.textSecondary, fontWeight: active ? '700' : '400' }]}>
                    {status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Items */}
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Items</Text>
          {order.items.map((item: any) => (
            <View key={item._id} style={[styles.orderItem, { borderBottomColor: theme.colors.border }]}>
              {item.image && <Image source={{ uri: item.image }} style={styles.itemImage} resizeMode="cover" />}
              <View style={{ flex: 1 }}>
                <Text style={[{ color: theme.colors.text, fontWeight: '600' }]} numberOfLines={2}>{item.title}</Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Size: {item.size} · Qty: {item.quantity}</Text>
              </View>
              <Text style={{ color: theme.colors.text, fontWeight: '700' }}>${item.totalPrice?.toFixed(0)}</Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Summary</Text>
          {[
            ['Subtotal', `$${order.subtotal?.toFixed(2)}`],
            ['Shipping', order.shippingCost === 0 ? 'FREE' : `$${order.shippingCost?.toFixed(2)}`],
            ['Tax', `$${order.taxAmount?.toFixed(2)}`],
            ...(order.discountAmount > 0 ? [['Discount', `-$${order.discountAmount?.toFixed(2)}`]] : []),
          ].map(([label, value]) => (
            <View key={label} style={styles.summaryRow}>
              <Text style={{ color: theme.colors.textSecondary }}>{label}</Text>
              <Text style={{ color: theme.colors.text, fontWeight: '600' }}>{value}</Text>
            </View>
          ))}
          <View style={[styles.totalRow, { borderTopColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '800' }}>Total</Text>
            <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: '900' }}>${order.totalAmount?.toFixed(2)}</Text>
          </View>
        </View>

        {/* Cancel button */}
        {['pending', 'confirmed'].includes(order.orderStatus) && (
          <PrimaryButton
            title="Cancel Order"
            onPress={handleCancel}
            loading={cancelling}
            variant="danger"
            size="md"
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
  },
  headerTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  card: { borderRadius: 16, padding: 16, borderWidth: 0.5, marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 14 },
  timelineStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 0 },
  timelineLeft: { alignItems: 'center', marginRight: 12, width: 20 },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { width: 2, height: 24, marginVertical: 4 },
  timelineLabel: { fontSize: 14, paddingTop: 2, paddingBottom: 24 },
  orderItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 0.5 },
  itemImage: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#111' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, marginTop: 4 },
});
