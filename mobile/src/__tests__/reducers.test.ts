import rootReducer from '../store/reducers';

const init = () => rootReducer(undefined, { type: '@@init' });

describe('auth state', () => {
  it('keeps the user but never the tokens', () => {
    const state = rootReducer(init(), {
      type: 'AUTH_SET_CREDENTIALS',
      payload: { user: { _id: '1', name: 'Ann' }, accessToken: 'a', refreshToken: 'r' },
    });
    const auth = state.Auth.auth;
    expect(auth.get('isAuthenticated')).toBe(true);
    expect(auth.get('user')).toEqual({ _id: '1', name: 'Ann' });
    expect(JSON.stringify(auth.toJS())).not.toContain('refreshToken');
    expect(JSON.stringify(auth.toJS())).not.toContain('accessToken');
  });

  it('merges profile updates into the user', () => {
    let state = rootReducer(init(), { type: 'AUTH_SET_CREDENTIALS', payload: { user: { _id: '1', name: 'Ann' } } });
    state = rootReducer(state, { type: 'AUTH_UPDATE_USER', payload: { wishlist: ['p1'] } });
    expect(state.Auth.auth.get('user')).toEqual({ _id: '1', name: 'Ann', wishlist: ['p1'] });
  });

  it('RESET_STATE signs out and clears every slice', () => {
    let state = rootReducer(init(), { type: 'AUTH_SET_CREDENTIALS', payload: { user: { _id: '1' } } });
    state = rootReducer(state, { type: 'CART_SET', payload: { items: [{ _id: 'i1' }] } });
    state = rootReducer(state, { type: 'RESET_STATE' });
    expect(state.Auth.auth.get('isAuthenticated')).toBe(false);
    expect(state.Auth.auth.get('user')).toBeNull();
    expect(state.Cart.cart.get('items')).toEqual([]);
  });
});

describe('cart state', () => {
  it('stores the server cart and tolerates an empty payload', () => {
    let state = rootReducer(init(), { type: 'CART_SET', payload: { items: [{ _id: 'i1' }], couponCode: 'TEN', couponDiscount: 20 } });
    expect(state.Cart.cart.get('items')).toHaveLength(1);
    expect(state.Cart.cart.get('couponDiscount')).toBe(20);
    state = rootReducer(state, { type: 'CART_SET', payload: undefined });
    expect(state.Cart.cart.get('items')).toEqual([]);
    expect(state.Cart.cart.get('couponCode')).toBeNull();
  });
});

describe('search history', () => {
  it('puts the newest first, removes duplicates and keeps 20', () => {
    let state = init();
    for (let i = 0; i < 25; i += 1) state = rootReducer(state, { type: 'COMMON_ADD_SEARCH', payload: `q${i}` });
    state = rootReducer(state, { type: 'COMMON_ADD_SEARCH', payload: 'q20' });
    const history = state.Common.common.get('searchHistory');
    expect(history).toHaveLength(20);
    expect(history[0]).toBe('q20');
    expect(history.filter((q) => q === 'q20')).toHaveLength(1);
  });
});
