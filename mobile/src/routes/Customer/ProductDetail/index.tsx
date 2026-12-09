import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Medium, Regular, SemiBold } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { fetchProduct } from '@store/Products/actions';
import { addItem } from '@store/Cart/actions';
import { toggleWishlist } from '@store/Wishlist/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { Button, Skeleton, EmptyState } from '@components/common';
import { isOnSale, effectivePrice } from '@utils/pricing';
import { errorMessage } from '@library/api';

const { width: W } = Dimensions.get('window');

function ProductDetail({ navigation, route, user, fetchProduct, addItem, toggleWishlist, showHUD, hideHUD, showToast }) {
  const insets = useSafeAreaInsets();
  const productId = route.params?.productId;
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageIdx, setImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);

  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetchProduct(productId);
      setProduct(res?.product ?? res?.data?.product ?? res);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, [productId]);

  useEffect(() => { load(); }, [load]);

  const isInWishlist = user?.wishlist?.includes?.(productId);

  const onAddToCart = async () => {
    if (!selectedSize) {
      showToast({ message: 'Select a size first', type: 'warning' });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    showHUD();
    try {
      await addItem({ productId, size: selectedSize, quantity: 1 });
      showToast({ message: 'Added to cart', type: 'success' });
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    }
    hideHUD();
  };

  const onWishlist = async () => {
    Haptics.selectionAsync();
    try { await toggleWishlist(productId); } catch (e) { showToast({ message: errorMessage(e), type: 'error' }); }
  };

  // Before this, a failed request left the skeleton on screen for ever.
  if (failed || (!loading && !product)) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center' }]}>
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load this product"
          description="It may have been removed, or the connection failed."
          actionLabel="Retry"
          onAction={load}
        />
        <Button label="Go back" variant="ghost" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  if (loading || !product) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Skeleton width="100%" height={W} />
        <View style={{ padding: wp(5), gap: wp(2) }}>
          <Skeleton width="40%" height={wp(4)} />
          <Skeleton width="80%" height={wp(6)} />
          <Skeleton width="30%" height={wp(5)} />
        </View>
      </View>
    );
  }

  const images = product.images ?? [];
  const sizes = product.availableSizes ?? [];
  const onSale = isOnSale(product);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: wp(30) }} showsVerticalScrollIndicator={false}>
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setImageIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
          >
            {images.map((img, i) => (
              <Image key={i} source={{ uri: img.url }} style={styles.image} resizeMode="cover" />
            ))}
          </ScrollView>

          <View style={[styles.topActions, { top: insets.top + wp(2) }]}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.white} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onWishlist} style={styles.iconBtn}>
              <Ionicons name={isInWishlist ? 'heart' : 'heart-outline'} size={22} color={isInWishlist ? colors.error : colors.white} />
            </TouchableOpacity>
          </View>

          {images.length > 1 ? (
            <View style={styles.dots}>
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === imageIdx && styles.dotActive]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text style={styles.brand}>{product.brand}</Text>
          <Text style={styles.title}>{product.title}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{currency(effectivePrice(product))}</Text>
            {onSale ? <Text style={styles.priceOld}>{currency(product.price)}</Text> : null}
          </View>
          <Text style={styles.section}>Description</Text>
          <Text style={styles.desc}>{product.description}</Text>

          <Text style={styles.section}>Select Size (US)</Text>
          <View style={styles.sizes}>
            {sizes.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSelectedSize(s)}
                style={[styles.sizeBtn, selectedSize === s && styles.sizeBtnActive]}
              >
                <Text style={[styles.sizeText, selectedSize === s && { color: colors.background }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + wp(3) }]}>
        <Button label="Add to Cart" onPress={onAddToCart} size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  image: {
    width: W,
    height: W,
    backgroundColor: colors.surface,
  },
  topActions: {
    position: 'absolute',
    left: wp(4),
    right: wp(4),
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    bottom: wp(4),
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: wp(1.5),
  },
  dot: {
    width: wp(1.5),
    height: wp(1.5),
    borderRadius: wp(1),
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: colors.white,
    width: wp(5),
  },
  body: {
    padding: wp(5),
  },
  brand: {
    color: colors.textSecondary,
    fontSize: wp(3),
    fontWeight: Bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: wp(6),
    fontWeight: Black,
    marginTop: wp(1),
    letterSpacing: -0.5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: wp(3),
    marginTop: wp(3),
  },
  price: {
    color: colors.text,
    fontSize: wp(7),
    fontWeight: Black,
  },
  priceOld: {
    color: colors.textTertiary,
    fontSize: wp(4),
    fontWeight: Medium,
    textDecorationLine: 'line-through',
  },
  section: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Black,
    marginTop: wp(6),
    marginBottom: wp(3),
  },
  desc: {
    color: colors.textSecondary,
    fontSize: wp(3.6),
    fontWeight: Regular,
    lineHeight: wp(5.5),
  },
  sizes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2.5),
  },
  sizeBtn: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(2.5),
    borderRadius: wp(2.5),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  sizeBtnActive: {
    backgroundColor: colors.text,
    borderColor: colors.text,
  },
  sizeText: {
    color: colors.text,
    fontWeight: SemiBold,
    fontSize: wp(3.5),
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: wp(4),
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, {
  fetchProduct,
  addItem,
  toggleWishlist,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(ProductDetail);
