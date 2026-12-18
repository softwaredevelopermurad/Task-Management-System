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

// createApi      — RTK Query-də API obyektini yaradan əsas funksiya.
// fetchBaseQuery — brauzerin fetch-i üzərində qurulmuş hazır, yüngül "baseQuery".
// "/react" ünvanından import olunur ki, hər endpoint üçün React hook-ları
// (useGetTasksQuery və s.) avtomatik yaradılsın.
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// loggedOut      — auth state-i təmizləyən action (istifadəçi çıxdı).
// setCredentials — yeni token və istifadəçi məlumatını auth state-ə yazan action.
import { loggedOut, setCredentials } from "../redux/authSlice";

// API_URL — bütün sorğuların əsas ünvanı.
// import.meta.env.VITE_API_URL — Vite-in mühit dəyişənidir (.env faylından gəlir).
// Vite brauzer koduna yalnız "VITE_" ilə başlayan dəyişənləri ötürür.
// Dəyişən yoxdursa "/api/v1" işlədilir. Bu, nisbi ünvandır: sorğu saytın öz
// domeninə gedir (məs. dev-də Vite proxy, prod-da eyni serverdəki backend).
// export edilir, çünki aşağıdakı refreshSession və başqa fayllar da onu işlədə bilər.
export const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

// ─────────────────────────────────────────────────────────────
// rawBaseQuery — "xam" (sadə) sorğu funksiyası. Token yeniləmə məntiqi
// burada YOXDUR. O, aşağıdakı baseQueryWithReauth-da bunun üzərinə qurulur.
// ─────────────────────────────────────────────────────────────
const rawBaseQuery = fetchBaseQuery({
  // Hər endpoint-in url-i bunun sonuna əlavə olunur: "/tasks" → "/api/v1/tasks".
  baseUrl: API_URL,
  // credentials: "include" — cookie-lər başqa domenə gedən sorğularda da göndərilir
  // (standart "same-origin" yalnız eyni domenə göndərir). Frontend və backend ayrı
  // domendədirsə, backend CORS-da credentials-ə icazə verməlidir.
  credentials: "include", // refresh token cookie-si göndərilsin
  // 15_000 = 15000 millisaniyə = 15 saniyə ("_" yalnız oxunuşu asanlaşdırır).
  // Vaxt bitəndə sorğu dayandırılır və error.status "TIMEOUT_ERROR" olur.
  timeout: 15_000,
  // Massivlər backend-in gözlədiyi kimi: ?status=todo&status=done (status=todo,done YOX)
  // Boş dəyərlər göndərilmir
  // paramsSerializer — "params" obyektini URL query string-ə çevirən öz funksiyamız.
  // Standart davranış massivi "todo,done" kimi birləşdirir, null-u isə "null"
  // mətni kimi göndərir. Bu funksiya hər ikisini düzəldir.
  paramsSerializer(params) {
    // URLSearchParams — query string yaratmaq üçün brauzerin hazır sinfi.
    // Xüsusi simvolları (boşluq, &, = və s.) özü kodlaşdırır.
    const search = new URLSearchParams();
    // Object.entries({ page: 1, status: ["todo"] }) → [["page", 1], ["status", ["todo"]]]
    for (const [key, value] of Object.entries(params)) {
      // Boş dəyərləri ötürürük ki, "?search=" kimi mənasız parametrlər getməsin.
      if (value === undefined || value === null || value === "") continue;
      // Massivdirsə, hər element eyni açarla ayrıca əlavə olunur:
      // ["todo", "done"] → status=todo&status=done
      if (Array.isArray(value))
        value.forEach((item) => search.append(key, item));
      // Qalan dəyərlər (rəqəm, boolean) mətnə çevrilib əlavə olunur.
      else search.append(key, String(value));
    }
    // "page=1&status=todo&status=done" qaytarır ("?" işarəsini fetchBaseQuery özü qoyur).
    return search.toString();
  },
  // prepareHeaders — HƏR sorğudan əvvəl çağırılır və header-ləri hazırlayır.
  // getState — Redux store-un cari vəziyyətini almaq üçündür.
  prepareHeaders(headers, { getState }) {
    // Cari access token auth slice-dan oxunur.
    const token = getState().auth.accessToken;
    // Token varsa, "Authorization: Bearer <token>" header-i qoyulur.
    // Yoxdursa (istifadəçi daxil olmayıb), header əlavə olunmur.
    if (token) headers.set("Authorization", `Bearer ${token}`);
    // Hazırlanmış header-lər geri qaytarılır.
    return headers;
  },
});

/* ---------------- Refresh (single-flight) ---------------- */

// refreshPromise — hazırda davam edən refresh sorğusunun Promise-i.
// Modul səviyyəsində (funksiyadan kənarda) yaradıldığı üçün BÜTÜN sorğular
// eyni dəyişəni görür. null "hazırda refresh getmir" deməkdir.
let refreshPromise = null;

