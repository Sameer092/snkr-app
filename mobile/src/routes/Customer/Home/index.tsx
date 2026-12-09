import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, Regular, SemiBold } from '@fonts';
import { wp } from '@utils/utilities';
import { CATEGORIES } from '@config/constant';
import { fetchFeatured, fetchTrending, fetchNewArrivals } from '@store/Products/actions';
import ProductCard from '@components/ProductCard';
import { Skeleton, EmptyState } from '@components/common';

function Home({ navigation, user, fetchFeatured, fetchTrending, fetchNewArrivals }) {
  const insets = useSafeAreaInsets();
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
      setLoading(true);
      setFailed(false);
      try {
        const [t, f, n] = await Promise.all([fetchTrending(), fetchFeatured(), fetchNewArrivals()]);
        const seen = new Set();
        const dedupe = (arr) => (arr ?? []).filter((p) => {
          if (seen.has(p._id)) return false;
          seen.add(p._id);
          return true;
        });
        setTrending(dedupe(t?.data));
        setFeatured(dedupe(f?.data));
        setNewArrivals(dedupe(n?.data));
      } catch (e) {
        setFailed(true);
      }
      setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const goToProduct = (id) => navigation.navigate('ProductDetail', { productId: id });

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: wp(8), paddingTop: insets.top }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.logo}>SNKR</Text>
            <Text style={styles.greeting}>Hey, {user?.name?.split(' ')[0] ?? 'sneakerhead'} 👋</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.heroWrap}>
          <ImageBackground
            source={{ uri: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200' }}
            style={styles.hero}
            resizeMode="cover"
          >
            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={StyleSheet.absoluteFill} />
            <View style={styles.heroContent}>
              <Text style={styles.heroEyebrow}>2026 COLLECTION</Text>
              <Text style={styles.heroTitle}>AIR MAX DAY</Text>
              <TouchableOpacity style={styles.heroBtn} onPress={() => navigation.navigate('Search')}>
                <Text style={styles.heroBtnText}>Shop Now</Text>
              </TouchableOpacity>
            </View>
          </ImageBackground>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={styles.catPill}
              onPress={() => navigation.navigate('Search', { category: cat.id })}
            >
              <Text style={styles.catText}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {failed ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Could not load products"
            description="Check your connection and try again."
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}

        <ProductRow
          title="Trending Now"
          data={trending}
          loading={loading}
          onSeeAll={() => navigation.navigate('Search')}
          onPressItem={goToProduct}
        />
        <ProductRow
          title="Featured"
          data={featured}
          loading={loading}
          onSeeAll={() => navigation.navigate('Search')}
          onPressItem={goToProduct}
        />
        <ProductRow
          title="New Arrivals"
          data={newArrivals}
          loading={loading}
          onSeeAll={() => navigation.navigate('Search')}
          onPressItem={goToProduct}
        />
      </ScrollView>
    </View>
  );
}

function ProductRow({ title, data, loading, onSeeAll, onPressItem }) {
  if (loading) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ flexDirection: 'row', paddingHorizontal: wp(4), gap: wp(3) }}>
          {[1, 2, 3].map((i) => <Skeleton key={i} width={wp(40)} height={wp(50)} borderRadius={wp(4)} />)}
        </View>
      </View>
    );
  }
  if (!data?.length) return null;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <TouchableOpacity onPress={onSeeAll} style={styles.seeAll}>
          <Text style={styles.seeAllText}>See all</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={data}
        keyExtractor={(item) => item._id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: wp(4), gap: wp(3) }}
        renderItem={({ item }) => (
          <ProductCard product={item} onPress={() => onPressItem(item._id)} width={wp(45)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingTop: wp(3),
    paddingBottom: wp(4),
  },
  logo: {
    fontSize: wp(6),
    fontWeight: Black,
    color: colors.text,
    letterSpacing: 4,
  },
  greeting: {
    fontSize: wp(3.5),
    color: colors.textSecondary,
    fontWeight: Regular,
    marginTop: 2,
  },
  bellBtn: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWrap: {
    marginHorizontal: wp(4),
    borderRadius: wp(5),
    overflow: 'hidden',
  },
  hero: {
    height: wp(85),
    justifyContent: 'flex-end',
  },
  heroContent: {
    padding: wp(5),
  },
  heroEyebrow: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: wp(2.8),
    fontWeight: Bold,
    letterSpacing: 3,
  },
  heroTitle: {
    color: colors.white,
    fontSize: wp(8),
    fontWeight: Black,
    letterSpacing: -1,
    marginVertical: wp(2),
  },
  heroBtn: {
    backgroundColor: colors.white,
    paddingHorizontal: wp(6),
    paddingVertical: wp(3),
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginTop: wp(2),
  },
  heroBtnText: {
    color: colors.black,
    fontWeight: Black,
    fontSize: wp(3.5),
  },
  categories: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(5),
    gap: wp(2),
  },
  catPill: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(2.5),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: wp(2),
  },
  catText: {
    color: colors.text,
    fontWeight: SemiBold,
    fontSize: wp(3.3),
  },
  section: {
    marginBottom: wp(6),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    marginBottom: wp(3),
  },
  sectionTitle: {
    color: colors.text,
    fontSize: wp(5),
    fontWeight: Black,
    letterSpacing: -0.5,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    color: colors.textSecondary,
    fontWeight: SemiBold,
    fontSize: wp(3),
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, {
  fetchFeatured,
  fetchTrending,
  fetchNewArrivals,
});

export default enhancer(Home);
