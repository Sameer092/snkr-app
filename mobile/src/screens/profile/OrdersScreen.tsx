import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGetMyOrdersQuery } from '../../redux/api/apiSlice';
import { SkeletonLoader } from '../../components/loaders/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const statusColors: Record<string, string> = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  processing: '#8B5CF6',
  shipped: '#06B6D4',
  out_for_delivery: '#10B981',
  delivered: '#22C55E',
  cancelled: '#EF4444',
  return_requested: '#F97316',
  returned: '#6B7280',
};

const OrderCard = ({ order, onPress, theme }: any) => (
  <Animated.View entering={FadeInDown.springify()}>
    <TouchableOpacity
      onPress={onPress}
      style={[styles.orderCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
      activeOpacity={0.8}
    >
      <View style={styles.orderTop}>
        <Text style={[styles.orderNumber, { color: theme.colors.text }]}>{order.orderNumber}</Text>
        <View style={[styles.statusBadge, { backgroundColor: `${statusColors[order.orderStatus] || '#666'}20` }]}>
          <Text style={[styles.statusText, { color: statusColors[order.orderStatus] || '#666' }]}>
            {order.orderStatus.replace(/_/g, ' ').toUpperCase()}
          </Text>
        </View>
      </View>
      <Text style={[styles.orderDate, { color: theme.colors.textSecondary }]}>
        {new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </Text>
      <View style={styles.orderBottom}>
        <Text style={[styles.itemCount, { color: theme.colors.textSecondary }]}>
          {order.items?.length ?? 0} item{(order.items?.length ?? 0) !== 1 ? 's' : ''}
        </Text>
        <Text style={[styles.orderTotal, { color: theme.colors.text }]}>
          ${order.totalAmount?.toFixed(2)}
        </Text>
      </View>
    </TouchableOpacity>
  </Animated.View>
);

export default function OrdersScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useGetMyOrdersQuery({ limit: 20 });
  const orders = data?.data ?? [];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>My Orders</Text>
        <View style={{ width: 28 }} />
      </View>

      {isLoading ? (
        <View style={{ padding: 16, gap: 12 }}>
          {[...Array(4)].map((_, i) => <SkeletonLoader key={i} height={100} borderRadius={16} />)}
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cube-outline" size={72} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No orders yet</Text>
          <Text style={{ color: theme.colors.textSecondary, textAlign: 'center' }}>
            Your orders will appear here once you make a purchase.
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item: any) => item._id}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              theme={theme}
              onPress={() => navigation.navigate(SCREEN_NAMES.ORDER_DETAIL, { orderId: item._id })}
            />
          )}
          contentContainerStyle={{ padding: 16, gap: 12 }}
        />
      )}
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
  title: { fontSize: 20, fontWeight: '800' },
  orderCard: { borderRadius: 16, padding: 16, borderWidth: 0.5 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  orderNumber: { fontSize: 15, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  orderDate: { fontSize: 12, marginBottom: 10 },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemCount: { fontSize: 13 },
  orderTotal: { fontSize: 18, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  emptyTitle: { fontSize: 22, fontWeight: '800' },
});
