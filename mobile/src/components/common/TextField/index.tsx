import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { Medium, SemiBold } from '@fonts';
import { wp } from '@utils/utilities';

function TextField(props) {
  const {
    label,
    value,
    onChangeText,
    onBlur,
    placeholder,
    error,
    password,
    keyboardType,
    autoCapitalize = 'none',
    multiline,
    icon,
    style,
  } = props;
  const [hidden, setHidden] = useState(true);
  const secure = password && hidden;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, error && styles.boxError, multiline && styles.boxMulti]}>
        {icon ? (
          <Ionicons name={icon} size={18} color={colors.textSecondary} style={styles.leftIcon} />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={secure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          style={[styles.input, multiline && { textAlignVertical: 'top', minHeight: wp(24) }]}
        />
        {password ? (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} hitSlop={12}>
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: wp(4),
  },
  label: {
    fontSize: wp(3),
    fontWeight: SemiBold,
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: wp(2),
    textTransform: 'uppercase',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: wp(3),
    paddingHorizontal: wp(4),
    paddingVertical: wp(3.5),
    borderWidth: 1,
    borderColor: colors.border,
  },
  boxError: {
    borderColor: colors.error,
  },
  boxMulti: {
    alignItems: 'flex-start',
  },
  leftIcon: {
    marginRight: wp(2),
  },
  input: {
    flex: 1,
    fontSize: wp(4),
    color: colors.text,
    fontWeight: Medium,
    padding: 0,
  },
  error: {
    fontSize: wp(3),
    color: colors.error,
    marginTop: wp(1.5),
  },
});

export default TextField;
