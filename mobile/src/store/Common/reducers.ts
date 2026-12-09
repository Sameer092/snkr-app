import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initial = { toast: null, searchHistory: [], theme: 'dark' };

function common(state = Map(initial), action) {
  switch (action.type) {
    case 'COMMON_SHOW_TOAST':
      return state.set('toast', action.payload);
    case 'COMMON_HIDE_TOAST':
      return state.set('toast', null);
    case 'COMMON_ADD_SEARCH': {
      const history = state.get('searchHistory') || [];
      const next = [action.payload, ...history.filter((q) => q !== action.payload)].slice(0, 20);
      return state.set('searchHistory', next);
    }
    case 'COMMON_CLEAR_SEARCH':
      return state.set('searchHistory', []);
    case 'COMMON_SET_THEME':
      return state.set('theme', action.payload);
    default:
      return state;
  }
}

export default combineReducers({ common });
