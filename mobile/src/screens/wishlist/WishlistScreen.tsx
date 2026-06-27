import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useGetWishlistQuery } from '../../redux/api/apiSlice';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/loaders/SkeletonLoader';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

export default function WishlistScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useGetWishlistQuery();

  const wishlist = data?.data?.wishlist ?? [];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Wishlist</Text>
        <Text style={[styles.count, { color: theme.colors.textSecondary }]}>
          {wishlist.length} item{wishlist.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {wishlist.length === 0 && !isLoading ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={80} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>Nothing saved yet</Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
            Tap the heart on any product to save it here.
          </Text>
          <View style={{ marginTop: 24, width: '70%' }}>
            <PrimaryButton title="Discover Products" onPress={() => navigation.navigate(SCREEN_NAMES.HOME)} size="lg" />
          </View>
        </View>
      ) : (
        <FlatList
          data={isLoading ? Array(4).fill(null) : wishlist}
          keyExtractor={(item, i) => item?._id ?? `sk-${i}`}
          renderItem={({ item, index }) =>
            isLoading ? (
              <ProductCardSkeleton />
            ) : (
              <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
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
          columnWrapperStyle={{ gap: 12 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
  },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  count: { fontSize: 14, paddingBottom: 4 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 24, fontWeight: '800', marginTop: 20 },
  emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginTop: 8 },
});
