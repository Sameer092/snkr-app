import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ActivityIndicator, RefreshControl, Image, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useGetProductsQuery } from '../../redux/api/apiSlice';
import { useAppDispatch } from '../../redux/store';
import { showToast } from '../../redux/slices/uiSlice';
import { useTheme } from '../../context/ThemeContext';

export default function AdminProductsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState('');

  const { data, isLoading, isFetching, refetch } = useGetProductsQuery({ limit: 50 });
  const products: any[] = data?.data ?? [];
  const total = data?.pagination?.total ?? products.length;

  const filtered = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.toLowerCase();
    return products.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q),
    );
  }, [products, query]);

  const handleAdd = () => {
    dispatch(showToast({ message: 'Add product coming soon', type: 'info' }));
  };

  const handleEdit = (_p: any) => {
    dispatch(showToast({ message: 'Edit coming soon', type: 'info' }));
  };

  const renderProduct = ({ item, index }: { item: any; index: number }) => {
    const img = item.images?.[0]?.url ?? item.images?.[0];
    const isActive = item.isActive !== false;
    const hasSale = item.isOnSale && item.salePrice;

    return (
      <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => handleEdit(item)}
          style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}
        >
          {img ? (
            <Image source={{ uri: img }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.thumbPh, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="cube-outline" size={28} color={theme.colors.textSecondary} />
            </View>
          )}

          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <View
                style={[
                  styles.statusPill,
                  isActive
                    ? { backgroundColor: '#10b98120', borderColor: '#10b981' }
                    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: isActive ? '#10b981' : theme.colors.textSecondary },
                  ]}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
            </View>

            <Text style={[styles.meta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
              {item.brand ?? '—'} · {item.category ?? '—'}
            </Text>

            <View style={styles.bottomRow}>
              <View style={styles.priceRow}>
                {hasSale ? (
                  <>
                    <Text style={[styles.price, { color: theme.colors.text }]}>
                      ${item.salePrice?.toFixed(2)}
                    </Text>
                    <Text style={[styles.priceStrike, { color: theme.colors.textSecondary }]}>
                      ${item.price?.toFixed(2)}
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.price, { color: theme.colors.text }]}>
                    ${item.price?.toFixed(2) ?? '0.00'}
                  </Text>
                )}
              </View>
              <View style={styles.stockRow}>
                <Ionicons name="layers-outline" size={13} color={theme.colors.textSecondary} />
                <Text style={[styles.stockText, { color: theme.colors.textSecondary }]}>
                  {item.totalStock ?? 0} units
                </Text>
              </View>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background, paddingTop: insets.top }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Products</Text>
          <Text style={[styles.headerSub, { color: theme.colors.textSecondary }]}>
            {total} {total === 1 ? 'product' : 'products'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleAdd}
          hitSlop={12}
          style={[styles.addBtn, { backgroundColor: theme.colors.text }]}
        >
          <Ionicons name="add" size={22} color={theme.colors.background} />
        </TouchableOpacity>
      </View>

      <View style={[styles.searchWrap, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
        <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search products by title or brand"
          placeholderTextColor={theme.colors.textTertiary}
          style={[styles.searchInput, { color: theme.colors.text }]}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.text} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="cube-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            {query ? 'No matches' : 'No products yet'}
          </Text>
          <Text style={[styles.emptySub, { color: theme.colors.textSecondary }]}>
            {query ? 'Try a different search.' : 'Add products to start selling.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          renderItem={renderProduct}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  headerTitle: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, marginTop: 2 },
  addBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  thumb: { width: 64, height: 64, borderRadius: 12 },
  thumbPh: { alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  meta: { fontSize: 12, marginBottom: 6 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  price: { fontSize: 14, fontWeight: '800' },
  priceStrike: { fontSize: 12, textDecorationLine: 'line-through' },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stockText: { fontSize: 12, fontWeight: '600' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center' },
});
