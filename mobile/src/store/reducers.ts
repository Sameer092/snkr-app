import { combineReducers } from 'redux';
import Auth from './Auth/reducers';
import Cart from './Cart/reducers';
import Loader from './Loader/reducers';
import Common from './Common/reducers';

const appReducer = combineReducers({ Auth, Cart, Loader, Common });

const rootReducer = (state, action) => {
  if (action.type === 'RESET_STATE') state = undefined;
  return appReducer(state, action);
};

export default rootReducer;
