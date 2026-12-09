import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import colors from '@colors';
import { ExtraBold } from '@fonts';

function NameAvatar(props) {
  const { name, uri, size = 44, style } = props;
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[{ width: size, height: size, borderRadius: size / 2 }, style]}
      />
    );
  }
  const letter = (name?.[0] ?? '?').toUpperCase();
  return (
    <View
      style={[styles.box, { width: size, height: size, borderRadius: size / 2 }, style]}
    >
      <Text style={[styles.letter, { fontSize: size * 0.4 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: colors.text,
    fontWeight: ExtraBold,
  },
});

export default NameAvatar;
