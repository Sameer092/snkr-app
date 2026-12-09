import React from 'react';
import { View, Text, StyleSheet, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import colors from '@colors';
import { Black, Bold, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import { Button } from '@components/common';

const HERO = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200';

function Welcome({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground source={{ uri: HERO }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.95)']}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.top, { paddingTop: insets.top + wp(4) }]}>
        <Text style={styles.logo}>SNKR</Text>
        <View style={styles.logoLine} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + wp(8) }]}>
        <Text style={styles.eyebrow}>EXCLUSIVE DROPS.</Text>
        <Text style={styles.title}>WEAR THE{'\n'}FUTURE.</Text>
        <Text style={styles.desc}>Premium sneakers. Rare editions.{'\n'}Your next pair is one tap away.</Text>

        <View style={styles.buttons}>
          <Button label="Get Started" onPress={() => navigation.navigate('SignUp')} size="lg" />
          <View style={{ height: wp(3) }} />
          <Button label="Sign In" onPress={() => navigation.navigate('Login')} size="lg" variant="outline" />
        </View>

        <Text style={styles.terms}>By continuing, you agree to our Terms and Privacy Policy.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  top: {
    paddingHorizontal: wp(6),
    alignItems: 'flex-start',
  },
  logo: {
    fontSize: wp(7),
    fontWeight: Black,
    color: colors.white,
    letterSpacing: 6,
  },
  logoLine: {
    width: 40,
    height: 2,
    backgroundColor: colors.white,
    marginTop: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: wp(6),
  },
  eyebrow: {
    fontSize: wp(2.8),
    fontWeight: Bold,
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 4,
    marginBottom: wp(2),
  },
  title: {
    fontSize: wp(12),
    fontWeight: Black,
    color: colors.white,
    letterSpacing: -2,
    lineHeight: wp(13),
    marginBottom: wp(5),
  },
  desc: {
    fontSize: wp(3.8),
    fontWeight: Regular,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: wp(6),
    marginBottom: wp(9),
  },
  buttons: {
    marginBottom: wp(5),
  },
  terms: {
    fontSize: wp(2.8),
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
  },
});

export default Welcome;
