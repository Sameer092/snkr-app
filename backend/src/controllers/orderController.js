import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { stripeService } from '../services/stripeService.js';
import { notificationService } from '../services/notificationService.js';
import { emailService } from '../services/emailService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { NotFoundError, ApiError, ForbiddenError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const TAX_RATE = 0.08;
const SHIPPING_THRESHOLD = 100;
const SHIPPING_COST = 9.99;

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, couponCode } = req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate({
    path: 'items.product',
    select: 'title images price salePrice variants isActive totalStock',
  });

  if (!cart || !cart.items.filter((i) => !i.savedForLater).length) {
    throw new ApiError(400, 'Cart is empty');
  }

  const activeItems = cart.items.filter((i) => !i.savedForLater);

  // Validate stock and build order items
  const orderItems = [];
  for (const item of activeItems) {
    if (!item.product.isActive) throw new ApiError(400, `${item.product.title} is no longer available`);
    const variant = item.product.variants.find((v) => v.size === item.size);
    if (!variant || variant.stock < item.quantity) {
      throw new ApiError(400, `Insufficient stock for ${item.product.title} (${item.size})`);
    }
    const unitPrice = item.product.salePrice || item.product.price;
    orderItems.push({
      product: item.product._id,
      title: item.product.title,
      image: item.product.images[0]?.url,
      size: item.size,
      colorway: item.colorway,
      sku: variant.sku,
      quantity: item.quantity,
      unitPrice,
      totalPrice: unitPrice * item.quantity,
    });
  }

  const subtotal = orderItems.reduce((acc, i) => acc + i.totalPrice, 0);
  const shippingCost = subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
  const taxAmount = subtotal * TAX_RATE;

  let discountAmount = 0;
  if (couponCode || cart.couponCode) {
    const code = couponCode || cart.couponCode;
    const coupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (coupon) {
      const validity = coupon.isValid(subtotal, req.user._id);
      if (validity.valid) {
        discountAmount = coupon.calculateDiscount(subtotal);
        await Coupon.findByIdAndUpdate(coupon._id, {
          $inc: { usedCount: 1 },
          $push: { usedBy: req.user._id },
        });
      }
    }
  }

  const totalAmount = subtotal + shippingCost + taxAmount - discountAmount;

  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    shippingAddress,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'pending' : 'processing',
    subtotal,
    shippingCost,
    taxAmount,
    discountAmount,
    couponCode: couponCode || cart.couponCode,
    totalAmount,
    trackingEvents: [{
      status: 'pending',
      description: 'Order placed',
      timestamp: new Date(),
    }],
  });

  // Create Stripe PaymentIntent for card payments
  let clientSecret;
  if (paymentMethod === 'stripe') {
    const paymentIntent = await stripeService.createPaymentIntent(
      totalAmount,
      'usd',
      req.user.stripeCustomerId,
      { orderId: order._id.toString(), userId: req.user._id.toString() },
    );
    clientSecret = paymentIntent.client_secret;
    order.stripePaymentIntentId = paymentIntent.id;
    await order.save();
  }

  // Reserve stock
  for (const item of activeItems) {
    await Product.updateOne(
      { _id: item.product._id, 'variants.size': item.size },
      { $inc: { 'variants.$.stock': -item.quantity, soldCount: item.quantity } },
    );
  }

  // Clear cart
  await Cart.findByIdAndUpdate(cart._id, {
    $set: { items: [], couponCode: null, couponDiscount: 0 },
  });

  // Notify
  const tokens = req.user.fcmTokens || [];
  if (tokens.length) {
    const notif = notificationService.templates.orderConfirmed(order.orderNumber);
    await notificationService.sendToMultiple(tokens, notif);
  }
  await emailService.sendOrderConfirmation(req.user.email, order.orderNumber, orderItems, totalAmount);

  ApiResponse.created(res, { order, clientSecret }, 'Order created successfully');
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  ApiResponse.paginated(res, orders, {
    page: Number(page),
    limit: Number(limit),
    total,
    pages: Math.ceil(total / Number(limit)),
  });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new NotFoundError('Order not found');

  if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ForbiddenError();
  }

  ApiResponse.success(res, { order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new NotFoundError('Order not found');

  const cancellable = ['pending', 'confirmed'];
  if (!cancellable.includes(order.orderStatus)) {
    throw new ApiError(400, 'Order cannot be cancelled at this stage');
  }

  order.orderStatus = 'cancelled';
  order.cancelledAt = new Date();
  order.cancelReason = req.body.reason;

  // Restore stock
  for (const item of order.items) {
    await Product.updateOne(
      { _id: item.product, 'variants.size': item.size },
      { $inc: { 'variants.$.stock': item.quantity, soldCount: -item.quantity } },
    );
  }

  // Refund if paid
  if (order.stripeChargeId && order.paymentStatus === 'paid') {
    await stripeService.createRefund(order.stripeChargeId);
    order.paymentStatus = 'refunded';
  }

  await order.save();
  ApiResponse.success(res, { order }, 'Order cancelled');
});

// Admin controllers
export const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = status ? { orderStatus: status } : {};

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit)),
    Order.countDocuments(filter),
  ]);

  ApiResponse.paginated(res, orders, { page: Number(page), total, pages: Math.ceil(total / Number(limit)) });
});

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
  const order = await Order.findById(req.params.id).populate('user', 'fcmTokens email');
  if (!order) throw new NotFoundError('Order not found');

  const allowed = ALLOWED_TRANSITIONS[order.orderStatus] ?? [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot move order from "${order.orderStatus}" to "${status}". Allowed: ${allowed.join(', ') || 'none'}.`,
    });
  }

  order.orderStatus = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (carrier) order.carrier = carrier;
  if (status === 'delivered') order.deliveredAt = new Date();

  order.trackingEvents.push({ status, description: req.body.description || status, timestamp: new Date() });
  await order.save();

  const tokens = order.user.fcmTokens || [];
  if (tokens.length && status === 'shipped') {
    const notif = notificationService.templates.orderShipped(order.orderNumber, carrier || 'carrier');
    await notificationService.sendToMultiple(tokens, notif);
  }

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

  if (event.type === 'payment_intent.succeeded') {
    const pi = event.data.object;
    await Order.findOneAndUpdate(
      { stripePaymentIntentId: pi.id },
      {
        $set: {
          paymentStatus: 'paid',
          orderStatus: 'confirmed',
          stripeChargeId: pi.latest_charge,
        },
      },
    );
  }

  if (event.type === 'payment_intent.payment_failed') {
    const pi = event.data.object;
    await Order.findOneAndUpdate({ stripePaymentIntentId: pi.id }, { paymentStatus: 'failed' });
  }

  res.json({ received: true });
});
