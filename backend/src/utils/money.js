// Money helpers. Amounts are dollars with two decimals; every computed amount is rounded
// to cents so totals never look like 112.58999999999999.

export const TAX_RATE = 0.08;
export const SHIPPING_THRESHOLD = 100;
export const SHIPPING_COST = 9.99;

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// The sale price applies only while the sale is running.
export const effectivePrice = (product, now = new Date()) => {
  const { price, salePrice, saleEndsAt } = product;
  const onSale =
    typeof salePrice === 'number' && salePrice > 0 && salePrice < price &&
    (!saleEndsAt || new Date(saleEndsAt) > now);
  return onSale ? salePrice : price;
};

// One place that turns a subtotal and a discount into the amounts stored on an order.
export const computeTotals = (subtotal, discount = 0) => {
  const sub = round2(subtotal);
  const discountAmount = round2(Math.min(Math.max(discount, 0), sub));
  const shippingCost = sub >= SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
  const taxAmount = round2((sub - discountAmount) * TAX_RATE);
  const totalAmount = round2(sub - discountAmount + shippingCost + taxAmount);
  return { subtotal: sub, discountAmount, shippingCost, taxAmount, totalAmount };
};
