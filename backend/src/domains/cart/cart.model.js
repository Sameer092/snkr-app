import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: mongoose.Schema.Types.ObjectId,
  size: { type: String, required: true },
  colorway: String,
  quantity: { type: Number, required: true, min: 1, max: 10 },
  savedForLater: { type: Boolean, default: false },
});

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [cartItemSchema],
    couponCode: String,
    couponDiscount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } },
);

cartSchema.virtual('itemCount').get(function () {
  return this.items.filter((i) => !i.savedForLater).reduce((acc, i) => acc + i.quantity, 0);
});

export const Cart = mongoose.model('Cart', cartSchema);
