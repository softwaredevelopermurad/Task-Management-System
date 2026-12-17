/**
 * api/commentsApi.js — tapşırıq şərhləri
 */
import { baseApi } from "./baseApi";

const tag = (taskId) => ({ type: "Comment", id: taskId });

export const commentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getComments: build.query({
      query: ({ taskId, page = 1, limit = 100 }) => ({
        url: `/tasks/${taskId}/comments`,
        params: { page, limit },
      }),
      transformResponse: (res) => ({
        comments: res.data.comments,
        meta: res.meta,
      }),
      providesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),
    addComment: build.mutation({
      query: ({ taskId, content }) => ({
        url: `/tasks/${taskId}/comments`,
        method: "POST",
        body: { content },
      }),
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),
    updateComment: build.mutation({
      query: ({ taskId, commentId, content }) => ({
        url: `/tasks/${taskId}/comments/${commentId}`,
        method: "PATCH",
        body: { content },
      }),
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),
    deleteComment: build.mutation({
      query: ({ taskId, commentId }) => ({
        url: `/tasks/${taskId}/comments/${commentId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, { taskId }) => [tag(taskId)],
    }),
  }),
});

export const {
  useGetCommentsQuery,
  useAddCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = commentsApi;
