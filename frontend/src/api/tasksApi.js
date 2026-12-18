/**
 * api/tasksApi.js — tapşırıqlar
 *
 * updateTask "optimistic update" edir: məsələn Kanban-da kartı sürüşdürəndə
 * dəyişiklik ekranda DƏRHAL görünür, server cavabını gözləmir.
 * Server xəta qaytarsa, dəyişiklik avtomatik geri qaytarılır.
 */

// baseApi — əsas API obyekti (baseApi.js). Endpoint-lər ona əlavə olunur.
import { baseApi } from "./baseApi";

// LIST — tapşırıq SİYAHILARININ ümumi tag-ı (yeni tapşırıq yaradılanda
// siyahıların yenilənməsi üçün).
const LIST = { type: "Task", id: "LIST" };

// Ekranda dərhal dəyişdirilə bilən sadə sahələr (populate olunmuş sahələr yox)
// "Populate olunmuş" sahə: serverdən obyekt kimi gəlir ({ _id, name, ... }),
// amma biz serverə yalnız id göndəririk (məs. tapşırığın icraçısı).
// Onu keşə birbaşa yazsaq, obyektin yerinə id mətni düşər və UI pozular.
// Ona görə optimistik yeniləmə yalnız bu siyahıdakı sahələrə tətbiq olunur.
const OPTIMISTIC_FIELDS = [
  "status",
  "priority",
  "title",
  "description",
  "dueDate",
  "tags",
];

// relatedTags — tapşırıq yaradılanda, dəyişəndə və ya silinəndə yenilənməli olan
// tag-lar: bütün tapşırıq siyahıları, ana səhifə və (projectId məlumdursa)
// həmin layihənin statistikası.
// ...(şərt ? [x] : []) — şərt doğrudursa x massivə əlavə olunur, deyilsə heç nə.
//   relatedTags("p1") → [LIST, "Dashboard", { type: "ProjectStats", id: "p1" }]
//   relatedTags()     → [LIST, "Dashboard"]
const relatedTags = (projectId) => [
  LIST,
  "Dashboard",
  ...(projectId ? [{ type: "ProjectStats", id: projectId }] : []),
];

