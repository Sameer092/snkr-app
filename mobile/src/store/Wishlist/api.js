import api from '../../library/api';

const getWishlist = () => api.get('/wishlist').then((r) => r.data?.data);
const toggleWishlist = (productId) => api.post(`/wishlist/${productId}/toggle`).then((r) => r.data?.data);

export { getWishlist, toggleWishlist };
