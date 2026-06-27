import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export default function SettingsScreen({ navigation }: any) {
  const { theme, mode, setMode, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Appearance */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>APPEARANCE</Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Dark Mode</Text>
            <Switch
              value={isDark}
              onValueChange={(val) => setMode(val ? 'dark' : 'light')}
              trackColor={{ false: theme.colors.border, true: theme.colors.text }}
              thumbColor={isDark ? theme.colors.background : theme.colors.card}
            />
          </View>
          <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>Follow System</Text>
            <Switch
              value={mode === 'system'}
              onValueChange={(val) => setMode(val ? 'system' : 'dark')}
              trackColor={{ false: theme.colors.border, true: theme.colors.text }}
              thumbColor={mode === 'system' ? theme.colors.background : theme.colors.card}
            />
          </View>
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginTop: 20 }]}>NOTIFICATIONS</Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          {[
            { label: 'Order Updates', defaultVal: true },
            { label: 'Promotions & Sales', defaultVal: true },
            { label: 'New Arrivals', defaultVal: false },
            { label: 'Price Drops', defaultVal: true },
          ].map((item, i, arr) => (
            <View key={item.label} style={[styles.settingRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>{item.label}</Text>
              <Switch
                value={item.defaultVal}
                trackColor={{ false: theme.colors.border, true: theme.colors.text }}
                thumbColor={item.defaultVal ? theme.colors.background : theme.colors.card}
              />
            </View>
          ))}
        </View>

        {/* About */}
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginTop: 20 }]}>ABOUT</Text>
        <View style={[styles.card, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
          {[
            { label: 'Version', value: '1.0.0' },
            { label: 'Build', value: '2024.1' },
          ].map((item, i, arr) => (
            <View key={item.label} style={[styles.settingRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>{item.label}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>{item.value}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 16, overflow: 'hidden', borderWidth: 0.5 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 0.5,
  },
  settingLabel: { fontSize: 15, fontWeight: '500' },
});
