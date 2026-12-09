import * as Api from './api';

const setCart = (cart) => ({ type: 'CART_SET', payload: cart });

const loadCart = () => async (dispatch) => {
  const data = await Api.getCart();
  dispatch(setCart(data?.cart));
  return data?.cart;
};

const addItem = (body) => async (dispatch) => {
  const data = await Api.addToCart(body);
  dispatch(setCart(data?.cart));
  return data?.cart;
};

const updateCartItem = (itemId, body) => async (dispatch) => {
  const data = await Api.updateItem(itemId, body);
  dispatch(setCart(data?.cart));
  return data?.cart;
};

const removeCartItem = (itemId) => async (dispatch) => {
  const data = await Api.removeItem(itemId);
  dispatch(setCart(data?.cart));
  return data?.cart;
};

const clearCart = () => async (dispatch) => {
  const data = await Api.clear();
  dispatch(setCart(data?.cart));
  dispatch({ type: 'CART_CLEAR' });
  return data?.cart;
};

const applyCoupon = (body) => async (dispatch) => {
  await Api.applyCoupon(body);
  const data = await Api.getCart();
  dispatch(setCart(data?.cart));
  return data?.cart;
};

export { setCart, loadCart, addItem, updateCartItem, removeCartItem, clearCart, applyCoupon };
