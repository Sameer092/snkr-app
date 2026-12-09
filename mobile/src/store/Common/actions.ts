const showToast = (payload) => ({ type: 'COMMON_SHOW_TOAST', payload });
const hideToast = () => ({ type: 'COMMON_HIDE_TOAST' });
const addSearchHistory = (query) => ({ type: 'COMMON_ADD_SEARCH', payload: query });
const clearSearchHistory = () => ({ type: 'COMMON_CLEAR_SEARCH' });
const setTheme = (theme) => ({ type: 'COMMON_SET_THEME', payload: theme });

export { showToast, hideToast, addSearchHistory, clearSearchHistory, setTheme };
