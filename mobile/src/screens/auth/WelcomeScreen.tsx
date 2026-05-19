import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Dimensions, ImageBackground, Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const { width: W, height: H } = Dimensions.get('window');

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
  'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=800',
  'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800',
];

const FloatingParticle = ({ delay, x, size }: any) => {
  const y = useSharedValue(H);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const animate = () => {
      y.value = H;
      opacity.value = 0;
      y.value = withDelay(delay, withTiming(-100, { duration: 6000 + Math.random() * 4000 }));
      opacity.value = withDelay(delay, withSequence(
        withTiming(0.6, { duration: 500 }),
        withDelay(4000, withTiming(0, { duration: 1000 })),
      ));
    };
    animate();
    const interval = setInterval(animate, 8000 + delay);
    return () => clearInterval(interval);
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { translateX: x }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[{ position: 'absolute', left: x, width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(255,255,255,0.3)' }, style]}
    />
  );
};

export default function WelcomeScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [currentImage, setCurrentImage] = React.useState(0);

  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(40);
  const subtitleOpacity = useSharedValue(0);
  const buttonsOpacity = useSharedValue(0);
  const buttonsY = useSharedValue(30);

  useEffect(() => {
    titleOpacity.value = withDelay(300, withTiming(1, { duration: 800 }));
    titleY.value = withDelay(300, withTiming(0, { duration: 800 }));
    subtitleOpacity.value = withDelay(700, withTiming(1, { duration: 600 }));
    buttonsOpacity.value = withDelay(1000, withTiming(1, { duration: 600 }));
    buttonsY.value = withDelay(1000, withTiming(0, { duration: 600 }));

    const interval = setInterval(() => {
      setCurrentImage((p) => (p + 1) % HERO_IMAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({ opacity: subtitleOpacity.value }));
  const buttonsStyle = useAnimatedStyle(() => ({
    opacity: buttonsOpacity.value,
    transform: [{ translateY: buttonsY.value }],
  }));

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ImageBackground
        source={{ uri: HERO_IMAGES[currentImage] }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      {/* Deep gradient overlay */}
      <LinearGradient
        colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.95)']}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating particles */}
      {[0, 1, 2, 3, 4].map((i) => (
        <FloatingParticle key={i} delay={i * 1200} x={50 + i * 60} size={3 + i % 3} />
      ))}

      {/* Top logo */}
      <View style={[styles.topBar, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.logo}>SNKR</Text>
        <View style={styles.logoLine} />
      </View>

      {/* Content */}
      <View style={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <Animated.View style={titleStyle}>
          <Text style={styles.subtitle}>EXCLUSIVE DROPS.</Text>
          <Text style={styles.title}>WEAR THE{'\n'}FUTURE.</Text>
        </Animated.View>

        <Animated.Text style={[styles.description, subtitleStyle]}>
          Premium sneakers. Rare editions. Unmatched style.{'\n'}Your next pair is one tap away.
        </Animated.Text>

        <Animated.View style={[styles.buttons, buttonsStyle]}>
          <PrimaryButton
            title="Get Started"
            onPress={() => navigation.navigate(SCREEN_NAMES.REGISTER)}
            variant="primary"
            size="lg"
          />
          <View style={{ height: 12 }} />
          <PrimaryButton
            title="Sign In"
            onPress={() => navigation.navigate(SCREEN_NAMES.LOGIN)}
            variant="outline"
            size="lg"
          />
        </Animated.View>

        <Animated.Text style={[styles.terms, subtitleStyle]}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  topBar: {
    paddingHorizontal: 24,
    alignItems: 'flex-start',
  },
  logo: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 6,
  },
  logoLine: {
    width: 40,
    height: 2,
    backgroundColor: '#fff',
    marginTop: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 4,
    marginBottom: 8,
  },
  title: {
    fontSize: 52,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -2,
    lineHeight: 54,
    marginBottom: 20,
  },
  description: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 24,
    marginBottom: 36,
  },
  buttons: { marginBottom: 20 },
  terms: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
    lineHeight: 16,
  },
});