// refreshSession-un nəticəsi üç cür olur:
//   'ok'           — yeni token alındı və store-a yazıldı
//   'unauthorized' — server refresh-i rədd etdi (cookie köhnəlib və ya ləğv olunub)
//   'network'      — serverə çatmaq olmadı (internet yoxdur, timeout və s.)
// export edilir ki, lazım olanda başqa yerdən də çağırılsın
// (məs. tətbiq açılanda sessiyanı bərpa etmək üçün).
/**
 * Refresh cookie ilə yeni access token alır.
 * @returns {Promise<'ok' | 'unauthorized' | 'network'>}
 */
export function refreshSession(dispatch) {
  // "??=" — "dəyişən null və ya undefined-dirsə, mənimsət" operatoru.
  //   • Refresh getmirsə (refreshPromise === null), yeni fetch başlayır.
  //   • Artıq gedirsə, yeni sorğu GÖNDƏRİLMİR, mövcud Promise qaytarılır.
  // Single-flight elə budur: 10 sorğu eyni anda çağırsa da bir refresh gedir,
  // hamısı eyni nəticəni gözləyir.
  //
  // Burada rawBaseQuery yox, birbaşa fetch işlədilir: refresh sorğusuna
  // köhnəlmiş access token və baseQueryWithReauth məntiqi lazım deyil,
  // ona yalnız refresh cookie-si lazımdır.
  refreshPromise ??= fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    // Refresh token cookie-də saxlanılır, bu onun göndərilməsi üçündür.
    credentials: "include",
    // fetch-in öz timeout-u yoxdur. AbortSignal.timeout 15 saniyədən sonra
    // sorğunu dayandırır, Promise reject olur və aşağıdakı .catch-ə düşür.
    signal: AbortSignal.timeout(15_000),
  })
    // Server cavab verdi (status nə olursa olsun: 200 də, 401 də bura gəlir).
    .then(async (res) => {
      // Cavab JSON kimi oxunur. JSON deyilsə (məs. proxy-nin HTML xəta səhifəsi),
      // xəta atılmır, sadəcə body = null olur.
      const body = await res.json().catch(() => null);
      // res.ok — status 200–299 aralığındadır.
      // body?.data?.accessToken — "?." zənciri: body və ya data yoxdursa
      // xəta vermir, undefined qaytarır.
      if (res.ok && body?.data?.accessToken) {
        // Yeni token (və istifadəçi məlumatı) store-a yazılır.
        // Bundan sonra prepareHeaders yeni token-i götürəcək.
        dispatch(setCredentials(body.data));
        return "ok";
      }
      // Server cavab verdi, amma token vermədi: sessiya bərpa olunmur.
      return "unauthorized";
    })
    // fetch özü xəta atdı: internet yoxdur, timeout, CORS və s.
    // 'network' halında baseQueryWithReauth istifadəçini çıxarmır,
    // çünki problem müvəqqəti ola bilər.
    .catch(() => "network")
    // Nəticə nə olursa olsun, refresh bitəndə dəyişən sıfırlanır ki,
    // token növbəti dəfə köhnələndə yeni refresh göndərilə bilsin.
    .finally(() => {
      refreshPromise = null;
    });

  // Hər çağırana eyni Promise qaytarılır (yeni başlayan və ya artıq davam edən).
  return refreshPromise;
}

/** Sessiyanı bitir: state və bütün keşlənmiş data təmizlənir */
export function forceLogout(dispatch) {
  // auth state sıfırlanır (token və istifadəçi silinir).
  dispatch(loggedOut());
  // RTK Query-nin bütün keşi silinir: saxlanılmış data, aktiv sorğular,
  // abunəliklər. Beləliklə növbəti daxil olan istifadəçi əvvəlkinin datasını görmür.
  // baseApi aşağıda təyin olunub, amma bu funksiya sonradan (işləmə zamanı)
  // çağırıldığı üçün problem yoxdur.
  dispatch(baseApi.util.resetApiState());
}

/* ---------------- Base query ---------------- */

// isAuthRequest — sorğunun /auth/... endpoint-inə getdiyini yoxlayır.
// args iki formada ola bilər:
//   • mətn:   "/dashboard"
//   • obyekt: { url: "/auth/login", method: "POST", body }
// Niyə lazımdır: /auth/login-də 401 "şifrə səhvdir" deməkdir. Bu halda
// token yeniləmək və ya istifadəçini çıxarmaq mənasızdır.
const isAuthRequest = (args) => {
  const url = typeof args === "string" ? args : args.url;
  return url.startsWith("/auth/");
};

