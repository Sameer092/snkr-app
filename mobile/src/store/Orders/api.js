import api from '../../library/api';

const unwrapList = (r) => {
  const d = r.data?.data;
  if (Array.isArray(d)) return { data: d, pagination: r.data?.pagination };
  return { data: d?.orders ?? [], pagination: r.data?.pagination };
};

const unwrapOne = (r) => r.data?.data?.order ?? r.data?.data;

const createOrder = (body) => api.post('/orders', body).then(unwrapOne);
const getMyOrders = (params) => api.get('/orders/my-orders', { params }).then(unwrapList);
const getOrder = (id) => api.get(`/orders/${id}`).then(unwrapOne);
const cancelOrder = (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }).then(unwrapOne);
const getAllOrders = (params) => api.get('/orders', { params }).then(unwrapList);
const updateOrderStatus = (id, body) => api.patch(`/orders/${id}/status`, body).then(unwrapOne);

export { createOrder, getMyOrders, getOrder, cancelOrder, getAllOrders, updateOrderStatus };
