/**
 * hooks/useDebounce.js
 * ------------------------------------------------------------
 * Axtarış sahəsinə yazanda hər hərfə sorğu getməsin:
 * istifadəçi yazmağı dayandırandan 400 ms sonra dəyər yenilənir.
 */
import { useEffect, useState } from "react";

// Nümunə: const debouncedSearch = useDebounce(search)
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  // value hər dəyişəndə yeni taymer qurulur, əvvəlki taymer isə cleanup-da silinir.
  // Yəni istifadəçi yazdıqca taymer sıfırlanır — dəyər yalnız 400 ms fasilədən sonra yenilənir.
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
