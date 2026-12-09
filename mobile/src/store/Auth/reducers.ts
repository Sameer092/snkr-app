import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initial = { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };

function auth(state = Map(initial), action) {
  switch (action.type) {
    case 'AUTH_SET_CREDENTIALS':
      return state
        .set('user', action.payload.user)
        .set('accessToken', action.payload.accessToken)
        .set('refreshToken', action.payload.refreshToken)
        .set('isAuthenticated', true);
    case 'AUTH_UPDATE_USER':
      return state.set('user', { ...(state.get('user') || {}), ...action.payload });
    case 'AUTH_SET_ACCESS_TOKEN':
      return state.set('accessToken', action.payload);
    case 'AUTH_LOGOUT':
      return Map(initial);
    default:
      return state;
  }
}

export default combineReducers({ auth });
