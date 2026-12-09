import { TAX_RATE, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING } from '../config/constant';

// These mirror backend/src/utils/money.js. The server decides what is charged; the app
// uses the same rules so the total on screen matches the order that comes back.

type Priced = { price?: number; salePrice?: number | null; saleEndsAt?: string | Date | null };

const round2 = (n: number) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const isOnSale = (product: Priced | null | undefined, now: Date = new Date()) => {
  if (!product) return false;
  const { price = 0, salePrice, saleEndsAt } = product;
  return (
    typeof salePrice === 'number' && salePrice > 0 && salePrice < price &&
    (!saleEndsAt || new Date(saleEndsAt) > now)
  );
};

const effectivePrice = (product: Priced | null | undefined, now: Date = new Date()) =>
  isOnSale(product, now) ? (product!.salePrice as number) : product?.price ?? 0;

const discountPercent = (product: Priced | null | undefined, now: Date = new Date()) =>
  isOnSale(product, now) ? Math.round(((product!.price! - product!.salePrice!) / product!.price!) * 100) : 0;

const cartSubtotal = (items: Array<{ product?: Priced; quantity: number; savedForLater?: boolean }> = []) =>
  round2(
    items
      .filter((it) => !it.savedForLater)
      .reduce((acc, it) => acc + round2(effectivePrice(it.product) * it.quantity), 0),
  );

const computeTotals = (subtotal: number, discount = 0) => {
  const sub = round2(subtotal);
  const discountAmount = round2(Math.min(Math.max(discount, 0), sub));
  const shipping = sub >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
  const tax = round2((sub - discountAmount) * TAX_RATE);
  const total = round2(sub - discountAmount + shipping + tax);
  return { subtotal: sub, discount: discountAmount, shipping, tax, total };
};

export { round2, isOnSale, effectivePrice, discountPercent, cartSubtotal, computeTotals };
