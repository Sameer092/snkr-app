import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initial = { items: [], couponCode: null, couponDiscount: 0, subtotal: 0 };

function cart(state = Map(initial), action) {
  switch (action.type) {
    case 'CART_SET': {
      const c = action.payload || {};
      return state
        .set('items', c.items || [])
        .set('couponCode', c.couponCode || null)
        .set('couponDiscount', c.couponDiscount || 0)
        .set('subtotal', c.subtotal || 0);
    }
    case 'CART_CLEAR':
      return Map(initial);
    default:
      return state;
  }
}

export default combineReducers({ cart });
