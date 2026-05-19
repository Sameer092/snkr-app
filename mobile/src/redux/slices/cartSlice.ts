import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CartItem {
  _id: string;
  product: {
    _id: string;
    title: string;
    brand: string;
    images: { url: string }[];
    price: number;
    salePrice?: number;
  };
  size: string;
  colorway?: string;
  quantity: number;
  savedForLater: boolean;
}

export interface Cart {
  _id: string;
  items: CartItem[];
  couponCode?: string;
  couponDiscount: number;
  itemCount: number;
}

interface CartState {
  cart: Cart | null;
  isLoading: boolean;
}

const initialState: CartState = {
  cart: null,
  isLoading: false,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCart: (state, action: PayloadAction<Cart>) => {
      state.cart = action.payload;
      state.isLoading = false;
    },
    clearCart: (state) => {
      state.cart = null;
    },
    setCartLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { setCart, clearCart, setCartLoading } = cartSlice.actions;
export default cartSlice.reducer;

// Selectors
export const selectCartItems = (state: { cart: CartState }) =>
  state.cart.cart?.items.filter((i) => !i.savedForLater) ?? [];

export const selectCartItemCount = (state: { cart: CartState }) =>
  state.cart.cart?.items.filter((i) => !i.savedForLater).reduce((acc, i) => acc + i.quantity, 0) ?? 0;

export const selectCartSubtotal = (state: { cart: CartState }) =>
  selectCartItems(state).reduce((acc, item) => {
    const price = item.product.salePrice ?? item.product.price;
    return acc + price * item.quantity;
  }, 0);
