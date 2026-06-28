import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ScrollView, ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useGetAllOrdersQuery, useUpdateOrderStatusMutation } from '../../redux/api/apiSlice';
import { useAppDispatch } from '../../redux/store';
import { showToast } from '../../redux/slices/uiSlice';
import { useTheme } from '../../context/ThemeContext';
import { ORDER_STATUSES } from '../../constants';

const STATUS_FILTERS = ['all', ...ORDER_STATUSES];

// Valid forward-only transitions. An order can only move to a status
// listed here for its current status — never backwards through the lifecycle.
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  processing: '#8b5cf6',
  shipped: '#06b6d4',
  delivered: '#10b981',
  cancelled: '#ef4444',
  refunded: '#6b7280',
};

export default function AdminOrdersScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const [statusFilter, setStatusFilter] = useState('all');
  const { data, isLoading, isFetching, refetch } = useGetAllOrdersQuery({
    limit: 50,
    ...(statusFilter !== 'all' && { status: statusFilter }),
  });
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const orders = data?.data ?? [];

  const handleStatusChange = (order: any) => {
    const nextStatuses = ALLOWED_TRANSITIONS[order.orderStatus] ?? [];

    if (nextStatuses.length === 0) {
      Alert.alert(
        `Order #${order.orderNumber}`,
        `This order is ${order.orderStatus} and can't be changed any further.`,
        [{ text: 'OK', style: 'cancel' }],
      );
      return;
    }

    Alert.alert(
      `Order #${order.orderNumber}`,
      `Current status: ${order.orderStatus}\n\nChange to:`,
      [
        ...nextStatuses.map((status) => ({
          text: status.charAt(0).toUpperCase() + status.slice(1),
          onPress: async () => {
            try {
              await updateStatus({ id: order._id, orderStatus: status }).unwrap();
              dispatch(showToast({ message: `Order updated to ${status}`, type: 'success' }));
            } catch (err: any) {
              dispatch(showToast({ message: err?.data?.message ?? 'Update failed', type: 'error' }));
            }
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const renderOrder = ({ item, index }: { item: any; index: number }) => {
    const statusColor = STATUS_COLORS[item.orderStatus] ?? theme.colors.textSecondary;
    return (
      <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => handleStatusChange(item)}
          style={[styles.orderCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
        >
          <View style={styles.orderHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.orderNumber, { color: theme.colors.text }]}>#{item.orderNumber}</Text>
              <Text style={[styles.customerName, { color: theme.colors.textSecondary }]}>
                {item.user?.name ?? 'Guest'} · {item.user?.email ?? '—'}
              </Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{item.orderStatus}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.orderMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="cube-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {item.items?.length ?? 0} {item.items?.length === 1 ? 'item' : 'items'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="cash-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.text, fontWeight: '700' }]}>
                ${item.totalAmount?.toFixed(2) ?? '0.00'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={styles.tapHint}>
            <Text style={[styles.tapHintText, { color: theme.colors.textSecondary }]}>
              Tap to change status
            </Text>
            <Ionicons name="chevron-forward" size={14} color={theme.colors.textSecondary} />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}
        <View>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>All Orders</Text>
          <Text style={[styles.headerSub, { color: theme.colors.textSecondary }]}>
            {data?.pagination?.total ?? 0} total
          </Text>
        </View>
        <TouchableOpacity onPress={refetch} hitSlop={12} disabled={isFetching}>
          <Ionicons
            name="refresh"
            size={22}
            color={isFetching ? theme.colors.textSecondary : theme.colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Status filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((status) => {
          const active = statusFilter === status;
          return (
            <TouchableOpacity
              key={status}
              onPress={() => setStatusFilter(status)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.text : 'transparent',
                  borderColor: active ? theme.colors.text : theme.colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? theme.colors.background : theme.colors.text,
                  fontSize: 13,
                  fontWeight: '600',
                  textTransform: 'capitalize',
                }}
              >
                {status}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* List */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.text} />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="receipt-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>No orders yet</Text>
          <Text style={[styles.emptySub, { color: theme.colors.textSecondary }]}>
            Orders from customers will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item._id}
          renderItem={renderOrder}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={refetch}
              tintColor={theme.colors.text}
            />
          }
        />
      )}

      {isUpdating && (
        <View style={styles.updatingOverlay}>
          <ActivityIndicator color="#fff" size="large" />
        </View>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  headerSub: { fontSize: 12, marginTop: 2, textAlign: 'center' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  orderCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  orderHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  orderNumber: { fontSize: 16, fontWeight: '700' },
  customerName: { fontSize: 12, marginTop: 4 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  divider: { height: 1, marginVertical: 12 },
  orderMeta: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 13 },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 4,
  },
  tapHintText: { fontSize: 11 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center' },
  updatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
