/**
 * store/index.js
 * ------------------------------------------------------------
 * Redux store. İki hissədən ibarətdir:
 *   - auth, ui  → öz slice-larımız (redux/ qovluğu)
 *   - baseApi   → RTK Query: serverdən gələn bütün data, keş və yükləmə vəziyyətləri
 */
import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { baseApi } from "../api/baseApi";
import authReducer from "../redux/authSlice";
import uiReducer from "../redux/uiSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
  devTools: import.meta.env.DEV,
});

// İnternet qayıdanda köhnəlmiş datanı avtomatik yenilə
setupListeners(store.dispatch);
