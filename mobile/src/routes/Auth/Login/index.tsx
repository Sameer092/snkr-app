import React from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, SemiBold, Regular, Bold } from '@fonts';
import { wp } from '@utils/utilities';
import { Button, TextField, Header } from '@components/common';
import { signIn } from '@store/Auth/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

const schema = Yup.object({
  email: Yup.string().email('Enter a valid email').required('Email is required'),
  password: Yup.string().min(8, 'Min 8 characters').required('Password is required'),
});

function Login({ navigation, signIn, showHUD, hideHUD, showToast }) {
  const insets = useSafeAreaInsets();

  const submit = async (values) => {
    showHUD();
    try {
      await signIn(values);
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    } finally {
      hideHUD();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <Header onBack={() => navigation.goBack()} transparent />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Welcome back.</Text>
        <Text style={styles.subtitle}>Sign in to continue shopping.</Text>

        <Formik initialValues={{ email: '', password: '' }} validationSchema={schema} onSubmit={submit}>
          {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
            <View style={styles.form}>
              <TextField
                label="Email"
                value={values.email}
                onChangeText={handleChange('email')}
                onBlur={handleBlur('email')}
                keyboardType="email-address"
                placeholder="you@example.com"
                error={touched.email && errors.email}
              />
              <TextField
                label="Password"
                value={values.password}
                onChangeText={handleChange('password')}
                onBlur={handleBlur('password')}
                placeholder="••••••••"
                password
                error={touched.password && errors.password}
              />
              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgot}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
              <Button label="Sign In" onPress={handleSubmit} loading={isSubmitting} size="lg" />
            </View>
          )}
        </Formik>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.footerLink}>Create one</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: wp(6),
  },
  title: {
    fontSize: wp(9),
    fontWeight: Black,
    color: colors.text,
    letterSpacing: -1,
    marginTop: wp(4),
  },
  subtitle: {
    fontSize: wp(3.8),
    fontWeight: Regular,
    color: colors.textSecondary,
    marginTop: wp(2),
    marginBottom: wp(8),
  },
  form: {
    gap: wp(1),
  },
  forgot: {
    alignSelf: 'flex-end',
    marginBottom: wp(4),
  },
  forgotText: {
    color: colors.textSecondary,
    fontSize: wp(3.3),
    fontWeight: SemiBold,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: wp(8),
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    fontWeight: Regular,
  },
  footerLink: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: Bold,
  },
});

let enhancer = connect(null, {
  signIn,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(Login);
