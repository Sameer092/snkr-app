import * as Api from './api';

const fetchWishlist = () => async (dispatch) => {
  const data = await Api.getWishlist();
  const wishlist = data?.wishlist ?? [];
  dispatch({ type: 'AUTH_UPDATE_USER', payload: { wishlist: wishlist.map((p) => p?._id ?? p) } });
  return data;
};

const toggleWishlist = (productId) => async (dispatch) => {
  const data = await Api.toggleWishlist(productId);
  const wishlist = data?.wishlist ?? [];
  dispatch({ type: 'AUTH_UPDATE_USER', payload: { wishlist: wishlist.map((p) => p?._id ?? p) } });
  return data;
};

export { fetchWishlist, toggleWishlist };
