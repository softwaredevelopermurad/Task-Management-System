/**
 * api/projectsApi.js — layihələr, üzvlər, statistika
 */
import { baseApi } from "./baseApi";

const projectTag = (id) => ({ type: "Project", id });
const LIST = { type: "Project", id: "LIST" };

export const projectsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProjects: build.query({
      query: (params) => ({ url: "/projects", params }),
      transformResponse: (res) => ({
        projects: res.data.projects,
        meta: res.meta,
      }),
      providesTags: (result) => [
        LIST,
        ...(result?.projects ?? []).map((p) => projectTag(p._id)),
      ],
    }),
    getProject: build.query({
      query: (id) => `/projects/${id}`,
      transformResponse: (res) => res.data, // { project, myRole }
      providesTags: (_r, _e, id) => [projectTag(id)],
    }),
    getProjectStats: build.query({
      query: (id) => `/projects/${id}/stats`,
      transformResponse: (res) => res.data,
      providesTags: (_r, _e, id) => [{ type: "ProjectStats", id }],
    }),
    createProject: build.mutation({
      query: (body) => ({ url: "/projects", method: "POST", body }),
      transformResponse: (res) => res.data.project,
      invalidatesTags: [LIST, "Dashboard"],
    }),
    updateProject: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/projects/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.project,
      invalidatesTags: (_r, _e, { id }) => [projectTag(id), LIST],
    }),
    deleteProject: build.mutation({
      query: (id) => ({ url: `/projects/${id}`, method: "DELETE" }),
      invalidatesTags: [LIST, { type: "Task", id: "LIST" }, "Dashboard"],
    }),

    // ---- Üzvlər ----
    addMember: build.mutation({
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { projectId }) => [projectTag(projectId), LIST],
    }),
    updateMemberRole: build.mutation({
      query: ({ projectId, userId, role }) => ({
        url: `/projects/${projectId}/members/${userId}`,
        method: "PATCH",
        body: { role },
      }),
      invalidatesTags: (_r, _e, { projectId }) => [projectTag(projectId)],
    }),
    removeMember: build.mutation({
      query: ({ projectId, userId }) => ({
        url: `/projects/${projectId}/members/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, { projectId }) => [
        projectTag(projectId),
        LIST,
        { type: "Task", id: "LIST" },
        "Dashboard",
      ],
    }),
  }),
});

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
