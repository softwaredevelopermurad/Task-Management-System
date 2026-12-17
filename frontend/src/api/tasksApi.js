/**
 * api/tasksApi.js — tapşırıqlar
 *
 * updateTask "optimistic update" edir: məsələn Kanban-da kartı sürüşdürəndə
 * dəyişiklik ekranda DƏRHAL görünür, server cavabını gözləmir.
 * Server xəta qaytarsa, dəyişiklik avtomatik geri qaytarılır.
 */
import { baseApi } from "./baseApi";

const LIST = { type: "Task", id: "LIST" };

// Ekranda dərhal dəyişdirilə bilən sadə sahələr (populate olunmuş sahələr yox)
const OPTIMISTIC_FIELDS = [
  "status",
  "priority",
  "title",
  "description",
  "dueDate",
  "tags",
];

const relatedTags = (projectId) => [
  LIST,
  "Dashboard",
  ...(projectId ? [{ type: "ProjectStats", id: projectId }] : []),
];

export const tasksApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getTasks: build.query({
      query: (params) => ({ url: "/tasks", params }),
      transformResponse: (res) => ({ tasks: res.data.tasks, meta: res.meta }),
      providesTags: (result) => [
        LIST,
        ...(result?.tasks ?? []).map((t) => ({ type: "Task", id: t._id })),
      ],
    }),
    getTask: build.query({
      query: (id) => `/tasks/${id}`,
      transformResponse: (res) => res.data, // { task, permissions, myRole }
      providesTags: (_r, _e, id) => [{ type: "Task", id }],
    }),
    createTask: build.mutation({
      query: (body) => ({ url: "/tasks", method: "POST", body }),
      transformResponse: (res) => res.data.task,
      invalidatesTags: (_r, _e, body) => relatedTags(body.project),
    }),
    updateTask: build.mutation({
      // projectId yalnız keşi yeniləmək üçündür, serverə göndərilmir
      query: ({ id, projectId: _projectId, ...body }) => ({
        url: `/tasks/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.task,
      invalidatesTags: (_r, _e, { id, projectId }) => [
        { type: "Task", id },
        ...relatedTags(projectId),
      ],
      async onQueryStarted(
        { id, ...changes },
        { dispatch, getState, queryFulfilled },
      ) {
        const patch = Object.fromEntries(
          Object.entries(changes).filter(([k]) =>
            OPTIMISTIC_FIELDS.includes(k),
          ),
        );
        if (!Object.keys(patch).length) return;

        const undo = [];
        for (const args of tasksApi.util.selectCachedArgsForQuery(
          getState(),
          "getTasks",
        )) {
          const result = dispatch(
            tasksApi.util.updateQueryData("getTasks", args, (draft) => {
              const task = draft.tasks.find((t) => t._id === id);
              if (task) Object.assign(task, patch);
            }),
          );
          undo.push(result.undo);
        }

        try {
          await queryFulfilled;
        } catch {
          undo.forEach((fn) => fn());
        }
      },
    }),
    deleteTask: build.mutation({
      query: ({ id }) => ({ url: `/tasks/${id}`, method: "DELETE" }),
      // Silinən tapşırığın öz tag-ı invalidate edilmir: bağlanan pəncərə onu yenidən sorğulayıb 404 almasın
      invalidatesTags: (_r, _e, { projectId }) => relatedTags(projectId),
    }),
  }),
});

export const {
  useGetTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
} = tasksApi;
