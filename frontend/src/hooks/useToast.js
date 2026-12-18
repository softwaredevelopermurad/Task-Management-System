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

// dispatch — Redux-a action göndərmək üçün.
export function useToast() {
  const dispatch = useDispatch();

  // useMemo — obyekt bir dəfə yaradılır (dispatch dəyişmir). Beləliklə toast-u useEffect-in
  // asılılıqlarına qoymaq təhlükəsizdir: hər render-də "yeni" obyekt yaranmır.
  return useMemo(
    () => ({
      success: (message) => dispatch(showToast({ type: "success", message })),
      info: (message) => dispatch(showToast({ type: "info", message })),
      // Mətn gəlsə olduğu kimi göstərilir, RTK Query xətası gəlsə getErrorMessage ilə oxunaqlı mesaja çevrilir.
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
