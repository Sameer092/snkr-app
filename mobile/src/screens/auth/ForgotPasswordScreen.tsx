import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../../constants';
import { FormInput } from '../../components/forms/FormInput';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';

const schema = z.object({ email: z.string().email('Enter a valid email') });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { control, handleSubmit, setError, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const json = await res.json().catch(() => ({}));
        setError('email', { message: json?.message ?? 'Something went wrong. Please try again.' });
      }
    } catch (err) {
      setError('email', { message: 'Network error. Please check your connection.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <View style={[styles.container, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.back, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
          <Ionicons name="chevron-back" size={16} color={theme.colors.textSecondary} />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>Back</Text>
        </TouchableOpacity>

        {!sent ? (
          <>
            <Text style={[styles.title, { color: theme.colors.text }]}>Reset password.</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              Enter your email address and we'll send you a reset link.
            </Text>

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
            <View style={{ height: 8 }} />
            <PrimaryButton
              title="Send Reset Link"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              size="lg"
            />
          </>
        ) : (
          <View style={styles.sentContainer}>
            <Text style={styles.sentEmoji}>📧</Text>
            <Text style={[styles.title, { color: theme.colors.text, textAlign: 'center' }]}>Check your inbox.</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
              If that email is registered, you'll receive a reset link shortly.
            </Text>
            <View style={{ height: 32 }} />
            <PrimaryButton
              title="Back to Sign In"
              onPress={() => navigation.navigate('Login')}
              size="lg"
            />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24 },
  back: { marginBottom: 32 },
  title: { fontSize: 36, fontWeight: '900', letterSpacing: -1.5, marginBottom: 8 },
  subtitle: { fontSize: 16, lineHeight: 24, marginBottom: 36 },
  sentContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sentEmoji: { fontSize: 64, marginBottom: 24 },
});
