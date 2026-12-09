import { createStore, applyMiddleware } from 'redux';
import { thunk } from 'redux-thunk';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import immutableTransform from 'redux-persist-transform-immutable';
import reducers from './reducers';
import { setSessionExpiredHandler } from '../library/api';
import { removeLegacyTokens } from '../library/tokenStorage';

const persistConfig = {
  // v2: the session tokens left this state. The old 'root' entry is deleted below.
  key: 'snkr-v2',
  storage: AsyncStorage,
  transforms: [immutableTransform()],
  blacklist: ['Loader'],
};

const persistedReducer = persistReducer(persistConfig, reducers);

const store = createStore(persistedReducer, applyMiddleware(thunk));
const persistor = persistStore(store);

removeLegacyTokens();

// When the refresh token is rejected the API client clears the tokens; this returns the UI to sign-in.
setSessionExpiredHandler(() => store.dispatch({ type: 'RESET_STATE' }));

export { store, persistor };
