/**
 * api/projectsApi.js — layihələr, üzvlər, statistika
 */

// baseApi — əsas API obyekti (baseApi.js). Endpoint-lər ona əlavə olunur.
import { baseApi } from "./baseApi";

// projectTag — konkret bir layihənin tag-ı: projectTag("p1") → { type: "Project", id: "p1" }
const projectTag = (id) => ({ type: "Project", id });
// LIST — layihə SİYAHISININ öz tag-ı. "LIST" əsl id deyil, ümumi qəbul olunmuş addır.
// Lazımdır, çünki yeni layihə yaradılanda keşdə onun hələ tag-ı olmur.
// Siyahının yenilənməsi üçün siyahının öz tag-ını invalidate etmək lazımdır.
const LIST = { type: "Project", id: "LIST" };

export const projectsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── LAYİHƏLƏR SİYAHISI ─────────────────────────────────
    getProjects: build.query({
      // params komponentdən gəlir (məs. { search, page }) və olduğu kimi
      // query string-ə çevrilir: /projects?search=abc&page=2
      // Hər fərqli params dəsti keşdə ayrıca qeyd kimi saxlanır.
      query: (params) => ({ url: "/projects", params }),
      // { projects, meta } formasına salınır: siyahı + səhifələmə məlumatı.
      transformResponse: (res) => ({
        projects: res.data.projects,
        meta: res.meta,
      }),
      // Bu siyahı həm LIST tag-ını, həm də içindəki HƏR layihənin öz tag-ını
      // təmin edir. Beləliklə tək bir layihə dəyişəndə (projectTag(id)
      // invalidate olunanda) həmin layihəni göstərən siyahılar da yenilənir.
      // result?.projects ?? [] — xəta olanda result undefined olur. Onda boş
      // massiv götürülür ki, .map xəta verməsin.
      providesTags: (result) => [
        LIST,
        // "_id" — MongoDB-nin id sahəsi.
        ...(result?.projects ?? []).map((p) => projectTag(p._id)),
      ],
    }),

    // ── TƏK LAYİHƏ ─────────────────────────────────────────
    getProject: build.query({
      // Argument sadəcə id-dir: useGetProjectQuery(id). Mətn qaytarıldığı üçün GET-dir.
      query: (id) => `/projects/${id}`,
      // myRole — cari istifadəçinin bu layihədəki rolu
      // (məs. hansı düymələrin göstəriləcəyini bilmək üçün).
      transformResponse: (res) => res.data, // { project, myRole }
      // Üçüncü parametr (argument) burada id-nin özüdür.
      providesTags: (_r, _e, id) => [projectTag(id)],
    }),

    // ── LAYİHƏ STATİSTİKASI ────────────────────────────────
    getProjectStats: build.query({
      query: (id) => `/projects/${id}/stats`,
      transformResponse: (res) => res.data,
      // Ayrıca "ProjectStats" tipi: statistika layihənin özündən asılı olmadan
      // yenilənə bilir. Məs. tapşırıq dəyişəndə (tasksApi → relatedTags)
      // yalnız statistika yenilənir, layihə məlumatı yox.
      providesTags: (_r, _e, id) => [{ type: "ProjectStats", id }],
    }),

    // ── LAYİHƏ YARAT ───────────────────────────────────────
    createProject: build.mutation({
      query: (body) => ({ url: "/projects", method: "POST", body }),
      // Yaradılmış layihənin özü qaytarılır. Məs. yaradandan sonra onun
      // səhifəsinə keçmək üçün:
      //   const project = await createProject(values).unwrap();
      //   navigate(`/projects/${project._id}`);
      transformResponse: (res) => res.data.project,
      // Argumentə ehtiyac olmadığı üçün funksiya yox, sadə massiv yazılıb.
      // Layihə siyahısı və ana səhifə yenilənir.
      invalidatesTags: [LIST, "Dashboard"],
    }),

    // ── LAYİHƏNİ YENİLƏ ────────────────────────────────────
    updateProject: build.mutation({
      // { id, ...body } — "rest" sintaksisi: id ayrılır (URL-ə gedir),
      // qalan bütün sahələr body-yə yığılır.
      // updateProject({ id: "p1", name: "Yeni ad" })
      //   → PATCH /projects/p1, body: { name: "Yeni ad" }
      query: ({ id, ...body }) => ({
        url: `/projects/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.project,
      // projectTag(id) — həmin layihənin səhifəsi və onu göstərən siyahılar yenilənir.
      // LIST — bütün siyahılar da yenilənir (məs. status dəyişib və layihə indi
      // başqa filtrə düşməlidir, ya da sıralama dəyişib).
      invalidatesTags: (_r, _e, { id }) => [projectTag(id), LIST],
    }),

    // ── LAYİHƏNİ SİL ───────────────────────────────────────
    deleteProject: build.mutation({
      query: (id) => ({ url: `/projects/${id}`, method: "DELETE" }),
      // Layihə siyahısı, tapşırıq siyahıları (layihə ilə birlikdə onun tapşırıqları
      // da siyahılardan çıxmalıdır) və ana səhifə yenilənir.
      // projectTag(id) burada yoxdur. Ehtimal ki, tasksApi-dəki deleteTask ilə
      // eyni səbəbdən: silinmiş layihənin açıq səhifəsi yenidən sorğu atıb 404 almasın.
      invalidatesTags: [LIST, { type: "Task", id: "LIST" }, "Dashboard"],
    }),

    // ---- Üzvlər ----

    // ── ÜZV ƏLAVƏ ET ───────────────────────────────────────
    addMember: build.mutation({
      // projectId URL-ə gedir, qalan sahələr (məs. istifadəçi və rol) body-yə.
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}/members`,
        method: "POST",
        body,
      }),
      // Layihənin səhifəsi (üzvlər siyahısı) və layihə siyahısı
      // (məs. kartlardakı üzv sayı) yenilənir.
      invalidatesTags: (_r, _e, { projectId }) => [projectTag(projectId), LIST],
    }),

    // ── ÜZVÜN ROLUNU DƏYİŞ ─────────────────────────────────
    updateMemberRole: build.mutation({
      // URL-də layihənin və istifadəçinin id-si, body-də yalnız yeni rol.
      query: ({ projectId, userId, role }) => ({
        url: `/projects/${projectId}/members/${userId}`,
        method: "PATCH",
        body: { role },
      }),
      // Rol əsasən layihə səhifəsində görünür, ona görə yalnız həmin layihə yenilənir.
      invalidatesTags: (_r, _e, { projectId }) => [projectTag(projectId)],
    }),

    // ── ÜZVÜ ÇIXAR ─────────────────────────────────────────
    removeMember: build.mutation({
      query: ({ projectId, userId }) => ({
        url: `/projects/${projectId}/members/${userId}`,
        method: "DELETE",
      }),
      // Ən geniş təsirli əməliyyat: layihə, layihə siyahısı, tapşırıq siyahıları
      // (çıxarılan üzvün tapşırıqları dəyişə bilər) və ana səhifə yenilənir.
      invalidatesTags: (_r, _e, { projectId }) => [
        projectTag(projectId),
        LIST,
        { type: "Task", id: "LIST" },
        "Dashboard",
      ],
    }),
  }),
});

// Avtomatik yaradılmış hook-lar.
// Ad qaydası: "use" + EndpointAdı (böyük hərflə) + "Query" / "Mutation".
// Query hook-u:    const { data, isLoading, error } = useGetProjectQuery(id);
// Mutation hook-u: const [createProject, { isLoading }] = useCreateProjectMutation();
export const {
  useGetProjectsQuery,
  useGetProjectQuery,
  useGetProjectStatsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useAddMemberMutation,
  useUpdateMemberRoleMutation,
  useRemoveMemberMutation,
} = projectsApi;
