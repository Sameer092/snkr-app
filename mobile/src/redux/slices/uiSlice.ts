import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  toastMessage: string | null;
  toastType: 'success' | 'error' | 'info' | null;
  isBottomSheetOpen: boolean;
  bottomSheetContent: string | null;
  recentlyViewed: string[];
  searchHistory: string[];
}

const initialState: UIState = {
  toastMessage: null,
  toastType: null,
  isBottomSheetOpen: false,
  bottomSheetContent: null,
  recentlyViewed: [],
  searchHistory: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showToast: (state, action: PayloadAction<{ message: string; type?: UIState['toastType'] }>) => {
      state.toastMessage = action.payload.message;
      state.toastType = action.payload.type ?? 'info';
    },
    hideToast: (state) => {
      state.toastMessage = null;
      state.toastType = null;
    },
    addRecentlyViewed: (state, action: PayloadAction<string>) => {
      state.recentlyViewed = [
        action.payload,
        ...state.recentlyViewed.filter((id) => id !== action.payload),
      ].slice(0, 20);
    },
    addSearchHistory: (state, action: PayloadAction<string>) => {
      state.searchHistory = [
        action.payload,
        ...state.searchHistory.filter((q) => q !== action.payload),
      ].slice(0, 10);
    },
    clearSearchHistory: (state) => {
      state.searchHistory = [];
    },
  },
});

export const { showToast, hideToast, addRecentlyViewed, addSearchHistory, clearSearchHistory } = uiSlice.actions;
export default uiSlice.reducer;
