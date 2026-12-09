import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
import { wp } from '@utils/utilities';
import { Header } from '@components/common';

// DRAFT TEXT. It describes what this app does today and has not been reviewed by a lawyer.
// Fill in SUPPORT_EMAIL and have the text checked before any public release.
const SUPPORT_EMAIL = '';

const SECTIONS = {
  help: {
    title: 'Help & Support',
    blocks: [
      ['Orders', 'You can follow an order under Profile → My Orders. An order can be cancelled there while it is pending or confirmed.'],
      ['Password', 'Use "Forgot password?" on the sign-in screen. We email you a reset code to enter in the app.'],
      ['Delete your account', 'Profile → Delete Account removes your profile, cart, wishlist and reviews.'],
      ['Contact', SUPPORT_EMAIL || 'A support address has not been set up yet.'],
    ],
  },
  legal: {
    title: 'Terms & Privacy',
    blocks: [
      ['Draft', 'This text is a draft and has not had legal review.'],
      ['What we store', 'Your name, email address and a hashed password; your cart and wishlist; your orders with the delivery address you enter; reviews you write.'],
      ['What we do not store', 'Card numbers are never stored by this app or its server.'],
      ['Why', 'To sign you in, take and deliver orders, and show your order history.'],
      ['Who sees it', 'Shop staff can see orders and the name and email on them. We do not sell personal data.'],
      ['Deleting your data', 'Deleting your account removes your profile, cart, wishlist and reviews. Orders are kept without your account as sales records.'],
      ['Terms', 'Prices and availability can change. An order is accepted when it is confirmed. You can cancel an order before it is processed.'],
      ['Contact', SUPPORT_EMAIL || 'A contact address has not been set up yet.'],
    ],
  },
};

function Legal({ navigation, route }) {
  const section = SECTIONS[route?.params?.section] ?? SECTIONS.legal;
  return (
    <View style={styles.container}>
      <Header title={section.title} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: wp(5), paddingBottom: wp(16) }}>
        {section.blocks.map(([heading, body]) => (
          <View key={heading} style={styles.block}>
            <Text style={styles.heading}>{heading}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  block: {
    marginBottom: wp(5),
  },
  heading: {
    color: colors.text,
    fontSize: wp(4),
    fontWeight: Bold,
    marginBottom: wp(1.5),
  },
  body: {
    color: colors.textSecondary,
    fontSize: wp(3.6),
    fontWeight: Regular,
    lineHeight: wp(5.4),
  },
});

export default Legal;
