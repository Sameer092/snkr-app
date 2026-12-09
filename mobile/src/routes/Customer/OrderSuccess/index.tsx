import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withDelay, withTiming } from 'react-native-reanimated';
import colors from '@colors';
import { Black, Bold, Regular } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { Button } from '@components/common';

function OrderSuccess({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { orderNumber, total } = route.params || {};
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 150 });
    opacity.value = withDelay(200, withTiming(1, { duration: 500 }));
  }, []);

  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Animated.View style={[styles.circle, checkStyle]}>
        <Ionicons name="checkmark-circle" size={wp(24)} color={colors.success} />
      </Animated.View>
      <Animated.View style={[styles.content, contentStyle]}>
        <Text style={styles.title}>Order Placed!</Text>
        <Text style={styles.subtitle}>Your sneakers are on their way</Text>
        {orderNumber ? (
          <View style={styles.card}>
            <Row label="Order Number" value={orderNumber} />
            {total ? <Row label="Total Paid" value={currency(total)} /> : null}
            <Row label="Estimated Delivery" value="3-5 Business Days" highlight />
          </View>
        ) : null}
        <View style={styles.buttons}>
          <Button label="Track Order" onPress={() => navigation.replace('Orders')} size="lg" />
          <View style={{ height: wp(3) }} />
          <Button label="Continue Shopping" onPress={() => navigation.popToTop()} variant="outline" size="lg" />
        </View>
      </Animated.View>
    </View>
  );
}

function Row({ label, value, highlight = false }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowVal, highlight && { color: colors.success }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: wp(6),
  },
  circle: {
    width: wp(30),
    height: wp(30),
    borderRadius: wp(15),
    backgroundColor: 'rgba(16,185,129,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: wp(8),
    borderWidth: 2,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: wp(9),
    fontWeight: Black,
    color: colors.text,
    letterSpacing: -1.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: wp(4),
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: wp(2),
    marginBottom: wp(7),
    fontWeight: Regular,
  },
  card: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: wp(4),
    padding: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: wp(7),
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: wp(2.5),
  },
  rowLabel: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    fontWeight: Regular,
  },
  rowVal: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: Bold,
  },
  buttons: {
    width: '100%',
  },
});

export default OrderSuccess;
