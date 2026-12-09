import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import { Button, TextField, Header } from '@components/common';
import { deleteAccount } from '@store/Auth/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { showToast } from '@store/Common/actions';
import { errorMessage } from '@library/api';

function DeleteAccount({ navigation, user, deleteAccount, showHUD, hideHUD, showToast }) {
  const [password, setPassword] = useState('');
  // Accounts created with Google have no password to confirm with.
  const needsPassword = user?.authProvider !== 'google';

  const remove = async () => {
    showHUD();
    try {
      await deleteAccount(needsPassword ? { password } : {});
      showToast({ message: 'Your account was deleted', type: 'success' });
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    } finally {
      hideHUD();
    }
  };

  const confirm = () => {
    Alert.alert('Delete account?', 'This cannot be undone.', [
      { text: 'Keep Account', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Delete Account" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Delete your account.</Text>
        <Text style={styles.text}>
          Your profile, cart, wishlist and reviews are removed for good. Past orders are kept
          without your account, because the shop must keep sales records.
        </Text>

        {needsPassword ? (
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password to confirm"
            password
          />
        ) : null}

        <Button
          label="Delete My Account"
          variant="danger"
          size="lg"
          onPress={confirm}
          disabled={needsPassword && !password}
        />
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
    fontSize: wp(7),
    fontWeight: Black,
    color: colors.text,
    letterSpacing: -0.5,
  },
  text: {
    fontSize: wp(3.8),
    fontWeight: Regular,
    color: colors.textSecondary,
    marginTop: wp(3),
    marginBottom: wp(8),
    lineHeight: wp(5.5),
  },
});

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, {
  deleteAccount,
  showHUD,
  hideHUD,
  showToast,
});

export default enhancer(DeleteAccount);
