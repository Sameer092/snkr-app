import { Order } from './orders.model.js';
import { Product } from '../products/products.model.js';
import { Coupon } from '../coupons/coupons.model.js';
import { stripeService } from '../../lib/stripe.js';
import { logger } from '../../utils/logger.js';

// Takes stock for one line only if enough is left. The condition and the decrement are one
// database operation, so two buyers cannot both get the last pair.
export const reserveStock = async (item) => {
  const res = await Product.updateOne(
    { _id: item.product, isActive: true, variants: { $elemMatch: { size: item.size, stock: { $gte: item.quantity } } } },
    { $inc: { 'variants.$.stock': -item.quantity, totalStock: -item.quantity, soldCount: item.quantity } },
  );
  return res.modifiedCount === 1;
};

export const releaseStock = async (items) => {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.product, 'variants.size': item.size },
      { $inc: { 'variants.$.stock': item.quantity, totalStock: item.quantity, soldCount: -item.quantity } },
    );
  }
};

// Counts one use of a coupon, but only while uses are left. Checked and incremented in one
// operation so the last use cannot be taken twice.
export const claimCoupon = async (coupon, userId) => {
  const res = await Coupon.updateOne(
    {
      _id: coupon._id,
      isActive: true,
      $or: [{ usageLimit: null }, { usageLimit: { $exists: false } }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
    },
    { $inc: { usedCount: 1 }, $push: { usedBy: userId } },
  );
  return res.modifiedCount === 1;
};

export const releaseCoupon = async (coupon, userId) => {
  const fresh = await Coupon.findById(coupon._id);
  if (!fresh) return;
  const i = fresh.usedBy.findIndex((id) => id.toString() === userId.toString());
  if (i > -1) fresh.usedBy.splice(i, 1);
  fresh.usedCount = Math.max(0, fresh.usedCount - 1);
  await fresh.save();
};

const CANCELLABLE = {
  customer: ['pending', 'confirmed'],
  staff: ['pending', 'confirmed', 'processing'],
  payment_failed: ['pending'],
};

// Cancels an order once. The status check is part of the update, so a double tap or a
// webhook racing with the customer cannot put the stock back twice.
export const cancelOrderAndRestock = async (filter, { by, reason, description }) => {
  const order = await Order.findOneAndUpdate(
    { ...filter, orderStatus: { $in: CANCELLABLE[by] } },
    {
      $set: { orderStatus: 'cancelled', cancelledAt: new Date(), cancelReason: reason },
      $push: { trackingEvents: { status: 'cancelled', description: description || 'Order cancelled', timestamp: new Date() } },
    },
    { new: true },
  );
  if (!order) return null;

  await releaseStock(order.items);
  await refundIfPaid(order);
  return order;
};

export const refundIfPaid = async (order) => {
  if (order.paymentStatus !== 'paid') return order;
  if (order.stripeChargeId) await stripeService.createRefund(order.stripeChargeId);
  order.paymentStatus = 'refunded';
  order.refundAmount = order.totalAmount;
  await order.save();
  return order;
};

// Applies a verified Stripe event to the matching order.
export const handleStripeEvent = async (event) => {
  const pi = event?.data?.object;
  if (!pi?.id) return;

  if (event.type === 'payment_intent.succeeded') {
    const order = await Order.findOne({ stripePaymentIntentId: pi.id });
    if (!order || order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') return;

    order.paymentStatus = 'paid';
    order.stripeChargeId = pi.latest_charge;
    if (order.orderStatus === 'pending') {
      order.orderStatus = 'confirmed';
      order.trackingEvents.push({ status: 'confirmed', description: 'Payment received', timestamp: new Date() });
      await order.save();
    } else if (order.orderStatus === 'cancelled') {
      // Paid after the order was cancelled: give the money back instead of reviving the order.
      await order.save();
      await refundIfPaid(order).catch((err) => logger.error(`Refund failed for ${order.orderNumber}: ${err.message}`));
    } else {
      await order.save();
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const order = await Order.findOneAndUpdate(
      { stripePaymentIntentId: pi.id, paymentStatus: { $in: ['pending', 'processing'] } },
      { paymentStatus: 'failed' },
      { new: true },
    );
    // Free the reserved pairs so a failed card does not keep them off the shelf.
    if (order) {
      await cancelOrderAndRestock({ _id: order._id }, { by: 'payment_failed', reason: 'Payment failed', description: 'Payment failed' });
    }
  }
};
