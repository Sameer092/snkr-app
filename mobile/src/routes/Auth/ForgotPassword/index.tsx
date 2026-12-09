import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { connect } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import colors from '@colors';
import { Black, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import { Button, TextField, Header } from '@components/common';
import { forgotPassword } from '@store/Auth/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

const schema = Yup.object({
  email: Yup.string().email('Enter a valid email').required('Email is required'),
});

function ForgotPassword({ navigation, forgotPassword, showHUD, hideHUD, showToast }) {
  const [sent, setSent] = useState(false);

  const submit = async (values) => {
    showHUD();
    try {
      await forgotPassword(values);
      setSent(true);
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    } finally {
      hideHUD();
    }
  };

  if (sent) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <Header onBack={() => navigation.goBack()} transparent />
        <View style={styles.confirm}>
          <Ionicons name="mail" size={wp(20)} color={colors.text} />
          <Text style={styles.confirmTitle}>Check your email</Text>
          <Text style={styles.confirmText}>If an account exists, we sent a reset code. Copy it from the email and enter it here.</Text>
          <Button label="Enter Reset Code" onPress={() => navigation.navigate('ResetPassword')} size="lg" style={{ marginTop: wp(8), alignSelf: 'stretch' }} />
          <Button label="Back to Sign In" variant="ghost" onPress={() => navigation.navigate('Login')} size="lg" style={{ alignSelf: 'stretch' }} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <Header onBack={() => navigation.goBack()} transparent />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Reset password.</Text>
        <Text style={styles.subtitle}>Enter your email and we'll send you a reset code.</Text>

        <Formik initialValues={{ email: '' }} validationSchema={schema} onSubmit={submit}>
          {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
            <View>
              <TextField
                label="Email"
                value={values.email}
                onChangeText={handleChange('email')}
                onBlur={handleBlur('email')}
                placeholder="you@example.com"
                keyboardType="email-address"
                error={touched.email && errors.email}
              />
              <Button label="Send Reset Code" onPress={handleSubmit} loading={isSubmitting} size="lg" />
              <Button label="I already have a code" variant="ghost" onPress={() => navigation.navigate('ResetPassword')} size="lg" />
            </View>
          )}
        </Formik>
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
  confirm: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(8),
    gap: wp(3),
  },
  confirmTitle: {
    fontSize: wp(6),
    fontWeight: Black,
    color: colors.text,
    marginTop: wp(4),
  },
  confirmText: {
    fontSize: wp(3.5),
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

let enhancer = connect(null, {
  forgotPassword,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(ForgotPassword);
