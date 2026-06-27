import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { useRegisterMutation } from '../../redux/api/apiSlice';
import { useAppDispatch } from '../../redux/store';
import { setCredentials } from '../../redux/slices/authSlice';
import { FormInput } from '../../components/forms/FormInput';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').regex(
    /^(?=.*[A-Za-z])(?=.*\d)/,
    'Password must contain letters and numbers',
  ),
});

type FormData = z.infer<typeof schema>;

export default function RegisterScreen({ navigation }: any) {
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [register, { isLoading }] = useRegisterMutation();

  const { control, handleSubmit, setError, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const result = await register(data).unwrap();
      dispatch(setCredentials({
        user: result.data.user,
        accessToken: result.data.accessToken,
        refreshToken: result.data.refreshToken,
      }));
    } catch (err: any) {
      setError('email', { message: err?.data?.message || 'Registration failed. Please try again.' });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.back, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
          <Ionicons name="chevron-back" size={16} color={theme.colors.textSecondary} />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Create account.</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Join thousands of sneaker enthusiasts.
          </Text>
        </View>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormInput
              label="Full Name"
              placeholder="John Doe"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              autoCapitalize="words"
              error={errors.name?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormInput
              label="Email"
              placeholder="your@email.com"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormInput
              label="Password"
              placeholder="Min. 8 characters"
              onChangeText={onChange}
              onBlur={onBlur}
              value={value}
              isPassword
              hint="Must contain letters and numbers"
              error={errors.password?.message}
            />
          )}
        />

        <View style={{ height: 8 }} />
        <PrimaryButton
          title="Create Account"
          onPress={handleSubmit(onSubmit)}
          loading={isLoading}
          size="lg"
        />

        <View style={styles.footer}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate(SCREEN_NAMES.LOGIN)}>
            <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '700' }}>Sign in</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.terms, { color: theme.colors.textTertiary }]}>
          By creating an account, you agree to our{' '}
          <Text style={{ textDecorationLine: 'underline' }}>Terms of Service</Text> and{' '}
          <Text style={{ textDecorationLine: 'underline' }}>Privacy Policy</Text>.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 24 },
  back: { marginBottom: 32 },
  header: { marginBottom: 36 },
  title: { fontSize: 36, fontWeight: '900', letterSpacing: -1.5, marginBottom: 8 },
  subtitle: { fontSize: 16, lineHeight: 24 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  terms: { textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 16 },
});
