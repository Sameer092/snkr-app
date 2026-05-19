import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: { url: string };
  role: 'user' | 'admin' | 'super_admin';
  phone?: string;
  wishlist: string[];
  stripeCustomerId?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{ user: User; accessToken: string; refreshToken?: string }>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      if (action.payload.refreshToken) state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = true;
      state.isLoading = false;

      AsyncStorage.setItem('accessToken', action.payload.accessToken);
      if (action.payload.refreshToken) {
        AsyncStorage.setItem('refreshToken', action.payload.refreshToken);
      }
    },

    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },

    setAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
      AsyncStorage.setItem('accessToken', action.payload);
    },

    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },

    toggleWishlistItem: (state, action: PayloadAction<string>) => {
      if (!state.user) return;
      const idx = state.user.wishlist.indexOf(action.payload);
      if (idx > -1) {
        state.user.wishlist.splice(idx, 1);
      } else {
        state.user.wishlist.push(action.payload);
      }
    },
  },
});

export const { setCredentials, updateUser, setAccessToken, logout, setLoading, toggleWishlistItem } =
  authSlice.actions;
export default authSlice.reducer;
