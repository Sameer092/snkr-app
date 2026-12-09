import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import colors from '@colors';

function Skeleton(props) {
  const { width, height, borderRadius = 8, style } = props;
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[styles.box, { width, height, borderRadius }, animStyle, style]} />;
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.shimmer,
  },
});

export default Skeleton;
