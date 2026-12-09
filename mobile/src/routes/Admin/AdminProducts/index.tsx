import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Image, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Medium, Regular, SemiBold } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { fetchProducts } from '@store/Products/actions';
import { showToast } from '@store/Common/actions';
import { EmptyState, Skeleton } from '@components/common';

function AdminProducts({ fetchProducts, showToast }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchProducts({ limit: 50 });
      setProducts(res?.data || res?.products || []);
    } catch (e) { setProducts([]); }
  }, [fetchProducts]);

  useEffect(() => {
    (async () => { await load(); setLoading(false); })();
  }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const filtered = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.toLowerCase();
    return products.filter((p) => p.title?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q));
  }, [products, query]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Products</Text>
          <Text style={styles.subtitle}>{products.length} {products.length === 1 ? 'product' : 'products'}</Text>
        </View>
        <TouchableOpacity
          onPress={() => showToast({ message: 'Add product coming soon', type: 'info' })}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={22} color={colors.background} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search products"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
          autoCapitalize="none"
        />
        {query.length > 0 ? (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={{ padding: wp(4), gap: wp(3) }}>
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} height={wp(22)} borderRadius={wp(4)} />)}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p._id}
          contentContainerStyle={{ padding: wp(4), gap: wp(2.5) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}
          renderItem={({ item }) => {
            const img = item.images?.[0]?.url ?? item.images?.[0];
            const isActive = item.isActive !== false;
            const hasSale = item.salePrice && item.salePrice < item.price;
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => showToast({ message: 'Edit coming soon', type: 'info' })}
              >
                {img ? (
                  <Image source={{ uri: img }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbPh]}>
                    <Ionicons name="cube-outline" size={26} color={colors.textSecondary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.pTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={[styles.pill, isActive ? styles.pillActive : styles.pillInactive]}>
                      <Text style={[styles.pillText, { color: isActive ? colors.success : colors.textSecondary }]}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.meta} numberOfLines={1}>{item.brand} · {item.category}</Text>
                  <View style={styles.bottom}>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{currency(hasSale ? item.salePrice : item.price)}</Text>
                      {hasSale ? <Text style={styles.priceOld}>{currency(item.price)}</Text> : null}
                    </View>
                    <View style={styles.stock}>
                      <Ionicons name="layers-outline" size={13} color={colors.textSecondary} />
                      <Text style={styles.stockText}>{item.totalStock ?? 0} units</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title={query ? 'No matches' : 'No products yet'}
              description={query ? 'Try a different search.' : 'Add products to start selling.'}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3),
  },
  title: {
    color: colors.text,
    fontSize: wp(7),
    fontWeight: Black,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: wp(3.2),
    marginTop: 2,
    fontWeight: Regular,
  },
  addBtn: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(3),
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: wp(4),
    marginBottom: wp(2),
    borderRadius: wp(3),
    paddingHorizontal: wp(3.5),
    paddingVertical: wp(2.5),
    gap: wp(2),
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: Medium,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(3),
    gap: wp(3),
  },
  thumb: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(3),
    backgroundColor: colors.surface,
  },
  thumbPh: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: 4,
  },
  pTitle: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: Bold,
    flex: 1,
  },
  meta: {
    color: colors.textSecondary,
    fontSize: wp(3),
    marginBottom: 6,
    fontWeight: Regular,
  },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  price: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: ExtraBold,
  },
  priceOld: {
    color: colors.textSecondary,
    fontSize: wp(3),
    textDecorationLine: 'line-through',
  },
  stock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stockText: {
    color: colors.textSecondary,
    fontSize: wp(3),
    fontWeight: SemiBold,
  },
  pill: {
    paddingHorizontal: wp(2),
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillActive: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success,
  },
  pillInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  pillText: {
    fontSize: wp(2.5),
    fontWeight: Bold,
  },
});

let enhancer = connect(null, { fetchProducts, showToast });

export default enhancer(AdminProducts);
