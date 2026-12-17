/**
 * hooks/useToast.js
 * ------------------------------------------------------------
 * const toast = useToast()
 * toast.success('Yadda saxlanıldı')
 * toast.error(error)   ← RTK Query xətasını da birbaşa qəbul edir
 */
import { useMemo } from "react";
import { useDispatch } from "react-redux";
import { showToast } from "../redux/uiSlice";
import { getErrorMessage } from "../utils/errors";

export function useToast() {
  const dispatch = useDispatch();

  return useMemo(
    () => ({
      success: (message) => dispatch(showToast({ type: "success", message })),
      info: (message) => dispatch(showToast({ type: "info", message })),
      error: (errorOrMessage) =>
        dispatch(
          showToast({
            type: "error",
            message:
              typeof errorOrMessage === "string"
                ? errorOrMessage
                : getErrorMessage(errorOrMessage),
          }),
        ),
    }),
    [dispatch],
  );
}
