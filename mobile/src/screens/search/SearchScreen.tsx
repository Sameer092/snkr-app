import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  FlatList, ScrollView, Keyboard,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useDebouncedCallback } from 'use-debounce';
import { Ionicons } from '@expo/vector-icons';

import { useSearchProductsQuery, useGetProductsQuery } from '../../redux/api/apiSlice';
import { useAppDispatch, useAppSelector } from '../../redux/store';
import { addSearchHistory, clearSearchHistory } from '../../redux/slices/uiSlice';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/loaders/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES, BRANDS, CATEGORIES, SORT_OPTIONS } from '../../constants';

const TRENDING_SEARCHES = ['Air Max', 'Jordan 1', 'Yeezy 350', 'New Balance 990', 'Nike Dunk'];

export default function SearchScreen({ navigation, route }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const searchHistory = useAppSelector((s) => s.ui.searchHistory);

  const [query, setQuery] = useState(route?.params?.initialQuery ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [selectedSort, setSelectedSort] = useState('newest');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const debounce = useDebouncedCallback((value: string) => {
    setDebouncedQuery(value);
    if (value.trim()) dispatch(addSearchHistory(value.trim()));
  }, 400);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    debounce(text);
  };

  const handleSuggestionPress = (suggestion: string) => {
    setQuery(suggestion);
    setDebouncedQuery(suggestion);
    dispatch(addSearchHistory(suggestion));
    Keyboard.dismiss();
  };

  const { data: searchData, isLoading: searchLoading } = useSearchProductsQuery(
    { q: debouncedQuery, limit: 30 },
    { skip: !debouncedQuery.trim() },
  );

  const { data: browseData, isLoading: browseLoading } = useGetProductsQuery(
    { sortBy: selectedSort, brand: selectedBrand, category: selectedCategory, limit: 30 },
    { skip: !!debouncedQuery.trim() },
  );

  const products = debouncedQuery.trim()
    ? searchData?.data ?? []
    : browseData?.data ?? [];
  const isLoading = debouncedQuery.trim() ? searchLoading : browseLoading;

  const showSuggestions = !debouncedQuery.trim() && !products.length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar style="light" />

      {/* Search bar */}
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Ionicons name="search" size={18} color={theme.colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: theme.colors.text }]}
            placeholder="Search sneakers, brands..."
            placeholderTextColor={theme.colors.placeholder}
            value={query}
            onChangeText={handleQueryChange}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setDebouncedQuery(''); }}>
              <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={() => setShowFilters(!showFilters)}
          style={[styles.filterBtn, { backgroundColor: showFilters ? theme.colors.text : theme.colors.surface }]}
        >
          <Ionicons name="options-outline" size={20} color={showFilters ? theme.colors.background : theme.colors.text} />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      {showFilters && (
        <Animated.View entering={FadeIn} style={[styles.filters, { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setSelectedSort(opt.id)}
                style={[styles.filterChip, { backgroundColor: selectedSort === opt.id ? theme.colors.text : theme.colors.surface }]}
              >
                <Text style={{ color: selectedSort === opt.id ? theme.colors.background : theme.colors.text, fontSize: 12, fontWeight: '600' }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)}
                style={[styles.filterChip, { backgroundColor: selectedCategory === cat.id ? theme.colors.text : theme.colors.surface }]}
              >
                <Text style={{ color: selectedCategory === cat.id ? theme.colors.background : theme.colors.text, fontSize: 12, fontWeight: '600' }}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>
      )}

      {showSuggestions ? (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {/* Search history */}
          {searchHistory.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Recent</Text>
                <TouchableOpacity onPress={() => dispatch(clearSearchHistory())}>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Clear</Text>
                </TouchableOpacity>
              </View>
              {searchHistory.map((q) => (
                <TouchableOpacity key={q} onPress={() => handleSuggestionPress(q)} style={styles.historyItem}>
                  <Text style={{ color: theme.colors.textTertiary, fontSize: 14, marginRight: 8 }}>🕐</Text>
                  <Text style={[styles.historyText, { color: theme.colors.textSecondary }]}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Trending */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text, marginBottom: 12 }]}>Trending</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TRENDING_SEARCHES.map((search) => (
                <TouchableOpacity
                  key={search}
                  onPress={() => handleSuggestionPress(search)}
                  style={[styles.trendingChip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="flame" size={14} color="#F97316" />
                    <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '600' }}>{search}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Brands */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text, marginBottom: 12 }]}>Brands</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {BRANDS.slice(0, 8).map((brand) => (
                <TouchableOpacity
                  key={brand}
                  onPress={() => handleSuggestionPress(brand)}
                  style={[styles.trendingChip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '600' }}>{brand}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={isLoading ? Array(6).fill(null) : products}
          keyExtractor={(item, i) => item?._id ?? `sk-${i}`}
          renderItem={({ item, index }) =>
            isLoading ? (
              <ProductCardSkeleton />
            ) : (
              <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
                <ProductCard
                  product={item}
                  onPress={() => navigation.navigate(SCREEN_NAMES.PRODUCT_DETAIL, { productId: item._id })}
                  style={{ marginRight: 12 }}
                />
              </Animated.View>
            )
          }
          numColumns={2}
          contentContainerStyle={{ padding: 12, gap: 12 }}
          columnWrapperStyle={{ gap: 12, justifyContent: 'space-between' }}
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.noResults}>
                <Ionicons name="search" size={64} color={theme.colors.textSecondary} />
                <Text style={[styles.noResultsTitle, { color: theme.colors.text }]}>No results found</Text>
                <Text style={{ color: theme.colors.textSecondary, textAlign: 'center' }}>
                  Try a different search term or browse categories.
                </Text>
              </View>
            ) : null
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
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15 },
  filterBtn: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  filters: { padding: 12, borderBottomWidth: 0.5 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginRight: 8 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  historyItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  historyText: { fontSize: 15 },
  trendingChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  noResults: { alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  noResultsTitle: { fontSize: 22, fontWeight: '800' },
});
