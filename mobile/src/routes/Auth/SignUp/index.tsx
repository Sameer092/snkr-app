import React from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Regular, Bold } from '@fonts';
import { wp } from '@utils/utilities';
import { Button, TextField, Header } from '@components/common';
import { signUp } from '@store/Auth/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

const schema = Yup.object({
  name: Yup.string().min(2, 'Name too short').required('Name is required'),
  email: Yup.string().email('Enter a valid email').required('Email is required'),
  password: Yup.string()
    .min(8, 'Min 8 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/, 'Must contain letters and numbers')
    .required('Password is required'),
});

function SignUp({ navigation, signUp, showHUD, hideHUD, showToast }) {
  const submit = async (values) => {
    showHUD();
    try {
      await signUp(values);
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
        <Text style={styles.title}>Create account.</Text>
        <Text style={styles.subtitle}>Join thousands of sneaker enthusiasts.</Text>

        <Formik initialValues={{ name: '', email: '', password: '' }} validationSchema={schema} onSubmit={submit}>
          {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
            <View>
              <TextField
                label="Full Name"
                value={values.name}
                onChangeText={handleChange('name')}
                onBlur={handleBlur('name')}
                placeholder="Your name"
                autoCapitalize="words"
                error={touched.name && errors.name}
              />
              <TextField
                label="Email"
                value={values.email}
                onChangeText={handleChange('email')}
                onBlur={handleBlur('email')}
                placeholder="you@example.com"
                keyboardType="email-address"
                error={touched.email && errors.email}
              />
              <TextField
                label="Password"
                value={values.password}
                onChangeText={handleChange('password')}
                onBlur={handleBlur('password')}
                placeholder="Letters and numbers, 8+"
                password
                error={touched.password && errors.password}
              />
              <Button label="Create Account" onPress={handleSubmit} loading={isSubmitting} size="lg" />
            </View>
          )}
        </Formik>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Sign in</Text>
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
  signUp,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(SignUp);
