import mongoose from 'mongoose';
import { Order } from './orders.model.js';
import {
  reserveStock, releaseStock, claimCoupon, releaseCoupon,
  cancelOrderAndRestock, refundIfPaid, handleStripeEvent,
} from './orders.service.js';
import { Cart } from '../cart/cart.model.js';
import { Coupon } from '../coupons/coupons.model.js';
import { stripeService } from '../../lib/stripe.js';
import { notificationService, notifyUser } from '../../lib/notifications.js';
import { emailService } from '../../lib/email.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { NotFoundError, ApiError, ForbiddenError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logger } from '../../utils/logger.js';
import { emitOrderUpdate } from '../../sockets/orderSocket.js';
import { effectivePrice, round2, computeTotals } from '../../utils/money.js';

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, couponCode } = req.body;

  // Fail before touching stock when the card flow cannot work at all.
  if (paymentMethod === 'stripe' && !stripeService.isConfigured()) {
    throw new ApiError(503, 'Card payments are not configured');
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: 'items.product',
    select: 'title images price salePrice saleEndsAt variants isActive',
  });

  const activeItems = (cart?.items ?? []).filter((i) => !i.savedForLater);
  if (!activeItems.length) throw new ApiError(400, 'Cart is empty');

  // Everything taken below is recorded here so a failure half-way can put it back.
  // (A standalone MongoDB has no transactions, so the undo is explicit.)
  const reserved = [];
  let claimedCoupon = null;
  let paymentIntent;
  let order;

  try {
    for (const item of activeItems) {
      const product = item.product;
      if (!product || !product.isActive) {
        throw new ApiError(400, `${product?.title ?? 'A product in your cart'} is no longer available`);
      }
      const variant = product.variants.find((v) => v.size === item.size);
      const unitPrice = effectivePrice(product);
      const line = {
        product: product._id,
        title: product.title,
        image: product.images[0]?.url,
        size: item.size,
        colorway: item.colorway,
        sku: variant?.sku,
        quantity: item.quantity,
        unitPrice,
        totalPrice: round2(unitPrice * item.quantity),
      };
      if (!variant || !(await reserveStock(line))) {
        throw new ApiError(400, `Insufficient stock for ${product.title} (${item.size})`);
      }
      reserved.push(line);
    }

    const subtotal = reserved.reduce((acc, i) => acc + i.totalPrice, 0);

    let discount = 0;
    const code = (couponCode || cart.couponCode)?.toUpperCase();
    if (code) {
      const coupon = await Coupon.findOne({ code });
      const validity = coupon?.isValid(subtotal, req.user._id);
      if (validity?.valid && (await claimCoupon(coupon, req.user._id))) {
        discount = coupon.calculateDiscount(subtotal);
        claimedCoupon = coupon;
      } else if (couponCode) {
        // The buyer asked for this code just now; charging full price silently would surprise them.
        throw new ApiError(400, (validity?.valid ? null : validity?.message) ?? 'Coupon is no longer available');
      }
    }

    const totals = computeTotals(subtotal, discount);
    const orderId = new mongoose.Types.ObjectId();

    if (paymentMethod === 'stripe') {
      paymentIntent = await stripeService.createPaymentIntent(
        totals.totalAmount,
        'usd',
        req.user.stripeCustomerId,
        { orderId: orderId.toString(), userId: req.user._id.toString() },
      );
    }

    order = await Order.create({
      _id: orderId,
      user: req.user._id,
      items: reserved,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'processing',
      stripePaymentIntentId: paymentIntent?.id,
      ...totals,
      couponCode: claimedCoupon?.code,
      trackingEvents: [{ status: 'pending', description: 'Order placed', timestamp: new Date() }],
    });
  } catch (err) {
    await releaseStock(reserved).catch((e) => logger.error(`Stock release failed: ${e.message}`));
    if (claimedCoupon) {
      await releaseCoupon(claimedCoupon, req.user._id).catch((e) => logger.error(`Coupon release failed: ${e.message}`));
    }
    throw err;
  }

  cart.items = cart.items.filter((i) => i.savedForLater);
  cart.couponCode = null;
  cart.couponDiscount = 0;
  await cart.save();

  // The order exists now; a failed push or email must not turn the response into an error.
  await notifyUser(req.user._id, 'orderUpdates', withOrder(notificationService.templates.orderConfirmed(order.orderNumber), order));
  await emailService.sendOrderConfirmation(req.user.email, order.orderNumber, order.items, order.totalAmount);

  ApiResponse.created(res, { order, clientSecret: paymentIntent?.client_secret }, 'Order created successfully');
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  ApiResponse.paginated(res, orders, {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new NotFoundError('Order not found');

  const isStaff = ['admin', 'super_admin'].includes(req.user.role);
  // order.user is null when the buyer has deleted their account.
  if (order.user?._id.toString() !== req.user._id.toString() && !isStaff) {
    throw new ForbiddenError();
  }

  ApiResponse.success(res, { order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, user: req.user._id };
  const order = await cancelOrderAndRestock(filter, { by: 'customer', reason: req.body.reason });

  if (!order) {
    if (!(await Order.exists(filter))) throw new NotFoundError('Order not found');
    throw new ApiError(400, 'Order cannot be cancelled at this stage');
  }

  ApiResponse.success(res, { order }, 'Order cancelled');
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const filter = status ? { orderStatus: status } : {};

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  ApiResponse.paginated(res, orders, { page, limit, total, pages: Math.ceil(total / limit) });
});

// Live update for anyone following the order. Sockets are optional, so this never throws.
const notifyOrder = (req, order) => {
  const io = req.app.get('io');
  const userId = order.user?._id ?? order.user;
  if (!io || !userId) return;
  emitOrderUpdate(io, userId.toString(), order._id.toString(), {
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
  });
  // Push for when the app is closed. Not awaited: the staff response does not wait for it.
  notifyUser(userId, 'orderUpdates', withOrder(notificationService.templates.orderStatus(order.orderNumber, order.orderStatus), order));
};

// The app opens the order when the notification is tapped, so it needs the id.
const withOrder = (payload, order) => ({ ...payload, data: { ...payload.data, orderId: order._id.toString() } });

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, carrier } = req.body;
  const order = await Order.findById(req.params.id).populate('user', 'email');
  if (!order) throw new NotFoundError('Order not found');

  const allowed = ALLOWED_TRANSITIONS[order.orderStatus] ?? [];
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Cannot move order from "${order.orderStatus}" to "${status}". Allowed: ${allowed.join(', ') || 'none'}.`);
  }

  if (status === 'cancelled') {
    // Same path as a customer cancel, so the stock goes back and a paid order is refunded.
    const cancelled = await cancelOrderAndRestock(
      { _id: order._id },
      { by: 'staff', reason: req.body.description || 'Cancelled by staff' },
    );
    if (!cancelled) throw new ApiError(409, 'Order status changed, please reload');
    notifyOrder(req, cancelled);
    return ApiResponse.success(res, { order: cancelled }, 'Order status updated');
  }

  order.orderStatus = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (carrier) order.carrier = carrier;
  if (status === 'delivered') {
    order.deliveredAt = new Date();
    // Cash on delivery is collected at the door.
    if (order.paymentMethod === 'cod') order.paymentStatus = 'paid';
  }

  order.trackingEvents.push({ status, description: req.body.description || status, timestamp: new Date() });
  await order.save();
  if (status === 'refunded') await refundIfPaid(order);
  notifyOrder(req, order);

  ApiResponse.success(res, { order }, 'Order status updated');
});

export const stripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripeService.verifyWebhookSignature(req.body, sig);
  } catch {
    return res.status(400).send('Webhook signature verification failed');
  }

  await handleStripeEvent(event);

  res.json({ received: true });
});
