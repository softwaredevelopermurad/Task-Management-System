/**
 * api/dashboardApi.js — ana səhifə xülasəsi
 */

// baseApi — əsas API obyekti (baseApi.js). Endpoint-lər ona əlavə olunur.
import { baseApi } from "./baseApi";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── ANA SƏHİFƏ XÜLASƏSİ ────────────────────────────────
    getDashboard: build.query({
      // query mətn qaytaranda bu, sadə GET sorğusudur: GET /api/v1/dashboard.
      // Argument yoxdur, ona görə () => ... yazılıb.
      query: () => "/dashboard",
      // Server cavabının yalnız "data" hissəsi götürülür.
      transformResponse: (res) => res.data,
      // Burada tag sadə mətndir ("Dashboard"), id yoxdur.
      // invalidatesTags-ında "Dashboard" olan hər mutation (layihə yaratmaq və
      // silmək, üzv çıxarmaq, tapşırıq yaratmaq, dəyişmək və silmək) bu sorğunu
      // avtomatik yeniləyir. Ana səhifədəki rəqəmlər beləcə aktual qalır.
      providesTags: ["Dashboard"],
    }),
  }),
});

// Hook: const { data, isLoading, error } = useGetDashboardQuery();
// Argument lazım deyil.
export const { useGetDashboardQuery } = dashboardApi;
