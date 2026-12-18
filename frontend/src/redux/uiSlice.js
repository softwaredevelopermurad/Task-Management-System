/**
 * redux/uiSlice.js
 * ------------------------------------------------------------
 * Bildirişlər (toast). İstənilən yerdən: dispatch(showToast({ type, message }))
 * Daha rahat yol: hooks/useToast.js
 */
import { createSlice, nanoid } from "@reduxjs/toolkit";

// Eyni anda ən çox 4 bildiriş; artıq olanda ən köhnəsi silinir.
const MAX_TOASTS = 4;

const uiSlice = createSlice({
  name: "ui",
  initialState: { toasts: [] },
  reducers: {
    // reducer + prepare forması: prepare action-un payload-unu hazırlayır (unikal id, default type),
    // reducer isə onu state-ə yazır. nanoid() — qısa unikal id yaradır.
    showToast: {
      reducer(state, { payload }) {
        // Eyni mesaj artıq ekrandadırsa təkrarlama
        if (state.toasts.some((t) => t.message === payload.message)) return;
        state.toasts.push(payload);
        // shift() — massivin ilk (ən köhnə) elementini silir.
        if (state.toasts.length > MAX_TOASTS) state.toasts.shift();
      },
      prepare({ type = "info", message }) {
        return { payload: { id: nanoid(), type, message } };
      },
    },
    // Bildirişi id-yə görə sil. "payload: id" — payload id adı ilə götürülür.
    dismissToast(state, { payload: id }) {
      state.toasts = state.toasts.filter((t) => t.id !== id);
    },
  },
});

export const { showToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
