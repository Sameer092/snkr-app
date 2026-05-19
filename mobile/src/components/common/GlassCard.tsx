import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
  borderRadius?: number;
}

export const GlassCard: React.FC<Props> = ({
  children,
  style,
  intensity = 20,
  borderRadius = 16,
}) => {
  const { isDark } = useTheme();

  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, style]}>
      <BlurView
        intensity={intensity}
        tint={isDark ? 'dark' : 'light'}
        style={[styles.blur, { borderRadius }]}
      >
        <View style={[styles.overlay, { borderRadius, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]}>
          {children}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  blur: { overflow: 'hidden' },
  overlay: {
    borderWidth: 0.5,
    padding: 16,
  },
});
