/**
 * api/baseApi.js
 * ------------------------------------------------------------
 * Bütün server sorğularının mərkəzi (RTK Query).
 *
 *  - Hər sorğuya avtomatik "Authorization: Bearer <token>" əlavə olunur
 *  - Access token-in vaxtı bitəndə (401 TOKEN_EXPIRED) avtomatik yenilənir
 *    və sorğu təkrarlanır — istifadəçi heç nə hiss etmir
 *  - Eyni anda 10 sorğu 401 alsa belə, refresh YALNIZ BİR DƏFƏ göndərilir
 *    (single-flight). Backend refresh token-i hər dəfə dəyişdiyi üçün bu vacibdir.
 *  - 15 saniyə timeout: server cavab verməsə, interfeys "donmur"
 *  - Eyni data təkrar istənəndə keşdən gəlir, dublikat sorğu getmir
 */
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { loggedOut, setCredentials } from "../redux/authSlice";

export const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: "include", // refresh token cookie-si göndərilsin
  timeout: 15_000,
  // Massivlər backend-in gözlədiyi kimi: ?status=todo&status=done (status=todo,done YOX)
  // Boş dəyərlər göndərilmir
  paramsSerializer(params) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      if (Array.isArray(value))
        value.forEach((item) => search.append(key, item));
      else search.append(key, String(value));
    }
    return search.toString();
  },
  prepareHeaders(headers, { getState }) {
    const token = getState().auth.accessToken;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/* ---------------- Refresh (single-flight) ---------------- */

let refreshPromise = null;

/**
 * Refresh cookie ilə yeni access token alır.
 * @returns {Promise<'ok' | 'unauthorized' | 'network'>}
 */
export function refreshSession(dispatch) {
  refreshPromise ??= fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    signal: AbortSignal.timeout(15_000),
  })
    .then(async (res) => {
      const body = await res.json().catch(() => null);
      if (res.ok && body?.data?.accessToken) {
        dispatch(setCredentials(body.data));
        return "ok";
      }
      return "unauthorized";
    })
    .catch(() => "network")
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

/** Sessiyanı bitir: state və bütün keşlənmiş data təmizlənir */
export function forceLogout(dispatch) {
  dispatch(loggedOut());
  dispatch(baseApi.util.resetApiState());
}

/* ---------------- Base query ---------------- */

const isAuthRequest = (args) => {
  const url = typeof args === "string" ? args : args.url;
  return url.startsWith("/auth/");
};

async function baseQueryWithReauth(args, api, extraOptions) {
  const tokenBefore = api.getState().auth.accessToken;
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401 || isAuthRequest(args)) return result;

  const code = result.error.data?.error?.code;

  if (code === "TOKEN_EXPIRED") {
    // Başqa sorğu artıq token-i yeniləyibsə, sadəcə təkrarla
    const tokenNow = api.getState().auth.accessToken;
    const outcome =
      tokenNow && tokenNow !== tokenBefore
        ? "ok"
        : await refreshSession(api.dispatch);

    if (outcome === "ok") return rawBaseQuery(args, api, extraOptions);
    if (outcome === "unauthorized") forceLogout(api.dispatch);
    return result;
  }

  // Digər 401-lər (istifadəçi bloklanıb, şifrə dəyişib, token etibarsızdır) → çıxış
  forceLogout(api.dispatch);
  return result;
}

/* ---------------- API ---------------- */

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Me",
    "User",
    "Project",
    "ProjectStats",
    "Task",
    "Comment",
    "Dashboard",
  ],
  // Endpoint-lər api/ qovluğundakı digər fayllarda injectEndpoints ilə əlavə olunur
  endpoints: () => ({}),
  keepUnusedDataFor: 60,
  refetchOnReconnect: true,
});