export const tasksApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ── TAPŞIRIQLAR SİYAHISI ───────────────────────────────
    getTasks: build.query({
      // params, məs.: { status: ["todo", "done"], page: 1 }
      //   → /tasks?status=todo&status=done&page=1
      // (massivlərin belə çevrilməsi baseApi-dəki paramsSerializer-in işidir).
      // Hər fərqli params dəsti keşdə ayrıca qeyd kimi saxlanır.
      query: (params) => ({ url: "/tasks", params }),
      // Siyahı + səhifələmə məlumatı.
      transformResponse: (res) => ({ tasks: res.data.tasks, meta: res.meta }),
      // LIST + hər tapşırığın öz tag-ı (projectsApi-dəki getProjects ilə eyni məntiq).
      providesTags: (result) => [
        LIST,
        ...(result?.tasks ?? []).map((t) => ({ type: "Task", id: t._id })),
      ],
    }),

    // ── TƏK TAPŞIRIQ ───────────────────────────────────────
    getTask: build.query({
      query: (id) => `/tasks/${id}`,
      // permissions — cari istifadəçinin bu tapşırıqla nə edə biləcəyi
      // (məs. redaktə, silmə). myRole — onun layihədəki rolu.
      transformResponse: (res) => res.data, // { task, permissions, myRole }
      providesTags: (_r, _e, id) => [{ type: "Task", id }],
    }),

    // ── TAPŞIRIQ YARAT ─────────────────────────────────────
    createTask: build.mutation({
      query: (body) => ({ url: "/tasks", method: "POST", body }),
      // Yaradılmış tapşırığın özü qaytarılır.
      transformResponse: (res) => res.data.task,
      // body.project — yeni tapşırığın aid olduğu layihənin id-si. O, relatedTags-a
      // verilir ki, həmin layihənin statistikası da yenilənsin.
      invalidatesTags: (_r, _e, body) => relatedTags(body.project),
    }),

    // ── TAPŞIRIĞI YENİLƏ (optimistic update ilə) ───────────
    updateTask: build.mutation({
      // projectId yalnız keşi yeniləmək üçündür, serverə göndərilmir
      // "projectId: _projectId" — projectId _projectId adı ilə ayrılır ki,
      // ...body-yə düşməsin. "_" "bu dəyişən istifadə olunmur" işarəsidir.
      // Çağırış: updateTask({ id, projectId, status: "done" })
      //   → PATCH /tasks/:id, body: { status: "done" }
      query: ({ id, projectId: _projectId, ...body }) => ({
        url: `/tasks/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.task,
      // Mutation bitəndən sonra həm bu tapşırığın öz tag-ı, həm də əlaqəli
      // tag-lar invalidate olunur. Bu, optimistik dəyişikliyin yerinə serverin
      // əsl datasını gətirir (populate olunmuş sahələr də daxil).
      invalidatesTags: (_r, _e, { id, projectId }) => [
        { type: "Task", id },
        ...relatedTags(projectId),
      ],
      // ───────────────────────────────────────────────────
      // OPTIMISTIC UPDATE
      // onQueryStarted sorğu GÖNDƏRİLƏN anda işləyir: server cavabını
      // gözləmədən keş dəyişdirilir və UI dərhal yenilənir.
      // Birinci parametr mutation-un argumentidir: id ayrılır,
      // qalan sahələr "changes"-ə düşür (məs. { projectId, status: "done" }).
      // ───────────────────────────────────────────────────
      async onQueryStarted(
        { id, ...changes },
        { dispatch, getState, queryFulfilled },
      ) {
        // changes-dən yalnız OPTIMISTIC_FIELDS-də olan sahələr saxlanır:
        //   Object.entries     → obyekti [açar, dəyər] cütlərinə çevirir
        //   filter             → icazəli açarları saxlayır
        //   Object.fromEntries → yenidən obyektə çevirir
        // { projectId: "p1", status: "done" } → { status: "done" }
        const patch = Object.fromEntries(
          Object.entries(changes).filter(([k]) =>
            OPTIMISTIC_FIELDS.includes(k),
          ),
        );
        // Dərhal göstəriləcək sahə yoxdursa, heç nə edilmir:
        // dəyişiklik server cavabından sonra invalidatesTags ilə görünəcək.
        if (!Object.keys(patch).length) return;

        // Dəyişdirilən hər keş qeydi üçün "geri al" funksiyası burada toplanır.
        const undo = [];
        // selectCachedArgsForQuery — getTasks-ın hazırda keşdə olan BÜTÜN
        // argumentlərini qaytarır. Məs. bir layihənin Kanban-ı, "Mənim
        // tapşırıqlarım", 2-ci səhifə — hər biri ayrı keş qeydidir.
        // Tapşırıq onların istənilənində ola bilər, ona görə hamısı gəzilir.
        for (const args of tasksApi.util.selectCachedArgsForQuery(
          getState(),
          "getTasks",
        )) {
          // updateQueryData — keşdəki datanı birbaşa dəyişmək üçündür.
          // draft — Immer obyektidir: onu "mutasiya" etmək olar (Object.assign,
          // push və s.), Immer özü arxada yeni immutable state yaradır.
          const result = dispatch(
            tasksApi.util.updateQueryData("getTasks", args, (draft) => {
              // Bu siyahıda həmin tapşırıq axtarılır.
              const task = draft.tasks.find((t) => t._id === id);
              // Varsa, yeni dəyərlər üstünə yazılır. Yoxdursa (başqa filtr),
              // bu siyahı dəyişmir.
              if (task) Object.assign(task, patch);
            }),
          );
          // dispatch(updateQueryData(...)) "patch nəticəsi" qaytarır.
          // Onun undo() funksiyası dəyişikliyi geri qaytarır.
          undo.push(result.undo);
        }

        try {
          // Server cavabı gözlənilir.
          await queryFulfilled;
        } catch {
          // Server xəta qaytardı: bütün optimistik dəyişikliklər geri alınır,
          // UI əvvəlki vəziyyətinə qayıdır.
          undo.forEach((fn) => fn());
        }
        // Uğurlu halda heç nə edilmir: invalidatesTags onsuz da serverdən
        // təzə datanı gətirəcək.
        // Qeyd: optimistik yeniləmə yalnız siyahılara (getTasks) tətbiq olunur.
        // Tək tapşırığın (getTask) keşi server cavabından sonra yenilənir.
      },
    }),

    // ── TAPŞIRIĞI SİL ──────────────────────────────────────
    deleteTask: build.mutation({
      // Argument { id, projectId } formasındadır, URL üçün yalnız id lazımdır.
      query: ({ id }) => ({ url: `/tasks/${id}`, method: "DELETE" }),
      // Silinən tapşırığın öz tag-ı invalidate edilmir: bağlanan pəncərə onu yenidən sorğulayıb 404 almasın
      // projectId layihə statistikasının yenilənməsi üçündür. LIST invalidate
      // olunduğu üçün siyahılar yenilənir və silinən tapşırıq ekrandan yox olur.
      invalidatesTags: (_r, _e, { projectId }) => relatedTags(projectId),
    }),
  }),
});

// Avtomatik yaradılmış hook-lar.
// Ad qaydası: "use" + EndpointAdı (böyük hərflə) + "Query" / "Mutation".
// Nümunə (Kanban-da kartı başqa sütuna atanda):
//   const [updateTask] = useUpdateTaskMutation();
//   updateTask({ id: task._id, projectId, status: "done" });
//   // kart dərhal yerini dəyişir, xəta olsa özü geri qayıdır
export const {
  useGetTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
