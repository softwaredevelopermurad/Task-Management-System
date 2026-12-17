/**
 * redux/uiSlice.js
 * ------------------------------------------------------------
 * Bildirişlər (toast). İstənilən yerdən: dispatch(showToast({ type, message }))
 * Daha rahat yol: hooks/useToast.js
 */
import { createSlice, nanoid } from "@reduxjs/toolkit";

const MAX_TOASTS = 4;

const uiSlice = createSlice({
  name: "ui",
  initialState: { toasts: [] },
  reducers: {
    showToast: {
      reducer(state, { payload }) {
        // Eyni mesaj artıq ekrandadırsa təkrarlama
        if (state.toasts.some((t) => t.message === payload.message)) return;
        state.toasts.push(payload);
        if (state.toasts.length > MAX_TOASTS) state.toasts.shift();
      },
      prepare({ type = "info", message }) {
        return { payload: { id: nanoid(), type, message } };
      },
    },
    dismissToast(state, { payload: id }) {
      state.toasts = state.toasts.filter((t) => t.id !== id);
    },
  },
});

export const { showToast, dismissToast } = uiSlice.actions;
export default uiSlice.reducer;
