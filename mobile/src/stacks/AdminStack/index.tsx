import React, { useEffect } from 'react';
import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import colors from '@colors';
import Dashboard from '../../routes/Admin/Dashboard';
import AdminOrders from '../../routes/Admin/AdminOrders';
import AdminProducts from '../../routes/Admin/AdminProducts';
import AdminProfile from '../../routes/Admin/AdminProfile';
import Notifications from '../../routes/Customer/Notifications';
import Settings from '../../routes/Customer/Settings';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const ICONS = {
  Dashboard: ['grid', 'grid-outline'],
  AdminOrders: ['receipt', 'receipt-outline'],
  AdminProducts: ['cube', 'cube-outline'],
  AdminProfile: ['person', 'person-outline'],
};

function TabIcon({ name, focused }) {
  const scale = useSharedValue(focused ? 1.15 : 1);
  useEffect(() => { scale.value = withSpring(focused ? 1.15 : 1, { damping: 12 }); }, [focused]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const [filled, outline] = ICONS[name];
  return (
    <Animated.View style={style}>
      <Ionicons name={focused ? filled : outline} size={22} color={focused ? colors.text : colors.textSecondary} />
    </Animated.View>
  );
}

function AdminTabs() {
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
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Dashboard" component={Dashboard} />
      <Tab.Screen name="AdminOrders" component={AdminOrders} />
      <Tab.Screen name="AdminProducts" component={AdminProducts} />
      <Tab.Screen name="AdminProfile" component={AdminProfile} />
    </Tab.Navigator>
  );
}

function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen name="Notifications" component={Notifications} />
      <Stack.Screen name="Settings" component={Settings} />
    </Stack.Navigator>
  );
}

export default AdminStack;
