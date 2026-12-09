import React from 'react';
import { connect } from 'react-redux';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import colors from '@colors';
import { Bold, Medium } from '@fonts';
import { wp } from '@utils/utilities';
import { Header } from '@components/common';
import { setNotificationPreference } from '@store/Auth/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

function Settings({ navigation, preferences, setNotificationPreference, showToast }) {
  // The switches show what is saved on the account, and every change is sent to the server.
  const change = (key) => async (value) => {
    try {
      await setNotificationPreference(key, value);
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    }
  };
  const on = (key) => preferences?.[key] !== false;

  return (
    <View style={styles.container}>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: wp(4) }}>
        <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
        <View style={styles.card}>
          <SettingRow label="Order Updates" value={on('orderUpdates')} onChange={change('orderUpdates')} />
          <SettingRow label="Promotions & Sales" value={on('promotions')} onChange={change('promotions')} />
          <SettingRow label="New Arrivals" value={on('newArrivals')} onChange={change('newArrivals')} />
          <SettingRow label="Price Drops" value={on('priceDrops')} onChange={change('priceDrops')} last />
        </View>

        <Text style={[styles.sectionLabel, { marginTop: wp(5) }]}>ABOUT</Text>
        <View style={styles.card}>
          <InfoRow label="Version" value="1.0.0" />
          <InfoRow label="Build" value="2026.1" last />
        </View>
      </ScrollView>
    </View>
  );
}

function SettingRow({ label, value, onChange, last = false }) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.text }}
        thumbColor={value ? colors.background : colors.card}
      />
    </View>
  );
}

function InfoRow({ label, value, last = false }) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.val}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  label: {
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: Medium,
  },
  val: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
  },
});

let connectState = (state) => ({
  preferences: state.Auth.auth.get('user')?.notificationPreferences,
});

let enhancer = connect(connectState, { setNotificationPreference, showToast });

export default enhancer(Settings);
