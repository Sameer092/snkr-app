import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, Regular, SemiBold } from '@fonts';
import { wp } from '@utils/utilities';
import { signOut } from '@store/Auth/actions';
import { NameAvatar } from '@components/common';

function MenuItem({ icon, label, onPress, isDestructive = false, last = false }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.item, last && { borderBottomWidth: 0 }]} activeOpacity={0.7}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={18} color={isDestructive ? colors.error : colors.text} />
      </View>
      <Text style={[styles.label, isDestructive && { color: colors.error }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </TouchableOpacity>
  );
}

function AdminProfile({ navigation, user, signOut }) {
  const insets = useSafeAreaInsets();

  const onLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: wp(20) }}>
      <View style={[styles.hero, { paddingTop: insets.top + wp(5) }]}>
        <NameAvatar name={user?.name} uri={user?.avatar?.url} size={wp(22)} />
        <Text style={styles.name}>{user?.name ?? 'Admin'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {user?.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
          </Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: wp(4), paddingTop: wp(4) }}>
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <MenuItem icon="settings-outline" label="Settings" onPress={() => navigation.navigate('Settings')} />
          <MenuItem icon="notifications-outline" label="Notifications" onPress={() => navigation.navigate('Notifications')} last />
        </View>

        <View style={[styles.card, { marginTop: wp(4) }]}>
          <MenuItem icon="log-out-outline" label="Sign Out" onPress={onLogout} isDestructive last />
        </View>

        <Text style={styles.version}>SNKR Admin v1.0.0</Text>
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
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  name: {
    color: colors.text,
    fontSize: wp(6),
    fontWeight: Black,
    marginTop: wp(3),
    letterSpacing: -0.5,
  },
  email: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    marginTop: 4,
    fontWeight: Regular,
  },
  badge: {
    marginTop: wp(2.5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: wp(3),
    paddingVertical: 4,
    borderRadius: wp(1.5),
  },
  badgeText: {
    color: colors.accent,
    fontSize: wp(2.5),
    fontWeight: Black,
    letterSpacing: 1.5,
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: wp(2.8),
    fontWeight: Bold,
    letterSpacing: 2,
    marginBottom: wp(2),
    marginLeft: wp(1),
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    gap: wp(3),
  },
  iconBox: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(2.5),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: SemiBold,
    flex: 1,
  },
  version: {
    textAlign: 'center',
    color: colors.textTertiary,
    fontSize: wp(3),
    marginTop: wp(6),
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, { signOut });

export default enhancer(AdminProfile);
