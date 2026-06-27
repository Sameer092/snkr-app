import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay,
  withSpring, withSequence, FadeInDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const { width: W } = Dimensions.get('window');

export default function OrderSuccessScreen({ navigation, route }: any) {
  const { orderNumber, total } = route.params ?? {};
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    scale.value = withSpring(1, { damping: 12, stiffness: 150 });
    opacity.value = withDelay(200, withTiming(1, { duration: 500 }));
  }, []);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Animated.View style={[styles.checkCircle, checkStyle]}>
        <Ionicons name="checkmark-circle" size={96} color="#22C55E" />
      </Animated.View>

      <Animated.View style={[styles.content, contentStyle]}>
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Order Placed!</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Your sneakers are on their way 🚀
          </Text>
        </Animated.View>

        {orderNumber && (
          <Animated.View entering={FadeInDown.delay(400).springify()} style={[styles.orderCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
            <View style={styles.orderRow}>
              <Text style={[styles.orderLabel, { color: theme.colors.textSecondary }]}>Order Number</Text>
              <Text style={[styles.orderValue, { color: theme.colors.text }]}>{orderNumber}</Text>
            </View>
            {total && (
              <View style={styles.orderRow}>
                <Text style={[styles.orderLabel, { color: theme.colors.textSecondary }]}>Total Paid</Text>
                <Text style={[styles.orderValue, { color: theme.colors.text }]}>${Number(total).toFixed(2)}</Text>
              </View>
            )}
            <View style={styles.orderRow}>
              <Text style={[styles.orderLabel, { color: theme.colors.textSecondary }]}>Estimated Delivery</Text>
              <Text style={[styles.orderValue, { color: theme.colors.success }]}>3-5 Business Days</Text>
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(500).springify()} style={styles.buttons}>
          <PrimaryButton
            title="Track Order"
            onPress={() => navigation.navigate(SCREEN_NAMES.ORDERS)}
            size="lg"
          />
          <View style={{ height: 12 }} />
          <PrimaryButton
            title="Continue Shopping"
            onPress={() => navigation.navigate(SCREEN_NAMES.HOME)}
            variant="outline"
            size="lg"
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(34,197,94,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 2,
    borderColor: 'rgba(34,197,94,0.4)',
  },
  content: { alignItems: 'center', width: '100%' },
  title: { fontSize: 36, fontWeight: '900', letterSpacing: -1.5, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 28 },
  orderCard: { width: '100%', borderRadius: 16, padding: 16, borderWidth: 0.5, marginBottom: 28 },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  orderLabel: { fontSize: 14 },
  orderValue: { fontSize: 14, fontWeight: '700' },
  buttons: { width: '100%' },
});
