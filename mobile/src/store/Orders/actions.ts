import * as Api from './api';

const createOrder = (body) => async () => Api.createOrder(body);
const fetchMyOrders = (params) => async () => Api.getMyOrders(params);
const fetchOrder = (id) => async () => Api.getOrder(id);
const cancelOrder = (id, reason) => async () => Api.cancelOrder(id, reason);
const fetchAllOrders = (params) => async () => Api.getAllOrders(params);
const updateOrderStatus = (id, body) => async () => Api.updateOrderStatus(id, body);

export { createOrder, fetchMyOrders, fetchOrder, cancelOrder, fetchAllOrders, updateOrderStatus };
