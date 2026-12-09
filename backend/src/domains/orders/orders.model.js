import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery',
  'delivered', 'cancelled', 'return_requested', 'returned',
];

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  title: String,
  image: String,
  size: String,
  colorway: String,
  sku: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
});

const trackingEventSchema = new mongoose.Schema({
  status: String,
  location: String,
  description: String,
  timestamp: { type: Date, default: Date.now },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [orderItemSchema],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: String,
      line1: { type: String, required: true },
      line2: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true },
      postalCode: { type: String, required: true },
    },
    paymentMethod: {
      type: String,
      enum: ['stripe', 'apple_pay', 'google_pay', 'cod'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'processing', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
    },
    stripePaymentIntentId: String,
    stripeChargeId: String,
    subtotal: { type: Number, required: true },
    shippingCost: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: String,
    totalAmount: { type: Number, required: true },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      index: true,
    },
    trackingNumber: String,
    carrier: String,
    trackingEvents: [trackingEventSchema],
    estimatedDelivery: Date,
    deliveredAt: Date,
    cancelledAt: Date,
    cancelReason: String,
    returnRequestedAt: Date,
    returnReason: String,
    refundAmount: Number,
    notes: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  },
);

orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `SNK-${Date.now()}-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

export const Order = mongoose.model('Order', orderSchema);
