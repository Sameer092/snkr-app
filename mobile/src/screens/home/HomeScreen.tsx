import React, { useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity,
  FlatList, RefreshControl, ImageBackground, Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  withTiming,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import {
  useGetFeaturedProductsQuery,
  useGetTrendingProductsQuery,
  useGetNewArrivalsQuery,
} from '../../redux/api/apiSlice';
import { useAppSelector } from '../../redux/store';
import { ProductCard } from '../../components/product/ProductCard';
import { ProductCardSkeleton } from '../../components/loaders/SkeletonLoader';
import { SkeletonLoader } from '../../components/loaders/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES, CATEGORIES, BRANDS } from '../../constants';

const { width: W, height: H } = Dimensions.get('window');
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

const HERO_BANNERS = [
  {
    id: '1',
    title: 'AIR MAX DAY',
    subtitle: '2024 COLLECTION',
    cta: 'Shop Now',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',
    gradient: ['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.8)'],
  },
  {
    id: '2',
    title: 'YEEZY DROP',
    subtitle: 'LIMITED EDITION',
    cta: 'Get Yours',
    image: 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=900',
    gradient: ['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.8)'],
  },
  {
    id: '3',
    title: 'JORDAN LEGACY',
    subtitle: 'ICONIC SILHOUETTES',
    cta: 'Explore',
    image: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900',
    gradient: ['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.8)'],
  },
];

const HeroBanner = ({ banner, onPress }: { banner: typeof HERO_BANNERS[0]; onPress: () => void }) => {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      onPressIn={() => { scale.value = withTiming(0.98, { duration: 100 }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: 200 }); }}
      onPress={onPress}
    >
      <Animated.View style={[{ width: W - 32, height: 420, borderRadius: 24, overflow: 'hidden', marginRight: 12 }, style]}>
        <ImageBackground source={{ uri: banner.image }} style={StyleSheet.absoluteFill} resizeMode="cover">
          <LinearGradient colors={banner.gradient as any} style={StyleSheet.absoluteFill} />
        </ImageBackground>
        <View style={styles.heroBannerContent}>
          <Text style={styles.heroBannerSub}>{banner.subtitle}</Text>
          <Text style={styles.heroBannerTitle}>{banner.title}</Text>
          <View style={styles.heroCtaBtn}>
            <Text style={styles.heroCtaText}>{banner.cta}</Text>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

const BrandChip = ({ name, onPress }: { name: string; onPress: () => void }) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.brandChip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Text style={[styles.brandChipText, { color: theme.colors.text }]}>{name}</Text>
    </TouchableOpacity>
  );
};

const CategoryPill = ({ category, selected, onPress }: any) => {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.categoryPill,
        selected
          ? { backgroundColor: theme.colors.text }
          : { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
      ]}
    >
      <Text style={[
        styles.categoryPillText,
        { color: selected ? theme.colors.background : theme.colors.text },
      ]}>
        {category.label}
      </Text>
    </TouchableOpacity>
  );
};

const SectionHeader = ({ title, onSeeAll }: { title: string; onSeeAll: () => void }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{title}</Text>
      <TouchableOpacity onPress={onSeeAll} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={[styles.seeAll, { color: theme.colors.textSecondary }]}>See all</Text>
        <Ionicons name="chevron-forward" size={14} color={theme.colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
};

const FlashSaleBanner = ({ onPress }: any) => {
  const { theme } = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.flashSale}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.flashSaleInner, { borderColor: 'rgba(255,255,255,0.1)' }]}
      >
        <View>
          <Text style={styles.flashSaleLabel}>⚡ FLASH SALE</Text>
          <Text style={styles.flashSaleTitle}>Up to 40% OFF</Text>
          <Text style={styles.flashSaleSubtitle}>Limited time · Ends tonight</Text>
        </View>
        <TouchableOpacity onPress={onPress} style={[styles.flashSaleBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
          <Text style={styles.flashSaleBtnText}>Shop</Text>
          <Ionicons name="chevron-forward" size={14} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  );
};

