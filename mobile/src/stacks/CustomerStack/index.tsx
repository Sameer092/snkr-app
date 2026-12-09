import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { connect } from 'react-redux';
import colors from '@colors';
import { Bold } from '@fonts';
import Home from '../../routes/Customer/Home';
import Search from '../../routes/Customer/Search';
import Cart from '../../routes/Customer/Cart';
import Wishlist from '../../routes/Customer/Wishlist';
import Profile from '../../routes/Customer/Profile';
import ProductDetail from '../../routes/Customer/ProductDetail';
import Checkout from '../../routes/Customer/Checkout';
import OrderSuccess from '../../routes/Customer/OrderSuccess';
import OrderDetail from '../../routes/Customer/OrderDetail';
import Orders from '../../routes/Customer/Orders';
import Notifications from '../../routes/Customer/Notifications';
import Settings from '../../routes/Customer/Settings';
import DeleteAccount from '../../routes/Customer/DeleteAccount';
import Legal from '../../routes/Customer/Legal';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const ICONS = {
  Home: ['home', 'home-outline'],
  Search: ['search', 'search-outline'],
  Cart: ['bag-handle', 'bag-handle-outline'],
  Wishlist: ['heart', 'heart-outline'],
  Profile: ['person', 'person-outline'],
};

function TabIcon({ name, focused, badge }) {
  const scale = useSharedValue(focused ? 1.15 : 1);
  useEffect(() => {
    scale.value = withSpring(focused ? 1.15 : 1, { damping: 12 });
  }, [focused]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const [filled, outline] = ICONS[name];
  return (
    <Animated.View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <Ionicons name={focused ? filled : outline} size={22} color={focused ? colors.text : colors.textSecondary} />
      {badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

function CustomerTabsBase({ cartCount }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 70,
          paddingTop: 10,
        },
        tabBarIcon: ({ focused }) => (
          <TabIcon name={route.name} focused={focused} badge={route.name === 'Cart' ? cartCount : 0} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Search" component={Search} />
      <Tab.Screen name="Cart" component={Cart} />
      <Tab.Screen name="Wishlist" component={Wishlist} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

let connectState = (state) => {
  const items = state.Cart.cart.get('items') || [];
  return { cartCount: items.length };
};

let enhancer = connect(connectState);

const CustomerTabs = enhancer(CustomerTabsBase);

function CustomerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen name="ProductDetail" component={ProductDetail} />
      <Stack.Screen name="Checkout" component={Checkout} />
      <Stack.Screen name="OrderSuccess" component={OrderSuccess} />
      <Stack.Screen name="OrderDetail" component={OrderDetail} />
      <Stack.Screen name="Orders" component={Orders} />
      <Stack.Screen name="Notifications" component={Notifications} />
      <Stack.Screen name="Settings" component={Settings} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccount} />
      <Stack.Screen name="Legal" component={Legal} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: Bold,
  },
});

export default CustomerStack;
