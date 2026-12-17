/**
 * hooks/useDebounce.js
 * ------------------------------------------------------------
 * Axtarış sahəsinə yazanda hər hərfə sorğu getməsin:
 * istifadəçi yazmağı dayandırandan 400 ms sonra dəyər yenilənir.
 */
import { useEffect, useState } from "react";

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
