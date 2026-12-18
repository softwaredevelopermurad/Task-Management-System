/**
 * api/authApi.js — qeydiyyat, giriş, çıxış
 */

// ─────────────────────────────────────────────────────────────
// Bu fayl RTK Query ilə autentifikasiya (auth) endpoint-lərini yaradır:
//   • login      — giriş
//   • register   — qeydiyyat
//   • logout     — yalnız bu cihazdan çıxış
//   • logoutAll  — bütün cihazlardan (bütün sessiyalardan) çıxış
// Yeni createApi açılmır. Endpoint-lər mövcud baseApi-yə əlavə olunur ("inject").
// ─────────────────────────────────────────────────────────────

// baseApi     — createApi() ilə yaradılmış əsas API obyekti
//               (baseUrl, header-lər, token əlavə etmək və s. orada qurulub).
// forceLogout — baseApi faylındakı köməkçi funksiya. Adından göründüyü kimi
//               istifadəçini məcburi çıxarır (adətən Redux-dakı auth state-i
//               təmizləyir və RTK Query keşini sıfırlayır).
import { baseApi, forceLogout } from "./baseApi";

// setCredentials — authSlice-dakı action creator. Serverdən gələn istifadəçi
// məlumatını və token(lər)i Redux store-a yazır.
import { setCredentials } from "../redux/authSlice";

// ─────────────────────────────────────────────────────────────
// storeCredentials — login və register-in ortaq onQueryStarted funksiyası.
//
// onQueryStarted RTK Query-nin "lifecycle" funksiyasıdır və sorğu
// GÖNDƏRİLƏN anda çağırılır. İki parametr alır:
//   1) _arg — mutation-a verilən argument (məs. { email, password }).
//      Burada ona ehtiyac yoxdur. Adın əvvəlindəki "_" "bu parametr
//      istifadə olunmur" mənasını verən ümumi qaydadır.
//   2) lifecycle obyekti. İçindən bizə lazım olanları çıxarırıq:
//        • dispatch       — Redux-a action göndərmək üçün
//        • queryFulfilled — sorğu bitəndə resolve və ya reject olan Promise
// ─────────────────────────────────────────────────────────────
async function storeCredentials(_arg, { dispatch, queryFulfilled }) {
  try {
    // Sorğunun bitməsini gözləyirik. Uğurlu olsa, queryFulfilled
    // { data, meta } qaytarır. Buradakı "data" artıq aşağıdakı
    // transformResponse-dan keçib, yəni bu, res.data-dır.
    const { data } = await queryFulfilled;

    // Gələn istifadəçi və token məlumatını Redux store-a yazırıq.
    // Bundan sonra istifadəçi "daxil olmuş" sayılır.
    dispatch(setCredentials(data));
  } catch {
    // Sorğu uğursuz olanda (401, 422, şəbəkə xətası və s.)
    // queryFulfilled reject olur və icra bura gəlir.
    // Burada heç nə etmirik, çünki xəta onsuz da komponentə çatır:
    // hook-un nəticəsindəki error / isError ilə, ya da .unwrap() ilə.
    // try/catch olmasaydı, "unhandled promise rejection" xəbərdarlığı alardıq.
    // "catch {" — parametrsiz catch-dir (ES2019). Xəta obyekti lazım deyil.
    // Xətanı komponent özü göstərir
  }
}

// ─────────────────────────────────────────────────────────────
// clearSession — logout və logoutAll-un ortaq onQueryStarted funksiyası.
// Məqsəd: server nə cavab verirsə versin, istifadəçi lokal olaraq
// MÜTLƏQ çıxış etsin.
// ─────────────────────────────────────────────────────────────
async function clearSession(_arg, { dispatch, queryFulfilled }) {
  try {
    // Serverə gedən çıxış sorğusunun bitməsini gözləyirik, ki server
    // token-i (refresh token-i) ləğv edə bilsin.
    // Cavabdakı data lazım deyil, ona görə heç bir dəyişənə yazmırıq.
    await queryFulfilled;
  } catch {
    // Server xəta qaytarsa və ya heç cavab verməsə belə
    // (token köhnəlib, internet yoxdur və s.) bu xətaya fikir vermirik.
    // İstifadəçi çıxış düyməsini basandan sonra daxildə qalmamalıdır.
    // Server cavab verməsə də lokal olaraq çıxırıq
  } finally {
    // finally bloku həm uğurda, həm də xətada İŞLƏYİR.
    // Yəni nəticə nə olursa olsun, lokal sessiya təmizlənir.
    // dispatch-i ötürürük ki, forceLogout özü Redux-a action göndərə bilsin.
    forceLogout(dispatch);
  }
}

