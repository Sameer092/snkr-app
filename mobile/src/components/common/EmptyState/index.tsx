import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { ExtraBold, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import Button from '../Button';

function EmptyState(props) {
  const { icon = 'search-outline', title, description, actionLabel, onAction } = props;
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={wp(18)} color={colors.textSecondary} />
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {description ? <Text style={styles.desc}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={{ marginTop: wp(4) }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(8),
    gap: wp(3),
  },
  title: {
    fontSize: wp(5),
    fontWeight: ExtraBold,
    color: colors.text,
    marginTop: wp(3),
  },
  desc: {
    fontSize: wp(3.5),
    fontWeight: Regular,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default EmptyState;
