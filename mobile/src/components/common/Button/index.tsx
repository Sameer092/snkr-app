import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import colors from '@colors';
import { Bold } from '@fonts';
import { wp } from '@utils/utilities';

function Button(props) {
  const { label, onPress, loading, disabled, variant = 'primary', size = 'md', style, labelStyle } = props;
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';
  const isGhost = variant === 'ghost';

  const variantStyle = isOutline
    ? styles.outline
    : isDanger
    ? styles.danger
    : isGhost
    ? styles.ghost
    : styles.primary;

  const labelColor = isOutline
    ? colors.text
    : isDanger
    ? colors.white
    : isGhost
    ? colors.text
    : colors.background;

  const sizeStyle = size === 'sm' ? styles.sm : size === 'lg' ? styles.lg : styles.md;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.base, variantStyle, sizeStyle, (disabled || loading) && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <Text style={[styles.label, { color: labelColor }, labelStyle]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.text,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.error,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  sm: {
    paddingHorizontal: wp(4),
    paddingVertical: wp(2.5),
  },
  md: {
    paddingHorizontal: wp(6),
    paddingVertical: wp(3.5),
  },
  lg: {
    paddingHorizontal: wp(8),
    paddingVertical: wp(4.5),
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontWeight: Bold,
    fontSize: wp(4),
  },
});

export default Button;
