import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { connect } from 'react-redux';
import colors from '@colors';
import { wp } from '@utils/utilities';
import { fetchWishlist, toggleWishlist } from '@store/Wishlist/actions';
import ProductCard from '@components/ProductCard';
import { EmptyState, Header, Skeleton } from '@components/common';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

function Wishlist({ navigation, fetchWishlist, toggleWishlist, showToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetchWishlist();
      setItems(res?.wishlist ?? res?.data?.wishlist ?? res ?? []);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onToggle = async (productId) => {
    try {
      await toggleWishlist(productId);
      load();
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Header title="Wishlist" />
      {loading ? (
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(i) => String(i)}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={{ gap: wp(3), marginBottom: wp(3) }}
          renderItem={() => <Skeleton width={wp(44)} height={wp(60)} borderRadius={wp(4)} />}
        />
      ) : failed ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load your wishlist"
          description="Check your connection and try again."
          actionLabel="Retry"
          onAction={load}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Your wishlist is empty"
          description="Tap the heart on any product to save it for later."
          actionLabel="Browse products"
          onAction={() => navigation.navigate('Home')}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it._id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={{ gap: wp(3), marginBottom: wp(3) }}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              width={wp(44)}
              onPress={() => navigation.navigate('ProductDetail', { productId: item._id })}
              onFavorite={() => onToggle(item._id)}
              isFavorite
            />
          )}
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
  grid: {
    padding: wp(4),
  },
});

let enhancer = connect(null, { fetchWishlist, toggleWishlist, showToast });

export default enhancer(Wishlist);
