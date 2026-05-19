import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  text: string;
  style?: TextStyle;
  colors?: string[];
}

export const GradientText: React.FC<Props> = ({
  text,
  style,
  colors = ['#FFFFFF', '#888888'],
}) => (
  <MaskedView maskElement={<Text style={[styles.text, style]}>{text}</Text>}>
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <Text style={[styles.text, style, { opacity: 0 }]}>{text}</Text>
    </LinearGradient>
  </MaskedView>
);

const styles = StyleSheet.create({
  text: { fontSize: 28, fontWeight: '900' },
});
