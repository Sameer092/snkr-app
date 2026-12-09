import * as Api from './api';

const fetchProducts = (params) => async () => Api.getProducts(params);
const fetchProduct = (id) => async () => Api.getProduct(id);
const fetchFeatured = () => async () => Api.getFeatured();
const fetchTrending = () => async () => Api.getTrending();
const fetchNewArrivals = () => async () => Api.getNewArrivals();
const searchProducts = (params) => async () => Api.search(params);
const addProductReview = (productId, body) => async () => Api.addReview(productId, body);
const createProduct = (body) => async () => Api.createProduct(body);
const updateProduct = (id, body) => async () => Api.updateProduct(id, body);
const deleteProduct = (id) => async () => Api.deleteProduct(id);

export { fetchProducts, fetchProduct, fetchFeatured, fetchTrending, fetchNewArrivals, searchProducts, addProductReview, createProduct, updateProduct, deleteProduct };
