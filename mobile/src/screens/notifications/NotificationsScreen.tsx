import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

type NotifIcon = keyof typeof Ionicons.glyphMap;

const MOCK_NOTIFICATIONS: { id: string; type: string; icon: NotifIcon; iconColor: string; title: string; body: string; time: string; read: boolean }[] = [
  { id: '1', type: 'order', icon: 'cube-outline', iconColor: '#3B82F6', title: 'Order Shipped!', body: 'Your Nike Air Max 90 is on its way.', time: '2m ago', read: false },
  { id: '2', type: 'sale', icon: 'flame', iconColor: '#F97316', title: 'Flash Sale — 30% OFF', body: 'Limited time: Score big on Jordan 1s and more.', time: '1h ago', read: false },
  { id: '3', type: 'drop', icon: 'sparkles', iconColor: '#C9A84C', title: 'New Drop Alert', body: 'Yeezy 350 V2 "Onyx" just dropped. Limited stock!', time: '3h ago', read: true },
  { id: '4', type: 'order', icon: 'checkmark-circle', iconColor: '#22C55E', title: 'Order Delivered', body: 'Your Adidas Ultraboost 22 has been delivered.', time: '1d ago', read: true },
  { id: '5', type: 'promo', icon: 'gift-outline', iconColor: '#8B5CF6', title: 'Exclusive Offer', body: 'Members get early access to this week\'s limited releases.', time: '2d ago', read: true },
];

export default function NotificationsScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Notifications</Text>
        {unreadCount > 0 ? (
          <TouchableOpacity onPress={markAllRead}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Mark all read</Text>
          </TouchableOpacity>
        ) : <View style={{ width: 60 }} />}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
            <TouchableOpacity
              style={[
                styles.notifItem,
                {
                  backgroundColor: item.read ? theme.colors.card : theme.colors.surface,
                  borderBottomColor: theme.colors.border,
                },
              ]}
              onPress={() => setNotifications((prev) => prev.map((n) => n.id === item.id ? { ...n, read: true } : n))}
            >
              <View style={[styles.notifIcon, { backgroundColor: item.read ? theme.colors.surface : 'rgba(255,255,255,0.1)' }]}>
                <Ionicons name={item.icon} size={22} color={item.iconColor} />
              </View>
              <View style={styles.notifContent}>
                <View style={styles.notifHeader}>
                  <Text style={[styles.notifTitle, { color: theme.colors.text }]}>{item.title}</Text>
                  <Text style={[styles.notifTime, { color: theme.colors.textTertiary }]}>{item.time}</Text>
                </View>
                <Text style={[styles.notifBody, { color: theme.colors.textSecondary }]} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>
              {!item.read && <View style={[styles.unreadDot, { backgroundColor: theme.colors.accent }]} />}
            </TouchableOpacity>
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-outline" size={72} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>All caught up!</Text>
            <Text style={{ color: theme.colors.textSecondary }}>No new notifications.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
  },
  title: { fontSize: 20, fontWeight: '800' },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    gap: 12,
  },
  notifIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  notifContent: { flex: 1 },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  notifTitle: { fontSize: 14, fontWeight: '700', flex: 1, marginRight: 8 },
  notifTime: { fontSize: 11 },
  notifBody: { fontSize: 13, lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  empty: { alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12 },
  emptyTitle: { fontSize: 22, fontWeight: '800' },
});
