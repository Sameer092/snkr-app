import api from '../../library/api';

const unwrapList = (r) => {
  const d = r.data?.data;
  if (Array.isArray(d)) return { data: d, pagination: r.data?.pagination };
  return { data: d?.products ?? [], pagination: r.data?.pagination };
};

const unwrapOne = (r) => r.data?.data?.product ?? r.data?.data;

const getProducts = (params) => api.get('/products', { params }).then(unwrapList);
const getProduct = (id) => api.get(`/products/${id}`).then(unwrapOne);
const getFeatured = () => api.get('/products/featured').then(unwrapList);
const getTrending = () => api.get('/products/trending').then(unwrapList);
const getNewArrivals = () => api.get('/products/new-arrivals').then(unwrapList);
const search = (params) => api.get('/products/search', { params }).then(unwrapList);
const addReview = (productId, body) => api.post(`/products/${productId}/reviews`, body).then((r) => r.data?.data);
const createProduct = (body) => api.post('/products', body).then((r) => r.data?.data);
const updateProduct = (id, body) => api.patch(`/products/${id}`, body).then((r) => r.data?.data);
const deleteProduct = (id) => api.delete(`/products/${id}`).then((r) => r.data?.data);

export { getProducts, getProduct, getFeatured, getTrending, getNewArrivals, search, addReview, createProduct, updateProduct, deleteProduct };
