import React, { useCallback } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const PrimaryButton: React.FC<Props> = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  textStyle,
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth = true,
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const handlePress = useCallback(() => {
    if (disabled || loading) return;
    scale.value = withSequence(
      withTiming(0.96, { duration: 80 }),
      withTiming(1, { duration: 120 }),
    );
    runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
    runOnJS(onPress)();
  }, [onPress, disabled, loading]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const heights: Record<string, number> = { sm: 44, md: 52, lg: 60 };
  const fontSizes: Record<string, number> = { sm: 14, md: 16, lg: 18 };

  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';

  return (
    <Animated.View style={[animStyle, fullWidth && { width: '100%' }]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.9}
        disabled={disabled || loading}
        style={[{ overflow: 'hidden', borderRadius: 12 }, style]}
      >
        {variant === 'primary' ? (
          <LinearGradient
            colors={disabled ? ['#333', '#222'] : ['#FFFFFF', '#D4D4D4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.base, { height: heights[size] }]}
          >
            <ButtonContent loading={loading} icon={icon} title={title} textStyle={[{ color: '#000', fontSize: fontSizes[size], fontWeight: '700' }, textStyle]} />
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.base,
              { height: heights[size] },
              isOutline && { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: theme.colors.border },
              isGhost && { backgroundColor: 'transparent' },
              isSecondary && { backgroundColor: theme.colors.surface },
              isDanger && { backgroundColor: theme.colors.error },
              disabled && { opacity: 0.5 },
            ]}
          >
            <ButtonContent
              loading={loading}
              icon={icon}
              title={title}
              textStyle={[
                { fontSize: fontSizes[size], fontWeight: '700' },
                isOutline || isGhost ? { color: theme.colors.text } : { color: isDanger ? '#fff' : theme.colors.text },
                textStyle,
              ]}
            />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const ButtonContent = ({ loading, icon, title, textStyle }: any) => (
  <View style={styles.content}>
    {loading ? (
      <ActivityIndicator color={textStyle[0]?.color || '#000'} size="small" />
    ) : (
      <>
        {icon && <View style={{ marginRight: 8 }}>{icon}</View>}
        <Text style={textStyle}>{title}</Text>
      </>
    )}
  </View>
);

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
