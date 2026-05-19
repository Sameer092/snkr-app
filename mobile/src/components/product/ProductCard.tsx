import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions, ImageBackground,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAppSelector } from '../../redux/store';
import { useToggleWishlistMutation } from '../../redux/api/apiSlice';
import { useTheme } from '../../context/ThemeContext';

const { width: SCREEN_W } = Dimensions.get('window');

interface Product {
  _id: string;
  title: string;
  brand: string;
  price: number;
  salePrice?: number;
  images: { url: string }[];
  ratingsAverage?: number;
  totalStock: number;
  isLimitedEdition?: boolean;
  discountPercent?: number;
}

interface Props {
  product: Product;
  onPress: () => void;
  size?: 'sm' | 'md' | 'lg';
  style?: any;
}

export const ProductCard: React.FC<Props> = ({ product, onPress, size = 'md', style }) => {
  const { theme } = useTheme();
  const wishlist = useAppSelector((s) => s.auth.user?.wishlist ?? []);
  const [toggleWishlist] = useToggleWishlistMutation();
  const isWishlisted = wishlist.includes(product._id);

  const scale = useSharedValue(1);
  const heartScale = useSharedValue(1);

  const cardWidth = size === 'sm' ? 150 : size === 'lg' ? SCREEN_W - 48 : 190;
  const cardHeight = size === 'lg' ? 280 : 240;

  const handlePress = useCallback(() => {
    scale.value = withTiming(0.97, { duration: 80 }, () => {
      scale.value = withTiming(1, { duration: 120 });
    });
    onPress();
  }, [onPress]);

  const handleWishlist = useCallback(async () => {
    heartScale.value = withTiming(1.4, { duration: 100 }, () => {
      heartScale.value = withTiming(1, { duration: 200 });
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleWishlist(product._id);
  }, [product._id]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const price = product.salePrice ?? product.price;
  const isOnSale = product.salePrice && product.salePrice < product.price;

  return (
    <Animated.View style={[{ width: cardWidth }, cardStyle, style]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.95}
        style={[styles.card, { backgroundColor: theme.colors.card, width: cardWidth }]}
      >
        <View style={[styles.imageContainer, { height: cardHeight }]}>
          <ImageBackground
            source={{ uri: product.images[0]?.url || 'https://via.placeholder.com/300' }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          >
            <LinearGradient
              colors={['transparent', 'transparent', 'rgba(0,0,0,0.6)']}
              style={StyleSheet.absoluteFill}
            />
          </ImageBackground>

          {/* Badges */}
          <View style={styles.badges}>
            {product.isLimitedEdition && (
              <View style={[styles.badge, { backgroundColor: '#C9A84C' }]}>
                <Text style={styles.badgeText}>LIMITED</Text>
              </View>
            )}
            {isOnSale && product.discountPercent && (
              <View style={[styles.badge, { backgroundColor: theme.colors.error }]}>
                <Text style={styles.badgeText}>-{product.discountPercent}%</Text>
              </View>
            )}
          </View>

          {/* Wishlist button */}
          <Animated.View style={[styles.wishlistBtn, heartStyle]}>
            <TouchableOpacity
              onPress={handleWishlist}
              style={[styles.wishlistTouch, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={{ fontSize: 16 }}>{isWishlisted ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          </Animated.View>

          {product.totalStock === 0 && (
            <View style={styles.soldOut}>
              <Text style={styles.soldOutText}>SOLD OUT</Text>
            </View>
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.brand, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {product.brand}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
            {product.title}
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: isOnSale ? theme.colors.error : theme.colors.text }]}>
              ${price.toFixed(0)}
            </Text>
            {isOnSale && (
              <Text style={[styles.originalPrice, { color: theme.colors.textTertiary }]}>
                ${product.price.toFixed(0)}
              </Text>
            )}
            {(product.ratingsAverage ?? 0) > 0 && (
              <View style={styles.rating}>
                <Text style={styles.ratingStar}>★</Text>
                <Text style={[styles.ratingValue, { color: theme.colors.textSecondary }]}>
                  {product.ratingsAverage?.toFixed(1)}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
  },
  imageContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  badges: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  wishlistBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  wishlistTouch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOut: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOutText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  info: {
    padding: 12,
  },
  brand: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
  },
  originalPrice: {
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
  },
  ratingStar: { color: '#F59E0B', fontSize: 12 },
  ratingValue: { fontSize: 11, fontWeight: '600', marginLeft: 2 },
});
