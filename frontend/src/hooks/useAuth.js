/**
 * hooks/useAuth.js — cari istifadəçi və giriş vəziyyəti
 */
import { useSelector } from "react-redux";
import { selectAuthStatus, selectCurrentUser } from "../redux/authSlice";

// Komponentlərdə: const { user, isAdmin } = useAuth().
// useSelector — store-dan dəyər oxuyur və o dəyər dəyişəndə komponenti yenidən render edir.
export function useAuth() {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);

  return {
    user,
    status,
    // Hesablanan (törəmə) dəyərlər — store-da ayrıca saxlanılmır.
    isAuthenticated: status === "authenticated",
    isAdmin: user?.role === "admin",
  };
}
