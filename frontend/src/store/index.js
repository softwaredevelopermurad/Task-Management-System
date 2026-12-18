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

// configureStore — Redux store-u yaradır (DevTools və standart middleware-lər daxil).
export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    // [baseApi.reducerPath] — hesablanan açar ("api"): RTK Query-nin keşi state.api-də saxlanılır.
    [baseApi.reducerPath]: baseApi.reducer,
  },
  // baseApi.middleware — keşin ömrünü, invalidation-u və yenidən sorğulamanı idarə edir; onsuz RTK Query işləmir.
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
  // Redux DevTools yalnız development rejimində açıqdır.
  devTools: import.meta.env.DEV,
});

// İnternet qayıdanda köhnəlmiş datanı avtomatik yenilə
// baseApi-dəki refetchOnReconnect: true bu çağırış sayəsində işləyir.
setupListeners(store.dispatch);
