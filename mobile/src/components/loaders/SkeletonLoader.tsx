import React, { useEffect } from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const SkeletonLoader: React.FC<Props> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const { isDark } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 1200 }), -1, false);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [-300, 300]) }],
  }));

  const baseBg = isDark ? '#1a1a1a' : '#e0e0e0';
  const shimmerColors = isDark
    ? ['#1a1a1a', '#2a2a2a', '#333333', '#2a2a2a', '#1a1a1a'] as const
    : ['#e0e0e0', '#f0f0f0', '#f8f8f8', '#f0f0f0', '#e0e0e0'] as const;

  return (
    <View style={[{ width: width as number, height, borderRadius, backgroundColor: baseBg, overflow: 'hidden' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, animStyle]}>
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: 300, height: '100%' }}
        />
      </Animated.View>
    </View>
  );
};

export const ProductCardSkeleton = () => {
  return (
    <View style={{ width: 180, marginRight: 12 }}>
      <SkeletonLoader height={220} borderRadius={16} />
      <SkeletonLoader height={16} style={{ marginTop: 10 }} width="70%" />
      <SkeletonLoader height={14} style={{ marginTop: 6 }} width="50%" />
      <SkeletonLoader height={18} style={{ marginTop: 6 }} width="40%" />
    </View>
  );
};
