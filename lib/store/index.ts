import { configureStore } from '@reduxjs/toolkit';
import skineaReducer from '@/lib/store/store-slice';

export function makeStore() {
  return configureStore({
    reducer: {
      skinea: skineaReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
