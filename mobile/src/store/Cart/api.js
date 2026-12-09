import api from '../../library/api';

const getCart = () => api.get('/cart').then((r) => r.data?.data);
const addToCart = (body) => api.post('/cart/add', body).then((r) => r.data?.data);
const updateItem = (itemId, body) => api.patch(`/cart/items/${itemId}`, body).then((r) => r.data?.data);
const removeItem = (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data?.data);
const clear = () => api.delete('/cart/clear').then((r) => r.data?.data);
const applyCoupon = (body) => api.post('/cart/apply-coupon', body).then((r) => r.data?.data);

export { getCart, addToCart, updateItem, removeItem, clear, applyCoupon };
