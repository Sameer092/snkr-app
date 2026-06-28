import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGetMyOrdersQuery } from '../../redux/api/apiSlice';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

type NotifIcon = keyof typeof Ionicons.glyphMap;

type OrderNotification = {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  icon: NotifIcon;
  iconColor: string;
  title: string;
  body: string;
  timestamp: string;
};

const STATUS_PRESENTATION: Record<string, { icon: NotifIcon; color: string; title: (orderNumber: string) => string; body: string }> = {
  pending: {
    icon: 'receipt-outline',
    color: '#f59e0b',
    title: () => 'Order Placed',
    body: 'We\'ve received your order and are getting it ready.',
  },
  confirmed: {
    icon: 'checkmark-circle-outline',
    color: '#3b82f6',
    title: () => 'Order Confirmed',
    body: 'Payment received. Your order is being prepared.',
  },
  processing: {
    icon: 'cube-outline',
    color: '#8b5cf6',
    title: () => 'Order Processing',
    body: 'Your items are being packed and will ship soon.',
  },
  shipped: {
    icon: 'airplane-outline',
    color: '#06b6d4',
    title: () => 'Order Shipped',
    body: 'Your order is on its way! Track it in order details.',
  },
  out_for_delivery: {
    icon: 'bicycle-outline',
    color: '#06b6d4',
    title: () => 'Out for Delivery',
    body: 'Your order is out for delivery — arriving today!',
  },
  delivered: {
    icon: 'checkmark-done-circle',
    color: '#10b981',
    title: () => 'Delivered',
    body: 'Your order has been delivered. Enjoy your new kicks!',
  },
  cancelled: {
    icon: 'close-circle-outline',
    color: '#ef4444',
    title: () => 'Order Cancelled',
    body: 'Your order has been cancelled.',
  },
  refunded: {
    icon: 'cash-outline',
    color: '#6b7280',
    title: () => 'Refund Issued',
    body: 'Your refund has been processed.',
  },
};

const formatTimeAgo = (ts: string): string => {
  const diff = Date.now() - new Date(ts).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
};

export default function NotificationsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading, isFetching, refetch } = useGetMyOrdersQuery({ limit: 30 });

  const notifications: OrderNotification[] = useMemo(() => {
    const orders = data?.data ?? [];
    const items: OrderNotification[] = [];
    for (const order of orders) {
      const events = order.trackingEvents ?? [];
      for (const event of events) {
        const preset = STATUS_PRESENTATION[event.status];
        if (!preset) continue;
        items.push({
          id: `${order._id}-${event._id ?? event.timestamp}`,
          orderId: order._id,
          orderNumber: order.orderNumber,
          status: event.status,
          icon: preset.icon,
          iconColor: preset.color,
          title: preset.title(order.orderNumber),
          body: `${preset.body}  ·  #${order.orderNumber}`,
          timestamp: event.timestamp,
        });
      }
    }
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items;
  }, [data]);

  const handleNotificationPress = (notif: OrderNotification) => {
    navigation.navigate(SCREEN_NAMES.ORDER_DETAIL, { orderId: notif.orderId });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Notifications</Text>
        <View style={{ width: 24 }} />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.text} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={refetch}
              tintColor={theme.colors.text}
            />
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).springify()}>
              <TouchableOpacity
                style={[
                  styles.notifItem,
                  { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border },
                ]}
                onPress={() => handleNotificationPress(item)}
                activeOpacity={0.7}
              >
                <View style={[styles.notifIcon, { backgroundColor: item.iconColor + '20' }]}>
                  <Ionicons name={item.icon} size={22} color={item.iconColor} />
                </View>
                <View style={styles.notifContent}>
                  <View style={styles.notifHeader}>
                    <Text style={[styles.notifTitle, { color: theme.colors.text }]}>{item.title}</Text>
                    <Text style={[styles.notifTime, { color: theme.colors.textTertiary }]}>
                      {formatTimeAgo(item.timestamp)}
                    </Text>
                  </View>
                  <Text style={[styles.notifBody, { color: theme.colors.textSecondary }]} numberOfLines={2}>
                    {item.body}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </Animated.View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-outline" size={72} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No notifications yet</Text>
              <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 }}>
                You'll get notifications about your order updates here.
              </Text>
            </View>
          }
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
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    gap: 12,
  },
  notifIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  notifContent: { flex: 1 },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { fontSize: 14, fontWeight: '700', flex: 1, marginRight: 8 },
  notifTime: { fontSize: 11 },
  notifBody: { fontSize: 13, lineHeight: 18 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '800' },
});
