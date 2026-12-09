import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { Bold, ExtraBold, Medium } from '@fonts';
import { wp, currency } from '@utils/utilities';

function ProductCard(props) {
  const { product, onPress, onFavorite, isFavorite, width } = props;
  const image = product.images?.[0]?.url;
  const onSale = product.salePrice && product.salePrice < product.price;
  const effectivePrice = onSale ? product.salePrice : product.price;
  const discount = onSale
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.card, width && { width }]}>
      <View style={styles.imageWrap}>
        {image ? <Image source={{ uri: image }} style={styles.image} resizeMode="cover" /> : null}
        {onSale ? (
          <View style={styles.saleBadge}>
            <Text style={styles.saleText}>-{discount}%</Text>
          </View>
        ) : null}
        {onFavorite ? (
          <TouchableOpacity style={styles.heart} onPress={onFavorite} hitSlop={8}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? colors.error : colors.text}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.brand} numberOfLines={1}>{product.brand}</Text>
        <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{currency(effectivePrice)}</Text>
          {onSale ? <Text style={styles.priceOld}>{currency(product.price)}</Text> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.surface,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  saleBadge: {
    position: 'absolute',
    top: wp(2.5),
    left: wp(2.5),
    backgroundColor: colors.error,
    paddingHorizontal: wp(2),
    paddingVertical: wp(0.8),
    borderRadius: wp(2),
  },
  saleText: {
    color: colors.white,
    fontSize: wp(2.8),
    fontWeight: Bold,
  },
  heart: {
    position: 'absolute',
    top: wp(2.5),
    right: wp(2.5),
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: wp(3),
  },
  brand: {
    fontSize: wp(2.8),
    fontWeight: Bold,
    color: colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: wp(3.5),
    fontWeight: ExtraBold,
    color: colors.text,
    marginTop: wp(1),
    minHeight: wp(10),
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: wp(2),
    marginTop: wp(2),
  },
  price: {
    fontSize: wp(4),
    fontWeight: ExtraBold,
    color: colors.text,
  },
  priceOld: {
    fontSize: wp(3),
    fontWeight: Medium,
    color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },
});

export default ProductCard;