export default function HomeScreen({ navigation }: any) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppSelector((s) => s.auth.user);
  const scrollY = useSharedValue(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const bannerRef = useRef<FlatList>(null);
  const [currentBanner, setCurrentBanner] = useState(0);

  const { data: featuredData, isLoading: featuredLoading, refetch: refetchFeatured } = useGetFeaturedProductsQuery();
  const { data: trendingData, isLoading: trendingLoading, refetch: refetchTrending } = useGetTrendingProductsQuery();
  const { data: newArrivalsData, isLoading: newArrivalsLoading } = useGetNewArrivalsQuery();

  const featured = featuredData?.data?.products ?? [];
  const trending = trendingData?.data?.products ?? [];
  const newArrivals = newArrivalsData?.data?.products ?? [];

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  const headerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolate(scrollY.value, [0, 100], [0, 1], Extrapolate.CLAMP) > 0.5
      ? theme.colors.background
      : 'transparent',
    borderBottomWidth: interpolate(scrollY.value, [80, 100], [0, 0.5], Extrapolate.CLAMP),
    borderBottomColor: theme.colors.border,
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchFeatured(), refetchTrending()]);
    setRefreshing(false);
  }, []);

  const navigateToProduct = (productId: string) => {
    navigation.navigate(SCREEN_NAMES.PRODUCT_DETAIL, { productId });
  };

  const navigateToSearch = (query?: string) => {
    navigation.navigate(SCREEN_NAMES.SEARCH, query ? { initialQuery: query } : undefined);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar style="light" />

      {/* Floating header */}
      <Animated.View style={[styles.header, { paddingTop: insets.top + 8 }, headerStyle]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerLogo}>SNKR</Text>
          {user && <Text style={[styles.greeting, { color: theme.colors.textSecondary }]}>Hey, {user.name.split(' ')[0]} 👋</Text>}
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => navigation.navigate(SCREEN_NAMES.NOTIFICATIONS)}
            style={[styles.headerBtn, { backgroundColor: theme.colors.surface }]}
          >
            <Text style={{ fontSize: 16 }}>🔔</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <AnimatedScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.text} />
        }
      >
        {/* Hero banners */}
        <View style={{ marginTop: insets.top + 70, paddingLeft: 16, marginBottom: 24 }}>
          <FlatList
            ref={bannerRef}
            data={HERO_BANNERS}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <HeroBanner banner={item} onPress={() => navigateToSearch(item.title)} />
            )}
            horizontal
            showsHorizontalScrollIndicator={false}
            pagingEnabled
            snapToInterval={W - 20}
            decelerationRate="fast"
            onMomentumScrollEnd={(e) => {
              setCurrentBanner(Math.round(e.nativeEvent.contentOffset.x / (W - 20)));
            }}
          />
          {/* Dots */}
          <View style={styles.dots}>
            {HERO_BANNERS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === currentBanner ? '#fff' : 'rgba(255,255,255,0.3)', width: i === currentBanner ? 20 : 6 },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Categories */}
        <View style={styles.categories}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {CATEGORIES.map((cat) => (
              <CategoryPill
                key={cat.id}
                category={cat}
                selected={selectedCategory === cat.id}
                onPress={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Flash sale */}
        <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
          <FlashSaleBanner onPress={() => navigateToSearch('sale')} />
        </View>

        {/* Trending */}
        <View style={{ marginBottom: 28 }}>
          <SectionHeader title="Trending Now" onSeeAll={() => navigateToSearch('trending')} />
          <FlatList
            data={trendingLoading ? Array(5).fill(null) : trending}
            keyExtractor={(item, i) => item?._id ?? `sk-${i}`}
            renderItem={({ item, index }) =>
              trendingLoading ? (
                <ProductCardSkeleton />
              ) : (
                <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
                  <ProductCard
                    product={item}
                    onPress={() => navigateToProduct(item._id)}
                    style={{ marginRight: 12 }}
                  />
                </Animated.View>
              )
            }
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          />
        </View>

        {/* Featured */}
        <View style={{ marginBottom: 28 }}>
          <SectionHeader title="Featured" onSeeAll={() => navigateToSearch('featured')} />
          <FlatList
            data={featuredLoading ? Array(4).fill(null) : featured}
            keyExtractor={(item, i) => item?._id ?? `sk-${i}`}
            renderItem={({ item, index }) =>
              featuredLoading ? (
                <ProductCardSkeleton />
              ) : (
                <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
                  <ProductCard
                    product={item}
                    onPress={() => navigateToProduct(item._id)}
                    size="lg"
                    style={{ marginRight: 12 }}
                  />
                </Animated.View>
              )
            }
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          />
        </View>

        {/* Brands */}
        <View style={styles.brandsSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Shop by Brand</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {BRANDS.slice(0, 10).map((brand) => (
              <BrandChip key={brand} name={brand} onPress={() => navigateToSearch(brand)} />
            ))}
          </ScrollView>
        </View>

        {/* New Arrivals */}
        <View style={{ marginBottom: 28 }}>
          <SectionHeader title="New Arrivals" onSeeAll={() => navigateToSearch('new')} />
          <FlatList
            data={newArrivalsLoading ? Array(4).fill(null) : newArrivals}
            keyExtractor={(item, i) => item?._id ?? `sk-${i}`}
            renderItem={({ item, index }) =>
              newArrivalsLoading ? (
                <ProductCardSkeleton />
              ) : (
                <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
                  <ProductCard
                    product={item}
                    onPress={() => navigateToProduct(item._id)}
                    style={{ marginRight: 12 }}
                  />
                </Animated.View>
              )
            }
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          />
        </View>
      </AnimatedScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerLeft: {},
  headerLogo: { fontSize: 22, fontWeight: '900', color: '#fff', letterSpacing: 4 },
  greeting: { fontSize: 12, marginTop: 2 },
  headerRight: { flexDirection: 'row', gap: 8 },
  headerBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  heroBannerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 24,
    paddingBottom: 28,
  },
  heroBannerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 3,
    marginBottom: 6,
  },
  heroBannerTitle: {
    fontSize: 38,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1.5,
    marginBottom: 16,
  },
  heroCtaBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  heroCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
    letterSpacing: 0.5,
  },
  dots: { flexDirection: 'row', marginTop: 12, paddingLeft: 4, gap: 4, alignItems: 'center' },
  dot: { height: 4, borderRadius: 2, backgroundColor: '#fff' },
  categories: { marginBottom: 20 },
  flashSale: { borderRadius: 20, overflow: 'hidden' },
  flashSaleInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderWidth: 1,
    borderRadius: 20,
  },
  flashSaleLabel: { color: '#FFD700', fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 4 },
  flashSaleTitle: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  flashSaleSubtitle: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 },
  flashSaleBtn: { backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  flashSaleBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  seeAll: { fontSize: 13, fontWeight: '600' },
  brandsSection: { marginBottom: 24 },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryPillText: { fontSize: 13, fontWeight: '600' },
  brandChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  brandChipText: { fontSize: 13, fontWeight: '600' },
});
