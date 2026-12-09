import { Cart } from './cart.model.js';
import { Product } from '../products/products.model.js';
import { Coupon } from '../coupons/coupons.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { NotFoundError, ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { effectivePrice, round2 } from '../../utils/money.js';

const populateCart = (cart) =>
  cart.populate({
    path: 'items.product',
    select: 'title images price salePrice saleEndsAt variants isActive brand',
  });

export const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }
  await populateCart(cart);
  ApiResponse.success(res, { cart });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, size, quantity, colorway } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) throw new NotFoundError('Product not found');

  const variant = product.variants.find((v) => v.size === size);
  if (!variant || variant.stock < quantity) {
    throw new ApiError(400, variant ? 'Insufficient stock' : 'Size not available');
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const existingIndex = cart.items.findIndex(
    (item) =>
      item.product.toString() === productId &&
      item.size === size &&
      !item.savedForLater,
  );

  if (existingIndex >= 0) {
    const newQty = cart.items[existingIndex].quantity + quantity;
    if (newQty > variant.stock) throw new ApiError(400, 'Exceeds available stock');
    cart.items[existingIndex].quantity = Math.min(newQty, 10);
  } else {
    cart.items.push({ product: productId, size, colorway, quantity, variantId: variant._id });
  }

  await cart.save();
  await populateCart(cart);
  ApiResponse.success(res, { cart }, 'Added to cart');
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new NotFoundError('Cart not found');

  const item = cart.items.id(itemId);
  if (!item) throw new NotFoundError('Cart item not found');

  if (quantity <= 0) {
    item.deleteOne();
  } else {
    const product = await Product.findById(item.product);
    const variant = product?.variants.find((v) => v.size === item.size);
    if (!variant || variant.stock < quantity) throw new ApiError(400, 'Insufficient stock');
    item.quantity = Math.min(quantity, 10);
  }

  await cart.save();
  await populateCart(cart);
  ApiResponse.success(res, { cart }, 'Cart updated');
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { itemId } = req.params;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new NotFoundError('Cart not found');

  const item = cart.items.id(itemId);
  if (!item) throw new NotFoundError('Item not found');
  item.deleteOne();

  await cart.save();
  await populateCart(cart);
  ApiResponse.success(res, { cart }, 'Item removed');
});

export const saveForLater = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.id(itemId);
  if (!item) throw new NotFoundError('Item not found');

  item.savedForLater = !item.savedForLater;
  await cart.save();
  await populateCart(cart);
  ApiResponse.success(res, { cart });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [], couponCode: null, couponDiscount: 0 } },
  );
  ApiResponse.success(res, null, 'Cart cleared');
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const { couponCode } = req.body;

  const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
  if (!coupon) throw new NotFoundError('Invalid coupon code');

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product', 'price salePrice saleEndsAt');
  if (!cart || !cart.items.length) throw new ApiError(400, 'Your cart is empty');

  const subtotal = cart.items
    .filter((i) => !i.savedForLater)
    .reduce((acc, item) => {
      if (!item.product) return acc;
      return acc + effectivePrice(item.product) * item.quantity;
    }, 0);

  const validity = coupon.isValid(subtotal, req.user._id);
  if (!validity.valid) throw new ApiError(400, validity.message);

  const discount = round2(coupon.calculateDiscount(subtotal));
  cart.couponCode = couponCode.toUpperCase();
  cart.couponDiscount = discount;
  await cart.save();

  ApiResponse.success(res, { discount, couponCode: cart.couponCode }, 'Coupon applied');
});
