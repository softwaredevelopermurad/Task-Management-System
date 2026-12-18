/**
 * api/commentsApi.js — tapşırıq şərhləri
 */

// baseApi — createApi ilə yaradılmış əsas API (baseApi.js). Endpoint-lər ona əlavə olunur.
import { baseApi } from "./baseApi";

// tag — bir tapşırığın şərhlərinə aid keş tag-ını yaradır.
// Diqqət: id kimi şərhin yox, TAPŞIRIĞIN id-si (taskId) işlədilir.
// Yəni bir tapşırığın bütün şərhləri bir tag altındadır: hər hansı şərh
// əlavə olunanda, dəyişəndə və ya silinəndə həmin tapşırığın şərh siyahısı
// bütövlükdə yenidən yüklənir.
// Nümunə: tag("abc") → { type: "Comment", id: "abc" }
const tag = (taskId) => ({ type: "Comment", id: taskId });

export const commentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── ŞƏRHLƏRİ GƏTİR ─────────────────────────────────────
    // build.query — məlumat oxumaq üçündür (GET), nəticə keşlənir.
    getComments: build.query({
      // Argument obyektdir. page və limit verilməsə, standart dəyərlər işləyir:
      // page = 1, limit = 100 (destructuring-də default dəyər).
      // method yazılmayıb, deməli standart olaraq GET-dir.
      query: ({ taskId, page = 1, limit = 100 }) => ({
        url: `/tasks/${taskId}/comments`,
        // params query string-ə çevrilir: ?page=1&limit=100
        // (baseApi-dəki paramsSerializer vasitəsilə).
        params: { page, limit },
      }),
      // Server cavabından lazım olanlar seçilib yeni obyekt düzəldilir:
      //   comments — şərhlər massivi (res.data-nın içindədir)
      //   meta     — adətən səhifələmə məlumatı (cəmi say, səhifə və s.),
      //              cavabın kökündədir
      // Komponentdə: data.comments, data.meta
      transformResponse: (res) => ({
        comments: res.data.comments,
        meta: res.meta,
      }),
      // providesTags — "bu keş qeydi hansı tag-a aiddir".
      // Funksiya üç parametr alır: (nəticə, xəta, argument).
      // İlk ikisi lazım deyil (_r, _e), argumentdən isə taskId götürülür.
      // Nəticədə bu siyahı { type: "Comment", id: taskId } tag-ına bağlanır.
      providesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),

    // ── ŞƏRH ƏLAVƏ ET ──────────────────────────────────────
    addComment: build.mutation({
      // taskId URL-ə gedir, serverə body kimi yalnız { content } göndərilir.
      query: ({ taskId, content }) => ({
        url: `/tasks/${taskId}/comments`,
        method: "POST",
        body: { content },
      }),
      // Mutation bitəndən sonra həmin tapşırığın Comment tag-ı "köhnəlmiş"
      // sayılır. Bu tag-ı təmin edən getComments avtomatik yenidən sorğulanır
      // və yeni şərh siyahıda görünür.
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),

    // ── ŞƏRHİ DÜZƏLT ───────────────────────────────────────
    updateComment: build.mutation({
      // PATCH — qismən yeniləmə: yalnız göndərilən sahə (content) dəyişir.
      // URL-də həm tapşırığın, həm də şərhin id-si var.
      query: ({ taskId, commentId, content }) => ({
        url: `/tasks/${taskId}/comments/${commentId}`,
        method: "PATCH",
        body: { content },
      }),
      // taskId burada da lazımdır: hansı tapşırığın şərh siyahısı yenilənsin.
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),

    // ── ŞƏRHİ SİL ──────────────────────────────────────────
    deleteComment: build.mutation({
      // DELETE sorğusunda body yoxdur, lazım olan hər şey URL-dədir.
      query: ({ taskId, commentId }) => ({
        url: `/tasks/${taskId}/comments/${commentId}`,
        method: "DELETE",
      }),
      // Silinəndən sonra siyahı yenilənir və şərh ekrandan yox olur.
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),
  }),
});

// Avtomatik yaradılmış hook-lar.
// Ad qaydası: "use" + EndpointAdı (böyük hərflə) + "Query" / "Mutation".
//   useGetCommentsQuery      → { data, isLoading, isFetching, error, refetch }
//   useAddCommentMutation    → [addComment, { isLoading, error, ... }]
//   useUpdateCommentMutation, useDeleteCommentMutation — eyni qayda ilə
export const {
  useGetCommentsQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = commentsApi;

// ─────────────────────────────────────────────────────────────
// İSTİFADƏ NÜMUNƏSİ (komponentdə):
//
//   const { data, isLoading } = useGetCommentsQuery({ taskId });
//   const [addComment, { isLoading: sending }] = useAddCommentMutation();
//
//   await addComment({ taskId, content: "Hazırdır" }).unwrap();
//   // getComments özü yenidən yüklənir, əlavə heç nə etmək lazım deyil.
// ─────────────────────────────────────────────────────────────
