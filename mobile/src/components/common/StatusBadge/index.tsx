import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '@colors';
import { Bold } from '@fonts';
import { wp, capitalize } from '@utils/utilities';

const STATUS_COLORS = {
  pending: colors.pending,
  confirmed: colors.confirmed,
  processing: colors.processing,
  shipped: colors.shipped,
  delivered: colors.delivered,
  cancelled: colors.cancelled,
  refunded: colors.refunded,
};

function StatusBadge(props) {
  const { status, style } = props;
  const color = STATUS_COLORS[status] ?? colors.textSecondary;
  return (
    <View style={[styles.pill, { borderColor: color, backgroundColor: color + '20' }, style]}>
      <Text style={[styles.text, { color }]}>{capitalize(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: wp(2.5),
    paddingVertical: wp(1),
    borderRadius: 999,
    borderWidth: 1,
  },
  text: {
    fontSize: wp(2.8),
    fontWeight: Bold,
    textTransform: 'capitalize',
  },
});

export default StatusBadge;
