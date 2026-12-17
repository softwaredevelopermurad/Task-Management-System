/**
 * hooks/useAuth.js — cari istifadəçi və giriş vəziyyəti
 */
import { useSelector } from "react-redux";
import { selectAuthStatus, selectCurrentUser } from "../redux/authSlice";

export function useAuth() {
  const user = useSelector(selectCurrentUser);
  const status = useSelector(selectAuthStatus);

  return {
    user,
    status,
    isAuthenticated: status === "authenticated",
    isAdmin: user?.role === "admin",
  };
}
