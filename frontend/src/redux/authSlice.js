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

// İlkin vəziyyət. status "checking" ilə başlayır — tətbiq açılanda sessiya yoxlanılır.
const initialState = {
  user: null,
  accessToken: null,
  status: "checking",
};

// createSlice — reducer və action-ları birlikdə yaradır. Reducer-lərin içində state-i birbaşa
// "dəyişmək" olar: Immer kitabxanası arxada yeni (immutable) state yaradır.
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Login, register, refresh və şifrə dəyişmədən sonra çağırılır. Yalnız gələn sahələr yenilənir:
    // məs. changePassword yalnız accessToken göndərir — user olduğu kimi qalır.
    setCredentials(state, { payload }) {
      if (payload.user) state.user = payload.user;
      if (payload.accessToken) state.accessToken = payload.accessToken;
      state.status = "authenticated";
    },
    // İstifadəçini qismən yenilə (məs. ad): ...state.user — köhnə sahələr, ...payload — yeniləri üstünə.
    userUpdated(state, { payload }) {
      if (state.user) state.user = { ...state.user, ...payload };
    },
    // Çıxış: tam ilkin vəziyyət, amma status "guest". Yeni obyekt qaytarmaq state-i tamamilə əvəz edir.
    loggedOut() {
      return { ...initialState, status: "guest" };
    },
  },
});

// Action creator-lar avtomatik yaradılır: dispatch(setCredentials(data)).
export const { setCredentials, userUpdated, loggedOut } = authSlice.actions;
export default authSlice.reducer;

// Selector-lar
// Selector — state-dən lazımi hissəni oxuyan funksiya: useSelector(selectCurrentUser).
export const selectCurrentUser = (state) => state.auth.user;
export const selectAuthStatus = (state) => state.auth.status;
export const selectIsAdmin = (state) => state.auth.user?.role === "admin";
