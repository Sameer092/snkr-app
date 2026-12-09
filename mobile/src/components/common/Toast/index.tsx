import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { connect } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { SemiBold } from '@fonts';
import { wp } from '@utils/utilities';
import { hideToast } from '@store/Common/actions';

const COLORS = {
  success: colors.success,
  error: colors.error,
  info: colors.info,
  warning: colors.warning,
};

const ICONS = {
  success: 'checkmark-circle',
  error: 'close-circle',
  info: 'information-circle',
  warning: 'alert-circle',
};

function Toast(props) {
  const { toast, hideToast } = props;
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translate = useSharedValue(-20);

  useEffect(() => {
    if (toast) {
      opacity.value = withTiming(1, { duration: 200 });
      translate.value = withTiming(0, { duration: 200 });
      const t = setTimeout(() => hideToast(), 2500);
      return () => clearTimeout(t);
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      translate.value = withTiming(-20, { duration: 200 });
    }
  }, [toast]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translate.value }],
  }));

  if (!toast) return null;
  const type = toast.type ?? 'info';
  return (
    <Animated.View
      style={[styles.wrap, { top: insets.top + 12 }, style]}
      pointerEvents="none"
    >
      <View style={[styles.box, { borderColor: COLORS[type] }]}>
        <Ionicons name={ICONS[type]} size={20} color={COLORS[type]} />
        <Text style={styles.text} numberOfLines={2}>{toast.message}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    backgroundColor: colors.card,
    paddingHorizontal: wp(4),
    paddingVertical: wp(3),
    borderRadius: wp(3),
    borderWidth: 1,
    maxWidth: '90%',
  },
  text: {
    flex: 1,
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: SemiBold,
  },
});

let connectState = (state) => ({
  toast: state.Common?.common?.get('toast') ?? null,
});

let enhancer = connect(connectState, { hideToast });

export default enhancer(Toast);
