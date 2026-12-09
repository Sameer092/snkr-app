import React from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import { Button, TextField, Header } from '@components/common';
import { resetPassword } from '@store/Auth/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

// Same rules as sign-up and the API, so a password accepted here always works.
const schema = Yup.object({
  token: Yup.string()
    .trim()
    .matches(/^[0-9a-f]{64}$/, 'Paste the full code from the email')
    .required('Reset code is required'),
  password: Yup.string()
    .min(8, 'Min 8 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/, 'Must contain letters and numbers')
    .required('Password is required'),
});

function ResetPassword({ navigation, resetPassword, showHUD, hideHUD, showToast }) {
  const submit = async (values) => {
    showHUD();
    try {
      await resetPassword({ token: values.token.trim(), password: values.password });
      showToast({ message: 'Password changed. Please sign in.', type: 'success' });
      navigation.navigate('Login');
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
        <Text style={styles.title}>New password.</Text>
        <Text style={styles.subtitle}>Paste the reset code from the email and choose a new password.</Text>

        <Formik initialValues={{ token: '', password: '' }} validationSchema={schema} onSubmit={submit}>
          {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
            <View>
              <TextField
                label="Reset code"
                value={values.token}
                onChangeText={handleChange('token')}
                onBlur={handleBlur('token')}
                placeholder="Code from the email"
                error={touched.token && errors.token}
              />
              <TextField
                label="New password"
                value={values.password}
                onChangeText={handleChange('password')}
                onBlur={handleBlur('password')}
                placeholder="Letters and numbers, 8+"
                password
                error={touched.password && errors.password}
              />
              <Button label="Change Password" onPress={handleSubmit} loading={isSubmitting} size="lg" />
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
});

let enhancer = connect(null, {
  resetPassword,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(ResetPassword);
