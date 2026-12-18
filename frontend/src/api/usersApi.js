/**
 * api/usersApi.js — profil, şifrə, admin istifadəçi idarəsi
 */

// baseApi — əsas API obyekti (baseApi.js). Endpoint-lər ona əlavə olunur.
import { baseApi } from "./baseApi";
// setCredentials — token (və istifadəçi) məlumatını auth state-ə yazır.
// userUpdated    — auth state-dəki istifadəçi məlumatını (məs. adı) yeniləyir.
import { setCredentials, userUpdated } from "../redux/authSlice";

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── MƏNİM PROFİLİM ─────────────────────────────────────
    getMe: build.query({
      // Cari (daxil olmuş) istifadəçinin məlumatı. Kim olduğunu server
      // Authorization header-indəki token-dən bilir, ona görə id lazım deyil.
      query: () => "/users/me",
      transformResponse: (res) => res.data.user,
      // "Me" tag-ı: updateMe bunu invalidate edəndə profil yenidən yüklənir.
      providesTags: ["Me"],
    }),

    // ── PROFİLİ YENİLƏ ─────────────────────────────────────
    updateMe: build.mutation({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      transformResponse: (res) => res.data.user,
      // getMe yenidən sorğulansın.
      invalidatesTags: ["Me"],
      // RTK Query keşi və auth slice ayrı yerlərdir. Məs. header-dəki ad auth
      // state-dən oxunursa, getMe-nin yenilənməsi oranı dəyişmir. Ona görə
      // uğurlu cavabdan sonra yeni ad auth state-ə də yazılır.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          // "data: user" — data user adı ilə götürülür (destructuring-də ad dəyişmə).
          const { data: user } = await queryFulfilled;
          // Yalnız name sinxronlaşdırılır.
          dispatch(userUpdated({ name: user.name }));
        } catch {
          /* komponent göstərir */
        }
      },
    }),

    // ── ŞİFRƏNİ DƏYİŞ ──────────────────────────────────────
    changePassword: build.mutation({
      // body adətən { currentPassword, newPassword } kimi olur.
      // Diqqət: URL "/auth/" ilə başlamadığı üçün baseQueryWithReauth burada
      // 401-i "digər 401" sayır və istifadəçini sistemdən çıxarır. Backend yanlış
      // cari şifrə üçün 401 qaytarırsa, istifadəçi çıxarılar. Ona görə backend
      // bu halda 400 və ya 422 qaytarmalıdır.
      query: (body) => ({ url: "/users/me/password", method: "PATCH", body }),
      transformResponse: (res) => res.data,
      // Şifrə dəyişəndə köhnə token-lər etibarsız olur (baseApi-də "şifrə
      // dəyişib" → çıxış). Server yeni access token qaytarır və o store-a
      // yazılır ki, istifadəçi bu cihazda sistemdən çıxmasın.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // Yalnız accessToken ötürülür. authSlice-dakı setCredentials
          // gəlməyən sahələri (məs. user) silmirsə, bu düzgün işləyir.
          dispatch(setCredentials({ accessToken: data.accessToken }));
        } catch {
          /* komponent göstərir */
        }
      },
    }),

    // ---- Admin ----

    // ── İSTİFADƏÇİLƏR SİYAHISI (admin) ─────────────────────
    getUsers: build.query({
      // params — axtarış, səhifə, filtr və s. Query string-ə çevrilir.
      query: (params) => ({ url: "/users", params }),
      transformResponse: (res) => ({ users: res.data.users, meta: res.meta }),
      // Siyahının tag-ı + hər istifadəçinin öz tag-ı (getProjects ilə eyni məntiq).
      providesTags: (result) => [
        { type: "User", id: "LIST" },
        ...(result?.users ?? []).map((u) => ({ type: "User", id: u._id })),
      ],
    }),

    // ── İSTİFADƏÇİNİ YENİLƏ (admin) ────────────────────────
    updateUser: build.mutation({
      // id URL-ə gedir, qalan sahələr (məs. rol, aktiv/bloklu statusu) body-yə.
      query: ({ id, ...body }) => ({
        url: `/users/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.user,
      // Həmin istifadəçi və bütün istifadəçi siyahıları yenilənir.
      invalidatesTags: (_r, _e, { id }) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),
  }),
});

// Avtomatik yaradılmış hook-lar.
// Ad qaydası: "use" + EndpointAdı (böyük hərflə) + "Query" / "Mutation".
// Nümunə:
//   const { data: me } = useGetMeQuery();
//   const [changePassword, { isLoading }] = useChangePasswordMutation();
//   await changePassword({ currentPassword, newPassword }).unwrap();
export const {
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} = usersApi;
