/**
 * redux/authSlice.js
 * ------------------------------------------------------------
 * Giriş vəziyyəti.
 *
 * accessToken YALNIZ yaddaşda (Redux) saxlanılır, localStorage-da yox:
 * XSS hücumu ilə oğurlana bilməz. Səhifə yenilənəndə (F5) token itir,
 * amma tətbiq açılanda refresh cookie ilə avtomatik yenisi alınır.
 *
 * status:
 *   'checking'      — tətbiq yenicə açılıb, sessiya yoxlanılır
 *   'authenticated' — daxil olub
 *   'guest'         — daxil olmayıb
 */
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  accessToken: null,
  status: "checking",
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials(state, { payload }) {
      if (payload.user) state.user = payload.user;
      if (payload.accessToken) state.accessToken = payload.accessToken;
      state.status = "authenticated";
    },
    userUpdated(state, { payload }) {
      if (state.user) state.user = { ...state.user, ...payload };
    },
    loggedOut() {
      return { ...initialState, status: "guest" };
    },
  },
});

export const { setCredentials, userUpdated, loggedOut } = authSlice.actions;
export default authSlice.reducer;

// Selector-lar
export const selectCurrentUser = (state) => state.auth.user;
export const selectAuthStatus = (state) => state.auth.status;
export const selectIsAdmin = (state) => state.auth.user?.role === "admin";
