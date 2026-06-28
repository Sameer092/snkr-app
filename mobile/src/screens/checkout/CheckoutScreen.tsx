import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';

import { useGetCartQuery, useCreateOrderMutation } from '../../redux/api/apiSlice';
import { useAppDispatch, useAppSelector } from '../../redux/store';
import { showToast } from '../../redux/slices/uiSlice';
import { FormInput } from '../../components/forms/FormInput';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { SCREEN_NAMES } from '../../constants';

const addressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().optional(),
  line1: z.string().min(5, 'Street address required'),
  line2: z.string().optional(),
  city: z.string().min(1, 'City required'),
  state: z.string().min(1, 'State required'),
  country: z.string().default('US'),
  postalCode: z.string().min(3, 'Postal code required'),
});

type AddressForm = z.infer<typeof addressSchema>;

const PAYMENT_METHODS: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'stripe', label: 'Credit / Debit Card', icon: 'card-outline' },
  { id: 'apple_pay', label: 'Apple Pay', icon: 'logo-apple' },
  { id: 'google_pay', label: 'Google Pay', icon: 'logo-google' },
  { id: 'cod', label: 'Cash on Delivery', icon: 'cash-outline' },
];

const STEPS = ['Shipping', 'Payment', 'Review'];

export default function CheckoutScreen({ navigation }: any) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const [step, setStep] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const { data: cartData } = useGetCartQuery();
  const user = useAppSelector((s) => s.auth.user);

  const cart = cartData?.data?.cart;
  const items = cart?.items?.filter((i: any) => !i.savedForLater) ?? [];

  const { control, handleSubmit, getValues, formState: { errors } } = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: user?.name ?? '',
      phone: user?.phone ?? '',
      country: 'US',
    },
  });

  const subtotal = items.reduce((acc: number, item: any) => {
    const price = item.product.salePrice ?? item.product.price;
    return acc + price * item.quantity;
  }, 0);
  const shipping = subtotal >= 100 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const discount = cart?.couponDiscount ?? 0;
  const total = subtotal + shipping + tax - discount;

  const handlePlaceOrder = async () => {
    const address = getValues();
    try {
      // Only send fields the backend schema allows; never send null
      const { fullName, line1, line2, city, state, country, postalCode, phone } = address;
      const shippingAddress: any = {
        fullName,
        line1,
        city,
        state,
        country: country || 'US',
        postalCode,
      };
      if (line2) shippingAddress.line2 = line2;
      if (phone) shippingAddress.phone = phone;

      const payload: any = { shippingAddress, paymentMethod };
      if (cart?.couponCode) payload.couponCode = cart.couponCode;

      const result = await createOrder(payload).unwrap();

      navigation.replace(SCREEN_NAMES.ORDER_SUCCESS, {
        orderNumber: result.data?.order?.orderNumber,
        total: result.data?.order?.totalAmount,
      });
    } catch (err: any) {
      const firstFieldError = err?.data?.errors?.[0];
      const message = firstFieldError
        ? `${firstFieldError.field}: ${firstFieldError.message}`
        : err?.data?.message || 'Order failed. Try again.';
      dispatch(showToast({ message, type: 'error' }));
    }
  };

  const StepIndicator = () => (
    <View style={styles.stepIndicator}>
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <TouchableOpacity onPress={() => i < step && setStep(i)}>
            <View style={[
              styles.stepDot,
              { backgroundColor: i <= step ? theme.colors.text : theme.colors.surface, borderColor: theme.colors.border },
            ]}>
              {i < step ? (
                <Ionicons name="checkmark" size={14} color={theme.colors.background} />
              ) : (
                <Text style={[styles.stepNum, { color: i <= step ? theme.colors.background : theme.colors.textTertiary }]}>
                  {i + 1}
                </Text>
              )}
            </View>
          </TouchableOpacity>
          {i < STEPS.length - 1 && (
            <View style={[styles.stepLine, { backgroundColor: i < step ? theme.colors.text : theme.colors.border }]} />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: theme.colors.border }]}>
        <TouchableOpacity onPress={() => step === 0 ? navigation.goBack() : setStep(step - 1)}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>{STEPS[step]}</Text>
        <StepIndicator />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && (
          <Animated.View entering={FadeInRight.springify()}>
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>SHIPPING ADDRESS</Text>

            <Controller control={control} name="fullName" render={({ field: { onChange, onBlur, value } }) => (
              <FormInput label="Full Name" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.fullName?.message} />
            )} />
            <Controller control={control} name="phone" render={({ field: { onChange, onBlur, value } }) => (
              <FormInput label="Phone (optional)" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" />
            )} />
            <Controller control={control} name="line1" render={({ field: { onChange, onBlur, value } }) => (
              <FormInput label="Street Address" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.line1?.message} />
            )} />
            <Controller control={control} name="line2" render={({ field: { onChange, onBlur, value } }) => (
              <FormInput label="Apt / Suite (optional)" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Controller control={control} name="city" render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput label="City" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.city?.message} />
                )} />
              </View>
              <View style={{ flex: 1 }}>
                <Controller control={control} name="state" render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput label="State" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.state?.message} />
                )} />
              </View>
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Controller control={control} name="postalCode" render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput label="Postal Code" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="numeric" error={errors.postalCode?.message} />
                )} />
              </View>
              <View style={{ flex: 1 }}>
                <Controller control={control} name="country" render={({ field: { onChange, onBlur, value } }) => (
                  <FormInput label="Country" value={value} onChangeText={onChange} onBlur={onBlur} />
                )} />
              </View>
            </View>
          </Animated.View>
        )}

        {step === 1 && (
          <Animated.View entering={FadeInRight.springify()}>
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>PAYMENT METHOD</Text>
            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity
                key={method.id}
                onPress={() => setPaymentMethod(method.id)}
                style={[
                  styles.paymentOption,
                  {
                    backgroundColor: paymentMethod === method.id ? theme.colors.surface : theme.colors.card,
                    borderColor: paymentMethod === method.id ? theme.colors.text : theme.colors.border,
                  },
                ]}
              >
                <Ionicons name={method.icon} size={24} color={theme.colors.text} />
                <Text style={[styles.paymentLabel, { color: theme.colors.text }]}>{method.label}</Text>
                <View style={[styles.radioOuter, { borderColor: paymentMethod === method.id ? theme.colors.text : theme.colors.border }]}>
                  {paymentMethod === method.id && (
                    <View style={[styles.radioInner, { backgroundColor: theme.colors.text }]} />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </Animated.View>
        )}

        {step === 2 && (
          <Animated.View entering={FadeInRight.springify()}>
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>ORDER SUMMARY</Text>
            {items.slice(0, 3).map((item: any) => (
              <View key={item._id} style={[styles.reviewItem, { borderBottomColor: theme.colors.border }]}>
                <Text style={[{ color: theme.colors.text, flex: 1 }]} numberOfLines={1}>{item.product.title}</Text>
                <Text style={{ color: theme.colors.textSecondary }}>×{item.quantity}</Text>
                <Text style={[styles.reviewItemPrice, { color: theme.colors.text }]}>
                  ${((item.product.salePrice ?? item.product.price) * item.quantity).toFixed(0)}
                </Text>
              </View>
            ))}
            {items.length > 3 && (
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginVertical: 8 }}>
                +{items.length - 3} more items
              </Text>
            )}

            <View style={[styles.totalBox, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
              {[
                ['Subtotal', `$${subtotal.toFixed(2)}`],
                ...(discount > 0 ? [['Discount', `-$${discount.toFixed(2)}`]] : []),
                ['Shipping', shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`],
                ['Tax', `$${tax.toFixed(2)}`],
              ].map(([label, value]) => (
                <View key={label} style={styles.totalRow}>
                  <Text style={{ color: theme.colors.textSecondary }}>{label}</Text>
                  <Text style={{ color: theme.colors.text, fontWeight: '600' }}>{value}</Text>
                </View>
              ))}
              <View style={[styles.grandTotal, { borderTopColor: theme.colors.border }]}>
                <Text style={[styles.grandTotalLabel, { color: theme.colors.text }]}>Total</Text>
                <Text style={[styles.grandTotalValue, { color: theme.colors.text }]}>${total.toFixed(2)}</Text>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16, backgroundColor: theme.colors.background, borderTopColor: theme.colors.border }]}>
        {step < 2 ? (
          <PrimaryButton
            title="Continue →"
            onPress={() => {
              if (step === 0) {
                handleSubmit(() => setStep(1))();
              } else {
                setStep(2);
              }
            }}
            size="lg"
          />
        ) : (
          <PrimaryButton
            title={`Place Order · $${total.toFixed(2)}`}
            onPress={handlePlaceOrder}
            loading={isLoading}
            size="lg"
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1 },
  stepIndicator: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  stepNum: { fontSize: 12, fontWeight: '700' },
  stepLine: { width: 20, height: 1, marginHorizontal: 4 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 16, textTransform: 'uppercase' },
  row: { flexDirection: 'row' },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  paymentLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  reviewItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 0.5 },
  reviewItemPrice: { fontWeight: '700', minWidth: 50, textAlign: 'right' },
  totalBox: { borderRadius: 16, padding: 16, borderWidth: 0.5, marginTop: 16 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  grandTotal: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, marginTop: 4 },
  grandTotalLabel: { fontSize: 18, fontWeight: '800' },
  grandTotalValue: { fontSize: 22, fontWeight: '900' },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 0.5 },
});
