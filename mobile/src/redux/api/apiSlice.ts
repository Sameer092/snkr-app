import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAccessToken, logout } from '../slices/authSlice';
import { API_BASE_URL } from '../../constants';
import type { RootState } from '../store';

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: async (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error?.status === 401) {
    const refreshToken = await AsyncStorage.getItem('refreshToken');
    if (refreshToken) {
      const refreshResult = await baseQuery(
        { url: '/auth/refresh-token', method: 'POST', body: { refreshToken } },
        api,
        extraOptions,
      );
      if (refreshResult.data) {
        const payload = (refreshResult.data as any)?.data ?? {};
        const { accessToken, refreshToken: newRefreshToken } = payload;
        if (accessToken) {
          api.dispatch(setAccessToken(accessToken));
          if (newRefreshToken) {
            await AsyncStorage.setItem('refreshToken', newRefreshToken);
          }
          result = await baseQuery(args, api, extraOptions);
        } else {
          api.dispatch(logout());
        }
      } else {
        api.dispatch(logout());
      }
    } else {
      api.dispatch(logout());
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Product', 'Cart', 'Order', 'Wishlist', 'User'],
  endpoints: (builder) => ({
    // Auth
    register: builder.mutation<any, { name: string; email: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    login: builder.mutation<any, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    googleAuth: builder.mutation<any, { idToken: string }>({
      query: (body) => ({ url: '/auth/google', method: 'POST', body }),
    }),
    logout: builder.mutation<any, { refreshToken: string }>({
      query: (body) => ({ url: '/auth/logout', method: 'POST', body }),
    }),
    getMe: builder.query<any, void>({
      query: () => '/auth/me',
      providesTags: ['User'],
    }),
    updateProfile: builder.mutation<any, { name?: string; phone?: string }>({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      invalidatesTags: ['User'],
    }),

    // Products
    getProducts: builder.query<any, Record<string, any>>({
      query: (params) => ({ url: '/products', params }),
      providesTags: ['Product'],
    }),
    getProduct: builder.query<any, string>({
      query: (id) => `/products/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),
    getFeaturedProducts: builder.query<any, void>({
      query: () => '/products/featured',
    }),
    getTrendingProducts: builder.query<any, void>({
      query: () => '/products/trending',
    }),
    getNewArrivals: builder.query<any, void>({
      query: () => '/products/new-arrivals',
    }),
    searchProducts: builder.query<any, { q: string; page?: number; limit?: number }>({
      query: (params) => ({ url: '/products/search', params }),
    }),
    addReview: builder.mutation<any, { productId: string; rating: number; comment: string }>({
      query: ({ productId, ...body }) => ({
        url: `/products/${productId}/reviews`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { productId }) => [{ type: 'Product', id: productId }],
    }),

    // Cart
    getCart: builder.query<any, void>({
      query: () => '/cart',
      providesTags: ['Cart'],
    }),
    addToCart: builder.mutation<any, { productId: string; size: string; quantity: number; colorway?: string }>({
      query: (body) => ({ url: '/cart/add', method: 'POST', body }),
      invalidatesTags: ['Cart'],
    }),
    updateCartItem: builder.mutation<any, { itemId: string; quantity: number }>({
      query: ({ itemId, quantity }) => ({ url: `/cart/items/${itemId}`, method: 'PATCH', body: { quantity } }),
      invalidatesTags: ['Cart'],
    }),
    removeFromCart: builder.mutation<any, string>({
      query: (itemId) => ({ url: `/cart/items/${itemId}`, method: 'DELETE' }),
      invalidatesTags: ['Cart'],
    }),
    applyCoupon: builder.mutation<any, { couponCode: string }>({
      query: (body) => ({ url: '/cart/apply-coupon', method: 'POST', body }),
      invalidatesTags: ['Cart'],
    }),
    clearCart: builder.mutation<any, void>({
      query: () => ({ url: '/cart/clear', method: 'DELETE' }),
      invalidatesTags: ['Cart'],
    }),

    // Orders
    createOrder: builder.mutation<any, any>({
      query: (body) => ({ url: '/orders', method: 'POST', body }),
      invalidatesTags: ['Order', 'Cart'],
    }),
    getMyOrders: builder.query<any, { page?: number; limit?: number }>({
      query: (params) => ({ url: '/orders/my-orders', params }),
      providesTags: ['Order'],
    }),
    getOrder: builder.query<any, string>({
      query: (id) => `/orders/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Order', id }],
    }),
    cancelOrder: builder.mutation<any, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({ url: `/orders/${id}/cancel`, method: 'PATCH', body: { reason } }),
      invalidatesTags: ['Order'],
    }),

    // Admin
    getAllOrders: builder.query<any, { page?: number; limit?: number; status?: string }>({
      query: (params) => ({ url: '/orders', params }),
      providesTags: ['Order'],
    }),
    updateOrderStatus: builder.mutation<any, { id: string; orderStatus: string; trackingNumber?: string }>({
      query: ({ id, orderStatus, trackingNumber }) => ({
        url: `/orders/${id}/status`,
        method: 'PATCH',
        body: { status: orderStatus, ...(trackingNumber && { trackingNumber }) },
      }),
      invalidatesTags: ['Order'],
    }),

    // Wishlist
    getWishlist: builder.query<any, void>({
      query: () => '/wishlist',
      providesTags: ['Wishlist'],
    }),
    toggleWishlist: builder.mutation<any, string>({
      query: (productId) => ({ url: `/wishlist/${productId}/toggle`, method: 'POST' }),
      invalidatesTags: ['Wishlist', 'User'],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useGoogleAuthMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateProfileMutation,
  useGetProductsQuery,
  useGetProductQuery,
  useGetFeaturedProductsQuery,
  useGetTrendingProductsQuery,
  useGetNewArrivalsQuery,
  useSearchProductsQuery,
  useAddReviewMutation,
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
  useApplyCouponMutation,
  useClearCartMutation,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetOrderQuery,
  useCancelOrderMutation,
  useGetAllOrdersQuery,
  useUpdateOrderStatusMutation,
  useGetWishlistQuery,
  useToggleWishlistMutation,
} = api;
