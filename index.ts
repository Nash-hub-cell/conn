import {configureStore} from '@reduxjs/toolkit';
import {persistStore, persistReducer} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {combineReducers} from '@reduxjs/toolkit';

import authSlice from './slices/authSlice';
import userSlice from './slices/userSlice';
import opportunitiesSlice from './slices/opportunitiesSlice';
import resourcesSlice from './slices/resourcesSlice';
import eventsSlice from './slices/eventsSlice';
import chatSlice from './slices/chatSlice';
import gamificationSlice from './slices/gamificationSlice';
import notificationSlice from './slices/notificationSlice';
import safetySlice from './slices/safetySlice';
import socialSlice from './slices/socialSlice';
import analyticsSlice from './slices/analyticsSlice';
import offlineSlice from './slices/offlineSlice';

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth', 'user'], // Only persist auth and user data
};

const rootReducer = combineReducers({
  auth: authSlice,
  user: userSlice,
  opportunities: opportunitiesSlice,
  resources: resourcesSlice,
  events: eventsSlice,
  chat: chatSlice,
  gamification: gamificationSlice,
  notifications: notificationSlice,
  safety: safetySlice,
  social: socialSlice,
  analytics: analyticsSlice,
  offline: offlineSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;