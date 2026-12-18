/**
 * hooks/useDocumentTitle.js — brauzer tabının başlığı
 */
import { useEffect } from "react";

// Nümunə: useDocumentTitle("Layihələr") → tabda "Layihələr · TaskFlow".
export function useDocumentTitle(title) {
  useEffect(() => {
    // Başlıq verilməyibsə sadəcə "TaskFlow".
    document.title = title ? `${title} · TaskFlow` : "TaskFlow";
  }, [title]);
}
