import { combineReducers } from 'redux';
import { Map } from 'immutable';

const initial = { visible: false };

function loader(state = Map(initial), action) {
  switch (action.type) {
    case 'LOADER_SHOW':
      return state.set('visible', true);
    case 'LOADER_HIDE':
      return state.set('visible', false);
    default:
      return state;
  }
}

export default combineReducers({ loader });
