import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions,
  FlatList, ImageBackground,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  FadeInDown,
  withSpring,
  withTiming,
  useAnimatedStyle as useAS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

import { useGetProductQuery, useAddToCartMutation, useToggleWishlistMutation } from '../../redux/api/apiSlice';
import { useAppSelector, useAppDispatch } from '../../redux/store';
import { toggleWishlistItem } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SkeletonLoader } from '../../components/loaders/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';

const { width: W, height: H } = Dimensions.get('window');
const IMAGE_HEIGHT = H * 0.55;

const StarRating = ({ rating }: { rating: number }) => (
  <View style={{ flexDirection: 'row', gap: 2 }}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Text key={star} style={{ color: star <= Math.round(rating) ? '#F59E0B' : '#333', fontSize: 14 }}>★</Text>
    ))}
  </View>
);

export default function ProductDetailScreen({ navigation, route }: any) {
  const { productId } = route.params;
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const { data, isLoading } = useGetProductQuery(productId);
  const [addToCart, { isLoading: addingToCart }] = useAddToCartMutation();
  const [toggleWishlist] = useToggleWishlistMutation();
  const wishlist = useAppSelector((s) => s.auth.user?.wishlist ?? []);

  const product = data?.data?.product;
  const isWishlisted = wishlist.includes(productId);

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'reviews'>('details');

  const scrollY = useSharedValue(0);
  const addBtnScale = useSharedValue(1);
  const heartScale = useSharedValue(1);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{
      scale: interpolate(scrollY.value, [-100, 0], [1.2, 1], Extrapolate.CLAMP),
    }],
  }));

  const headerOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [IMAGE_HEIGHT - 120, IMAGE_HEIGHT - 80], [0, 1], Extrapolate.CLAMP),
  }));

  const handleAddToCart = async () => {
    if (!selectedSize) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      dispatch(showToast({ message: 'Please select a size', type: 'info' }));
      return;
    }
    addBtnScale.value = withSpring(0.95, { damping: 8 }, () => {
      addBtnScale.value = withSpring(1);
    });
    try {
      await addToCart({ productId: product._id, size: selectedSize, quantity }).unwrap();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      dispatch(showToast({ message: 'Added to cart! 🛍️', type: 'success' }));
    } catch {
      dispatch(showToast({ message: 'Failed to add to cart', type: 'error' }));
    }
  };

  const handleWishlist = useCallback(async () => {
    heartScale.value = withTiming(1.4, { duration: 100 }, () => {
      heartScale.value = withTiming(1, { duration: 200 });
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dispatch(toggleWishlistItem(productId));
    await toggleWishlist(productId);
  }, [productId]);

  const addBtnStyle = useAnimatedStyle(() => ({ transform: [{ scale: addBtnScale.value }] }));
  const heartBtnStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  if (isLoading || !product) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <SkeletonLoader height={IMAGE_HEIGHT} borderRadius={0} />
        <View style={{ padding: 20, gap: 12 }}>
          <SkeletonLoader height={14} width="40%" />
          <SkeletonLoader height={28} />
          <SkeletonLoader height={24} width="30%" />
          <SkeletonLoader height={16} />
          <SkeletonLoader height={16} width="80%" />
        </View>
      </View>
    );
  }

  const activeVariants = product.variants ?? [];
  const inStock = activeVariants.find((v: any) => v.size === selectedSize)?.stock ?? 0;
  const effectivePrice = product.salePrice ?? product.price;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar style="light" />

      {/* Sticky header */}
      <Animated.View style={[styles.stickyHeader, { paddingTop: insets.top }, headerOpacity, { backgroundColor: theme.colors.background, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.stickyTitle, { color: theme.colors.text }]} numberOfLines={1}>
          {product.title}
        </Text>
        <Animated.View style={heartBtnStyle}>
          <TouchableOpacity onPress={handleWishlist}>
            <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={22} color={isWishlisted ? '#EF4444' : theme.colors.text} />
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Images */}
        <View style={{ height: IMAGE_HEIGHT, overflow: 'hidden' }}>
          <Animated.View style={[{ height: IMAGE_HEIGHT }, imageStyle]}>
            <FlatList
              data={product.images}
              keyExtractor={(_: any, i: number) => `img-${i}`}
              renderItem={({ item }: any) => (
                <ImageBackground
                  source={{ uri: item.url }}
                  style={{ width: W, height: IMAGE_HEIGHT }}
                  resizeMode="cover"
                >
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.3)']}
                    style={StyleSheet.absoluteFill}
                  />
                </ImageBackground>
              )}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setCurrentImageIndex(Math.round(e.nativeEvent.contentOffset.x / W))}
            />
          </Animated.View>

          {/* Back and wishlist overlaid on image */}
          <View style={[styles.imageOverlay, { paddingTop: insets.top + 8 }]}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={[styles.overlayBtn, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
            >
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </TouchableOpacity>
            <Animated.View style={heartBtnStyle}>
              <TouchableOpacity
                onPress={handleWishlist}
                style={[styles.overlayBtn, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
              >
                <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={20} color={isWishlisted ? '#EF4444' : '#fff'} />
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Image dots */}
          {product.images.length > 1 && (
            <View style={styles.imageDots}>
              {product.images.map((_: any, i: number) => (
                <View
                  key={i}
                  style={[
                    styles.imageDot,
                    { backgroundColor: i === currentImageIndex ? '#fff' : 'rgba(255,255,255,0.4)', width: i === currentImageIndex ? 20 : 6 },
                  ]}
                />
              ))}
            </View>
          )}

          {/* Badges */}
          <View style={styles.imageBadges}>
            {product.isLimitedEdition && (
              <View style={[styles.badge, { backgroundColor: '#C9A84C' }]}>
                <Text style={styles.badgeText}>LIMITED</Text>
              </View>
            )}
            {product.isOnSale && (
              <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
                <Text style={styles.badgeText}>SALE</Text>
              </View>
            )}
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Brand + title */}
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <Text style={[styles.brand, { color: theme.colors.textSecondary }]}>{product.brand}</Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>{product.title}</Text>
          </Animated.View>

          {/* Price + rating */}
          <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.priceRow}>
            <View>
              <Text style={[styles.price, { color: product.isOnSale ? theme.colors.error : theme.colors.text }]}>
                ${effectivePrice.toFixed(0)}
              </Text>
              {product.isOnSale && (
                <Text style={[styles.originalPrice, { color: theme.colors.textTertiary }]}>
                  Was ${product.price.toFixed(0)}
                </Text>
              )}
            </View>
            {product.ratingsCount > 0 && (
              <View style={styles.ratingContainer}>
                <StarRating rating={product.ratingsAverage} />
                <Text style={[styles.ratingText, { color: theme.colors.textSecondary }]}>
                  {product.ratingsAverage.toFixed(1)} ({product.ratingsCount})
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Size selector */}
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <View style={styles.sizesHeader}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Select Size</Text>
              {selectedSize && (
                <Text style={[styles.selectedSizeLabel, { color: theme.colors.textSecondary }]}>
                  US {selectedSize} — {inStock > 0 ? `${Math.min(inStock, 10)} left` : 'Out of stock'}
                </Text>
              )}
            </View>
            <View style={styles.sizes}>
              {activeVariants.map((variant: any) => {
                const isSelected = selectedSize === variant.size;
                const isOutOfStock = variant.stock === 0;
                return (
                  <TouchableOpacity
                    key={variant.size}
                    onPress={() => !isOutOfStock && setSelectedSize(variant.size)}
                    disabled={isOutOfStock}
                    style={[
                      styles.sizeBtn,
                      {
                        backgroundColor: isSelected ? theme.colors.text : theme.colors.surface,
                        borderColor: isSelected ? theme.colors.text : theme.colors.border,
                        opacity: isOutOfStock ? 0.35 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.sizeBtnText, { color: isSelected ? theme.colors.background : theme.colors.text }]}>
                      {variant.size}
                    </Text>
                    {isOutOfStock && (
                      <View style={[StyleSheet.absoluteFill, styles.strikethrough]} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>

          {/* Quantity */}
          <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.quantityRow}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Quantity</Text>
            <View style={[styles.quantityControls, { backgroundColor: theme.colors.surface }]}>
              <TouchableOpacity
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
                style={styles.quantityBtn}
              >
                <Text style={[styles.quantityBtnText, { color: theme.colors.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.quantityValue, { color: theme.colors.text }]}>{quantity}</Text>
              <TouchableOpacity
                onPress={() => setQuantity(Math.min(10, quantity + 1))}
                style={styles.quantityBtn}
              >
                <Text style={[styles.quantityBtnText, { color: theme.colors.text }]}>+</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Tabs */}
          <View style={[styles.tabs, { borderBottomColor: theme.colors.border }]}>
            {(['details', 'reviews'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tab, activeTab === tab && { borderBottomWidth: 2, borderBottomColor: theme.colors.text }]}
              >
                <Text style={[styles.tabText, { color: activeTab === tab ? theme.colors.text : theme.colors.textSecondary }]}>
                  {tab === 'details' ? 'Details' : `Reviews (${product.ratingsCount})`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'details' ? (
            <Animated.View entering={FadeInDown.springify()}>
              <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
                {product.description}
              </Text>
              {product.styleCode && (
                <View style={[styles.specRow, { borderBottomColor: theme.colors.border }]}>
                  <Text style={[styles.specLabel, { color: theme.colors.textSecondary }]}>Style Code</Text>
                  <Text style={[styles.specValue, { color: theme.colors.text }]}>{product.styleCode}</Text>
                </View>
              )}
              <View style={[styles.specRow, { borderBottomColor: theme.colors.border }]}>
                <Text style={[styles.specLabel, { color: theme.colors.textSecondary }]}>Gender</Text>
                <Text style={[styles.specValue, { color: theme.colors.text }]}>{product.gender}</Text>
              </View>
              <View style={[styles.specRow, { borderBottomColor: theme.colors.border }]}>
                <Text style={[styles.specLabel, { color: theme.colors.textSecondary }]}>Category</Text>
                <Text style={[styles.specValue, { color: theme.colors.text }]}>{product.category}</Text>
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown.springify()}>
              {product.reviews?.length === 0 ? (
                <Text style={[styles.noReviews, { color: theme.colors.textSecondary }]}>No reviews yet.</Text>
              ) : (
                product.reviews?.slice(0, 5).map((review: any) => (
                  <View key={review._id} style={[styles.reviewCard, { backgroundColor: theme.colors.surface }]}>
                    <View style={styles.reviewHeader}>
                      <Text style={[styles.reviewerName, { color: theme.colors.text }]}>
                        {review.user?.name ?? 'Verified Buyer'}
                      </Text>
                      <StarRating rating={review.rating} />
                    </View>
                    <Text style={[styles.reviewText, { color: theme.colors.textSecondary }]}>{review.comment}</Text>
                  </View>
                ))
              )}
            </Animated.View>
          )}
        </View>
      </Animated.ScrollView>

      {/* Bottom CTA */}
      <Animated.View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, backgroundColor: theme.colors.background, borderTopColor: theme.colors.border }]}>
        <Animated.View style={[{ flex: 1 }, addBtnStyle]}>
          <PrimaryButton
            title={`Add to Cart · $${(effectivePrice * quantity).toFixed(0)}`}
            onPress={handleAddToCart}
            loading={addingToCart}
            disabled={product.totalStock === 0}
            size="lg"
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
  },
  backBtn: { padding: 8 },
  stickyTitle: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'center', marginHorizontal: 12 },
  imageOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  overlayBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageDots: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    alignItems: 'center',
  },
  imageDot: { height: 4, borderRadius: 2 },
  imageBadges: { position: 'absolute', bottom: 36, left: 20, flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  content: { padding: 20 },
  brand: { fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '900', letterSpacing: -1, lineHeight: 32, marginBottom: 16 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  price: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  originalPrice: { fontSize: 14, textDecorationLine: 'line-through', marginTop: 2 },
  ratingContainer: { alignItems: 'flex-end' },
  ratingText: { fontSize: 12, marginTop: 4 },
  sizesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  selectedSizeLabel: { fontSize: 12 },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  sizeBtn: {
    width: 60,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  sizeBtnText: { fontSize: 13, fontWeight: '700' },
  strikethrough: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.3)',
    transform: [{ rotate: '-20deg' }],
    top: '50%',
  },
  quantityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  quantityControls: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, overflow: 'hidden' },
  quantityBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  quantityBtnText: { fontSize: 20, fontWeight: '300' },
  quantityValue: { width: 44, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, marginBottom: 20 },
  tab: { paddingBottom: 12, marginRight: 24 },
  tabText: { fontSize: 14, fontWeight: '700' },
  description: { fontSize: 15, lineHeight: 24, marginBottom: 20 },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 0.5 },
  specLabel: { fontSize: 13 },
  specValue: { fontSize: 13, fontWeight: '600' },
  noReviews: { fontSize: 14, textAlign: 'center', marginTop: 20 },
  reviewCard: { padding: 16, borderRadius: 12, marginBottom: 12 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  reviewerName: { fontSize: 14, fontWeight: '700' },
  reviewText: { fontSize: 14, lineHeight: 20 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 0.5,
  },
});