// ─────────────────────────────────────────────────────────────
// baseQueryWithReauth — bütün endpoint-lərin istifadə etdiyi əsas sorğu funksiyası.
// rawBaseQuery-ni çağırır, 401 gələndə token-i yeniləyib sorğunu təkrarlayır.
// Parametrlər baseQuery-nin standart imzasıdır:
//   args         — endpoint-in query-sinin qaytardığı (url, method, body ...)
//   api          — { dispatch, getState, signal, ... } köməkçi obyekti
//   extraOptions — endpoint səviyyəsində əlavə seçimlər (burada sadəcə ötürülür)
// ─────────────────────────────────────────────────────────────
async function baseQueryWithReauth(args, api, extraOptions) {
  // Sorğu göndərilən andakı token yadda saxlanılır. Sonra bununla müqayisə
  // edib bilirik ki, biz gözləyərkən başqa sorğu token-i yeniləyibmi.
  const tokenBefore = api.getState().auth.accessToken;
  // Əsl sorğu.
  let result = await rawBaseQuery(args, api, extraOptions);

  // Xəta 401 deyilsə (uğurlu cavab, 404, 500 və s.) və ya bu /auth/ sorğusudursa,
  // nəticə olduğu kimi qaytarılır. Uğurlu cavabda result.error yoxdur,
  // "?." sayəsində undefined !== 401 alınır və funksiya burada bitir.
  if (result.error?.status !== 401 || isAuthRequest(args)) return result;

  // Backend xəta kodunu { error: { code: "TOKEN_EXPIRED", ... } } formasında göndərir.
  const code = result.error.data?.error?.code;

  // Access token-in sadəcə vaxtı bitib, deməli yeniləmək olar.
  if (code === "TOKEN_EXPIRED") {
    // Başqa sorğu artıq token-i yeniləyibsə, sadəcə təkrarla
    const tokenNow = api.getState().auth.accessToken;
    //   • Token dəyişibsə, kimsə artıq yeniləyib: "ok" sayılır.
    //   • Dəyişməyibsə, refreshSession çağırılır (gedən refresh varsa,
    //     o da yenisini göndərmir, həmin refresh-i gözləyir).
    const outcome =
      tokenNow && tokenNow !== tokenBefore
        ? "ok"
        : await refreshSession(api.dispatch);

    // Yeni token var: eyni sorğu təkrar göndərilir (prepareHeaders yeni token-i qoyur).
    // Burada rawBaseQuery çağırıldığı üçün sonsuz dövrə yaranmır: təkrar sorğu
    // yenə 401 alsa, ikinci dəfə refresh edilmir.
    if (outcome === "ok") return rawBaseQuery(args, api, extraOptions);
    // Refresh rədd olundu: sessiya bitib, istifadəçi çıxarılır.
    if (outcome === "unauthorized") forceLogout(api.dispatch);
    // "network" halında çıxış edilmir (internet qayıdanda hər şey işləyə bilər),
    // komponentə sadəcə ilkin 401 xətası qaytarılır.
    return result;
  }

  // Digər 401-lər (istifadəçi bloklanıb, şifrə dəyişib, token etibarsızdır) → çıxış
  forceLogout(api.dispatch);
  // Komponent yenə də xətanı alır (məs. mesaj göstərmək üçün).
  return result;
}

/* ---------------- API ---------------- */

// ─────────────────────────────────────────────────────────────
// baseApi — tətbiqin YEGANƏ RTK Query API obyekti. Digər fayllar
// (authApi, tasksApi, ...) öz endpoint-lərini injectEndpoints ilə buna əlavə edir.
// Store faylında baseApi.reducer və baseApi.middleware qoşulmalıdır.
// ─────────────────────────────────────────────────────────────
export const baseApi = createApi({
  // Redux store-da bu API-nin state-inin saxlandığı açar: state.api
  reducerPath: "api",
  // Bütün sorğular token yeniləmə məntiqi olan funksiyadan keçir.
  baseQuery: baseQueryWithReauth,
  // Keş "tag"-larının adları. providesTags / invalidatesTags-da işlədilən
  // hər tip burada elan olunmalıdır.
  // Məntiq: query "mən bu tag-ı təmin edirəm" deyir (providesTags),
  // mutation "bu tag köhnəldi" deyir (invalidatesTags), və həmin query-lər
  // avtomatik yenidən sorğulanır.
  tagTypes: [
    // Cari istifadəçinin profili (usersApi → getMe)
    "Me",
    // Admin paneldəki istifadəçilər (usersApi → getUsers)
    "User",
    // Layihələr (projectsApi)
    "Project",
    // Layihə statistikası — layihənin özündən ayrı yenilənir
    "ProjectStats",
    // Tapşırıqlar (tasksApi)
    "Task",
    // Şərhlər — id kimi tapşırığın id-si işlədilir (commentsApi)
    "Comment",
    // Ana səhifə xülasəsi (dashboardApi)
    "Dashboard",
  ],
  // Endpoint-lər api/ qovluğundakı digər fayllarda injectEndpoints ilə əlavə olunur
  endpoints: () => ({}),
  // Datanı istifadə edən son komponent ekrandan çıxandan sonra keş 60 saniyə
  // saxlanır. Bu müddətdə həmin səhifəyə qayıtsanız, data dərhal keşdən göstərilir.
  // (RTK Query-nin standart dəyəri də 60-dır, burada açıq yazılıb.)
  keepUnusedDataFor: 60,
  // İnternet kəsilib qayıdanda aktiv query-lər avtomatik yenilənir.
  // Diqqət: bunun işləməsi üçün store faylında setupListeners(store.dispatch)
  // çağırılmalıdır, əks halda bu seçim heç nə etmir.
  refetchOnReconnect: true,
});