// ─────────────────────────────────────────────────────────────
// baseApi.injectEndpoints mövcud baseApi-yə yeni endpoint-lər əlavə edir.
// Faydası: endpoint-ləri bir böyük faylda yığmaq əvəzinə mövzuya görə
// (auth, products, users ...) ayrı fayllara bölmək olur. Hamısı yenə də
// eyni keşi, eyni baseUrl-i və eyni middleware-i istifadə edir.
//
// "build" endpoint yaratmaq üçün köməkçi obyektdir:
//   • build.query    — məlumat OXUMAQ üçün (GET). Nəticə keşlənir.
//   • build.mutation — məlumatı DƏYİŞMƏK üçün (POST/PUT/DELETE). Keşlənmir.
// Giriş, qeydiyyat və çıxış serverdə vəziyyəti dəyişdiyi üçün
// dördü də mutation-dır.
// ─────────────────────────────────────────────────────────────
export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── GİRİŞ ──────────────────────────────────────────────
    login: build.mutation({
      // query sorğunun necə qurulacağını göstərir.
      // body — komponentdə login(...) çağırılanda verilən obyekt,
      // məs. { email, password }. fetchBaseQuery onu avtomatik JSON-a
      // çevirib göndərir. url baseApi-dəki baseUrl-in sonuna əlavə olunur.
      query: (body) => ({ url: "/auth/login", method: "POST", body }),

      // transformResponse server cavabını hook-a və keşə çatmamış dəyişir.
      // Server lazımi məlumatı cavabın "data" sahəsinə qoyur, ona görə
      // yalnız o hissəni götürürük. Nəticədə həm komponent, həm də
      // storeCredentials birbaşa res.data-nı alır.
      transformResponse: (res) => res.data,

      // Sorğu başlayanda storeCredentials işə düşür və cavab uğurlu
      // gələndə istifadəçini Redux-a yazır.
      onQueryStarted: storeCredentials,
    }),

    // ── QEYDİYYAT ──────────────────────────────────────────
    register: build.mutation({
      // body — qeydiyyat formunun məlumatı (məs. { name, email, password }).
      query: (body) => ({ url: "/auth/register", method: "POST", body }),

      // login-dəki kimi, cavabdan yalnız "data" hissəsini götürürük.
      transformResponse: (res) => res.data,

      // Qeydiyyatdan sonra server token qaytardığı üçün istifadəçi
      // dərhal daxil olmuş sayılır. Eyni storeCredentials istifadə olunur.
      onQueryStarted: storeCredentials,
    }),

    // ── ÇIXIŞ (yalnız bu cihaz) ────────────────────────────
    logout: build.mutation({
      // Arqument yoxdur, () => ... yazılıb. Komponentdə logout() kimi çağırılır.
      // Body göndərilmir. Server hansı sessiyanın bağlanacağını adətən
      // token-dən (header və ya cookie) tanıyır.
      query: () => ({ url: "/auth/logout", method: "POST" }),

      // Cavabdakı data lazım olmadığı üçün transformResponse yoxdur.
      // clearSession nəticədən asılı olmayaraq lokal sessiyanı təmizləyir.
      onQueryStarted: clearSession,
    }),

    // ── ÇIXIŞ (bütün cihazlar) ─────────────────────────────
    logoutAll: build.mutation({
      // Server bu istifadəçinin BÜTÜN sessiyalarını (bütün cihazlardakı
      // token-ləri) ləğv edir. Məs. "Hər yerdən çıx" düyməsi üçün.
      query: () => ({ url: "/auth/logout-all", method: "POST" }),

      // Bu cihazda da eyni şəkildə lokal çıxış edilir.
      onQueryStarted: clearSession,
    }),
  }),
});

// ─────────────────────────────────────────────────────────────
// RTK Query hər endpoint üçün avtomatik React hook yaradır.
// Ad qaydası: "use" + EndpointAdı (böyük hərflə) + "Mutation" / "Query".
//   login     → useLoginMutation
//   register  → useRegisterMutation
//   logout    → useLogoutMutation
//   logoutAll → useLogoutAllMutation
// Mutation hook-u massiv qaytarır: [çağırış funksiyası, nəticə obyekti].
// Nəticə obyektində isLoading, isSuccess, isError, error, data və s. var.
// ─────────────────────────────────────────────────────────────
export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useLogoutAllMutation,
} = authApi;

// ─────────────────────────────────────────────────────────────
// İSTİFADƏ NÜMUNƏSİ (komponentdə):
//
//   const [login, { isLoading, error }] = useLoginMutation();
//
//   const handleSubmit = async (values) => {
//     try {
//       await login(values).unwrap(); // xəta olsa, catch-ə düşür
//       navigate("/");                // setCredentials artıq işləyib
//     } catch (err) {
//       // Serverin xəta mesajını burada göstəririk, çünki
//       // storeCredentials xətanı göstərmir, bu iş komponentindir.
//     }
//   };
//
//   const [logout] = useLogoutMutation();
//   <button onClick={() => logout()}>Çıxış</button>
// ─────────────────────────────────────────────────────────────
