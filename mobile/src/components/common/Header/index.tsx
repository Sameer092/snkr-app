import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { ExtraBold, Regular } from '@fonts';
import { wp } from '@utils/utilities';

function Header(props) {
  const { title, subtitle, onBack, right, transparent } = props;
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + wp(2) },
        !transparent && {
          backgroundColor: colors.background,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.border,
        },
      ]}
    >
      {onBack ? (
        <TouchableOpacity onPress={onBack} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}
      <View style={styles.center}>
        {title ? <Text style={styles.title} numberOfLines={1}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right ?? <View style={styles.placeholder} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingBottom: wp(3),
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: wp(4.5),
    fontWeight: ExtraBold,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: wp(3),
    fontWeight: Regular,
    color: colors.textSecondary,
    marginTop: 2,
  },
  placeholder: {
    width: 24,
  },
});

export default Header;
