import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useDebouncedCallback } from 'use-debounce';
import { connect } from 'react-redux';
import colors from '@colors';
import { Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp } from '@utils/utilities';
import { BRANDS, CATEGORIES, SORT_OPTIONS } from '@config/constant';
import { fetchProducts, searchProducts } from '@store/Products/actions';
import { addSearchHistory } from '@store/Common/actions';
import ProductCard from '@components/ProductCard';
import { EmptyState, Skeleton } from '@components/common';

function Search({ navigation, route, searchHistory, fetchProducts, searchProducts, addSearchHistory }) {
  const insets = useSafeAreaInsets();
  const initialCat = route?.params?.category ?? '';

  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState(initialCat);
  const [sort, setSort] = useState('newest');

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const params = {
        sortBy: sort,
        ...(query && { q: query }),
        ...(brand && { brand }),
        ...(category && { category }),
      };
      const action = query ? searchProducts : fetchProducts;
      const res = await action(params);
      setItems(res?.data ?? []);
    } catch (e) {
      setItems([]);
      setFailed(true);
    }
    setLoading(false);
  }, [query, brand, category, sort]);

  const debouncedLoad = useDebouncedCallback(load, 400);

  useEffect(() => { debouncedLoad(); }, [query, brand, category, sort]);

  const onSubmit = () => {
    if (query.trim()) addSearchHistory(query.trim());
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={onSubmit}
            placeholder="Search sneakers, brands…"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          <FilterChip label="All" active={!category && !brand} onPress={() => { setCategory(''); setBrand(''); }} />
          {CATEGORIES.map((c) => (
            <FilterChip key={c.id} label={c.label} active={category === c.id} onPress={() => setCategory(category === c.id ? '' : c.id)} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {BRANDS.slice(0, 10).map((b) => (
            <FilterChip key={b} label={b} small active={brand === b} onPress={() => setBrand(brand === b ? '' : b)} />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <FlatList
          data={[1, 2, 3, 4, 5, 6]}
          keyExtractor={(i) => String(i)}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={{ gap: wp(3) }}
          renderItem={() => <Skeleton width={wp(44)} height={wp(60)} borderRadius={wp(4)} style={{ marginBottom: wp(3) }} />}
        />
      ) : failed ? (
        <EmptyState icon="cloud-offline-outline" title="Search failed" description="Check your connection and try again." actionLabel="Retry" onAction={load} />
      ) : items.length === 0 ? (
        <EmptyState icon="search-outline" title="No results" description="Try a different search or filter." />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it._id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={{ gap: wp(3), marginBottom: wp(3) }}
          renderItem={({ item }) => (
            <ProductCard product={item} width={wp(44)} onPress={() => navigation.navigate('ProductDetail', { productId: item._id })} />
          )}
        />
      )}
    </View>
  );
}

function FilterChip({ label, active, small = false, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        small && { paddingHorizontal: wp(3) },
        { backgroundColor: active ? colors.text : 'transparent', borderColor: active ? colors.text : colors.border },
      ]}
    >
      <Text style={{ color: active ? colors.background : colors.text, fontWeight: SemiBold, fontSize: wp(3.2) }}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(3),
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    backgroundColor: colors.card,
    borderRadius: wp(3),
    paddingHorizontal: wp(4),
    paddingVertical: wp(3),
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Regular,
    padding: 0,
  },
  chipsWrap: {
    paddingBottom: wp(3),
  },
  row: {
    paddingHorizontal: wp(4),
    alignItems: 'center',
    gap: wp(2),
  },
  chip: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(2),
    borderRadius: 999,
    borderWidth: 1,
    marginRight: wp(2),
  },
  grid: {
    padding: wp(4),
  },
});

let connectState = (state) => ({
  searchHistory: state.Common.common.get('searchHistory') ?? [],
});

let enhancer = connect(connectState, {
  fetchProducts,
  searchProducts,
  addSearchHistory,
});

export default enhancer(Search);
