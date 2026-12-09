import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { connect } from 'react-redux';
import colors from '@colors';
import { Black, Bold, ExtraBold, SemiBold, Regular } from '@fonts';
import { wp, currency } from '@utils/utilities';
import { PAYMENT_METHODS } from '@config/constant';
import { effectivePrice, cartSubtotal, computeTotals } from '@utils/pricing';
import { Button, TextField, Header } from '@components/common';
import { createOrder } from '@store/Orders/actions';
import { loadCart } from '@store/Cart/actions';
import { showToast } from '@store/Common/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { errorMessage } from '@library/api';

const schema = Yup.object({
  fullName: Yup.string().min(2, 'Name required').required('Name required'),
  phone: Yup.string(),
  line1: Yup.string().min(5, 'Street required').required('Street required'),
  line2: Yup.string(),
  city: Yup.string().required('City required'),
  state: Yup.string().required('State required'),
  country: Yup.string(),
  postalCode: Yup.string().min(3, 'Postal code required').required('Postal code required'),
});

const STEPS = ['Shipping', 'Payment', 'Review'];

function Checkout({ navigation, items, couponCode, couponDiscount, user, createOrder, loadCart, showToast, showHUD, hideHUD }) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [payment, setPayment] = useState(PAYMENT_METHODS.find((m) => m.enabled)?.id ?? 'cod');
  const [placing, setPlacing] = useState(false);
  const [address, setAddress] = useState(null);

  const { subtotal, discount, shipping, tax, total } = computeTotals(cartSubtotal(items || []), couponDiscount || 0);

  const placeOrder = async () => {
    // A second tap while the first request is running would place two orders.
    if (!address || placing) return;
    const shippingAddress = {
      fullName: address.fullName,
      line1: address.line1,
      city: address.city,
      state: address.state,
      country: address.country || 'US',
      postalCode: address.postalCode,
      ...(address.line2 && { line2: address.line2 }),
      ...(address.phone && { phone: address.phone }),
    };

    const payload = {
      shippingAddress,
      paymentMethod: payment,
      ...(couponCode && { couponCode }),
    };

    setPlacing(true);
    showHUD();
    try {
      const result = await createOrder(payload);
      const order = result?.order ?? result;
      // The server emptied the cart; reload it so the badge and cart screen agree.
      await loadCart().catch(() => {});
      navigation.replace('OrderSuccess', {
        orderNumber: order?.orderNumber,
        total: order?.totalAmount,
      });
    } catch (e) {
      showToast({ message: errorMessage(e), type: 'error' });
    } finally {
      hideHUD();
      setPlacing(false);
    }
  };

  const StepIndicator = () => (
    <View style={styles.steps}>
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <View style={[styles.stepDot, i <= step && { backgroundColor: colors.text, borderColor: colors.text }]}>
            {i < step ? <Ionicons name="checkmark" size={12} color={colors.background} /> : (
              <Text style={[styles.stepNum, i <= step && { color: colors.background }]}>{i + 1}</Text>
            )}
          </View>
          {i < STEPS.length - 1 ? <View style={[styles.stepLine, i < step && { backgroundColor: colors.text }]} /> : null}
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header
        title={STEPS[step]}
        onBack={() => (step === 0 ? navigation.goBack() : setStep(step - 1))}
        right={<StepIndicator />}
      />
      <ScrollView contentContainerStyle={{ padding: wp(5), paddingBottom: wp(30) }} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <Formik
            initialValues={{
              fullName: user?.name ?? '',
              phone: user?.phone ?? '',
              line1: '',
              line2: '',
              city: '',
              state: '',
              country: 'US',
              postalCode: '',
            }}
            validationSchema={schema}
            onSubmit={(values) => {
              setAddress(values);
              setStep(1);
            }}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit }) => (
              <View>
                <Text style={styles.sectionLabel}>SHIPPING ADDRESS</Text>
                <TextField label="Full Name" value={values.fullName} onChangeText={handleChange('fullName')} onBlur={handleBlur('fullName')} error={touched.fullName && errors.fullName} autoCapitalize="words" />
                <TextField label="Phone (optional)" value={values.phone} onChangeText={handleChange('phone')} onBlur={handleBlur('phone')} keyboardType="phone-pad" />
                <TextField label="Street Address" value={values.line1} onChangeText={handleChange('line1')} onBlur={handleBlur('line1')} error={touched.line1 && errors.line1} />
                <TextField label="Apt / Suite (optional)" value={values.line2} onChangeText={handleChange('line2')} onBlur={handleBlur('line2')} />
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: wp(2) }}>
                    <TextField label="City" value={values.city} onChangeText={handleChange('city')} onBlur={handleBlur('city')} error={touched.city && errors.city} autoCapitalize="words" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField label="State" value={values.state} onChangeText={handleChange('state')} onBlur={handleBlur('state')} error={touched.state && errors.state} autoCapitalize="characters" />
                  </View>
                </View>
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: wp(2) }}>
                    <TextField label="Postal Code" value={values.postalCode} onChangeText={handleChange('postalCode')} onBlur={handleBlur('postalCode')} keyboardType="numeric" error={touched.postalCode && errors.postalCode} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField label="Country" value={values.country} onChangeText={handleChange('country')} onBlur={handleBlur('country')} autoCapitalize="characters" />
                  </View>
                </View>
                <Button label="Continue" onPress={handleSubmit} size="lg" />
              </View>
            )}
          </Formik>
        ) : null}

        {step === 1 ? (
          <View>
            <Text style={styles.sectionLabel}>PAYMENT METHOD</Text>
            {PAYMENT_METHODS.map((m) => {
              const enabled = m.enabled;
              return (
              <TouchableOpacity
                key={m.id}
                disabled={!enabled}
                onPress={() => setPayment(m.id)}
                style={[styles.payOption, payment === m.id && { borderColor: colors.text, backgroundColor: colors.surface }, !enabled && { opacity: 0.45 }]}
              >
                <Ionicons name={m.icon as keyof typeof Ionicons.glyphMap} size={22} color={enabled ? colors.text : colors.textTertiary} />
                <Text style={styles.payLabel}>{m.label}{enabled ? '' : ' · coming soon'}</Text>
                <View style={[styles.radio, payment === m.id && { borderColor: colors.text }]}>
                  {payment === m.id ? <View style={styles.radioInner} /> : null}
                </View>
              </TouchableOpacity>
              );
            })}
            <Button label="Continue" onPress={() => setStep(2)} size="lg" style={{ marginTop: wp(4) }} />
          </View>
        ) : null}

        {step === 2 ? (
          <View>
            <Text style={styles.sectionLabel}>ORDER SUMMARY</Text>
            {(items || []).slice(0, 4).map((it) => (
              <View key={it._id} style={styles.reviewItem}>
                <Text style={{ color: colors.text, flex: 1 }} numberOfLines={1}>{it.product?.title}</Text>
                <Text style={{ color: colors.textSecondary }}>x{it.quantity}</Text>
                <Text style={styles.reviewItemPrice}>{currency(effectivePrice(it.product) * it.quantity)}</Text>
              </View>
            ))}
            {items?.length > 4 ? <Text style={styles.more}>+{items.length - 4} more items</Text> : null}
            <View style={styles.totalBox}>
              <SummaryRow label="Subtotal" value={currency(subtotal)} />
              {discount > 0 ? <SummaryRow label="Discount" value={`-${currency(discount)}`} positive /> : null}
              <SummaryRow label="Shipping" value={shipping === 0 ? 'FREE' : currency(shipping)} />
              <SummaryRow label="Tax" value={currency(tax)} />
              <View style={styles.grandRow}>
                <Text style={styles.grandLabel}>Total</Text>
                <Text style={styles.grandVal}>{currency(total)}</Text>
              </View>
            </View>
            <Button label={`Place Order · ${currency(total)}`} onPress={placeOrder} loading={placing} disabled={placing} size="lg" style={{ marginTop: wp(4) }} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({ label, value, positive = false }) {
  return (
    <View style={styles.sRow}>
      <Text style={styles.sLabel}>{label}</Text>
      <Text style={[styles.sVal, positive && { color: colors.success }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: wp(6),
    height: wp(6),
    borderRadius: wp(3),
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: wp(2.8),
    color: colors.textTertiary,
    fontWeight: Bold,
  },
  stepLine: {
    width: wp(4),
    height: 1,
    marginHorizontal: 4,
    backgroundColor: colors.border,
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: wp(2.8),
    fontWeight: Bold,
    letterSpacing: 2,
    marginBottom: wp(4),
  },
  row: {
    flexDirection: 'row',
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    padding: wp(4),
    borderRadius: wp(3),
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: wp(2.5),
  },
  payLabel: {
    flex: 1,
    color: colors.text,
    fontSize: wp(3.8),
    fontWeight: SemiBold,
  },
  radio: {
    width: wp(5),
    height: wp(5),
    borderRadius: wp(2.5),
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: wp(2.5),
    height: wp(2.5),
    borderRadius: wp(1.25),
    backgroundColor: colors.text,
  },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    paddingVertical: wp(2.5),
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  reviewItemPrice: {
    color: colors.text,
    fontWeight: Bold,
    minWidth: wp(15),
    textAlign: 'right',
  },
  more: {
    color: colors.textSecondary,
    fontSize: wp(3.2),
    marginVertical: wp(2),
    fontWeight: Regular,
  },
  totalBox: {
    backgroundColor: colors.card,
    borderRadius: wp(4),
    padding: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: wp(4),
  },
  sRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: wp(2),
  },
  sLabel: {
    color: colors.textSecondary,
    fontSize: wp(3.5),
    fontWeight: Regular,
  },
  sVal: {
    color: colors.text,
    fontSize: wp(3.5),
    fontWeight: SemiBold,
  },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: wp(3),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: wp(2),
  },
  grandLabel: {
    color: colors.text,
    fontSize: wp(4.5),
    fontWeight: ExtraBold,
  },
  grandVal: {
    color: colors.text,
    fontSize: wp(5.5),
    fontWeight: Black,
  },
});

let connectState = (state) => ({
  items: state.Cart.cart.get('items'),
  couponCode: state.Cart.cart.get('couponCode'),
  couponDiscount: state.Cart.cart.get('couponDiscount'),
  user: state.Auth.auth.get('user'),
});

let enhancer = connect(connectState, {
  createOrder,
  loadCart,
  showToast,
  showHUD,
  hideHUD,
});

export default enhancer(Checkout);
