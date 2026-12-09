import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, Regular, SemiBold } from '@fonts';
import { wp } from '@utils/utilities';
import { signOut } from '@store/Auth/actions';
import { NameAvatar } from '@components/common';

const MENU = [
  { section: 'Shopping', items: [
    { icon: 'cube-outline', label: 'My Orders', route: 'Orders' },
    { icon: 'heart-outline', label: 'Wishlist', route: 'Wishlist' },
  ]},
  { section: 'Account', items: [
    { icon: 'notifications-outline', label: 'Notifications', route: 'Notifications' },
    { icon: 'settings-outline', label: 'Settings', route: 'Settings' },
    { icon: 'help-circle-outline', label: 'Help & Support', route: 'Legal', params: { section: 'help' } },
    { icon: 'document-text-outline', label: 'Terms & Privacy', route: 'Legal', params: { section: 'legal' } },
  ]},
];

function Profile({ navigation, user, signOut }) {
  const insets = useSafeAreaInsets();

  const onSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: wp(20) }} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#0a0a0a', '#161616', '#0a0a0a']} style={[styles.hero, { paddingTop: insets.top + wp(5) }]}>
        <NameAvatar name={user?.name} uri={user?.avatar?.url} size={wp(22)} />
        <Text style={styles.name}>{user?.name ?? 'Sneaker Fan'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
      </LinearGradient>

      <View style={{ paddingHorizontal: wp(4) }}>
        {MENU.map((section) => (
          <View key={section.section} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.section}</Text>
            <View style={styles.card}>
              {section.items.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  onPress={() => navigation.navigate(item.route, item.params)}
                  style={styles.menuItem}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuIcon}>
                    <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={18} color={colors.text} />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity onPress={onSignOut} style={[styles.card, styles.menuItem, { marginTop: wp(2) }]} activeOpacity={0.7}>
          <View style={styles.menuIcon}>
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.error }]}>Sign Out</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('DeleteAccount')} style={[styles.card, styles.menuItem, { marginTop: wp(2) }]} activeOpacity={0.7}>
          <View style={styles.menuIcon}>
            <Ionicons name="trash-outline" size={18} color={colors.error} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.error }]}>Delete Account</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
        </TouchableOpacity>

        <Text style={styles.version}>SNKR v1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    padding: wp(6),
    paddingBottom: wp(8),
    alignItems: 'center',
  },
  name: {
    color: colors.white,
    fontSize: wp(6),
    fontWeight: Black,
    letterSpacing: -0.5,
    marginTop: wp(3),
  },
  email: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: wp(3.5),
    fontWeight: Regular,
    marginTop: 2,
  },
  section: {
    marginTop: wp(5),
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: wp(3),
    fontWeight: Bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: wp(2.5),
    marginLeft: wp(2),
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    gap: wp(3),
  },
  menuIcon: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(2.5),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: SemiBold,
  },
  version: {
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: wp(8),
    fontSize: wp(3),
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, { signOut });

export default enhancer(Profile);
