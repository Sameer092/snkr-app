import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initial = { user: null, isAuthenticated: false };

function auth(state = Map(initial), action) {
  switch (action.type) {
    case 'AUTH_SET_CREDENTIALS':
      return state
        .set('user', action.payload.user)
        .set('isAuthenticated', true);
    case 'AUTH_UPDATE_USER':
      return state.set('user', { ...(state.get('user') || {}), ...action.payload });
    case 'AUTH_LOGOUT':
      return Map(initial);
    default:
      return state;
  }
}

export default combineReducers({ auth });
