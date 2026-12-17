/**
 * api/usersApi.js — profil, şifrə, admin istifadəçi idarəsi
 */
import { baseApi } from "./baseApi";
import { setCredentials, userUpdated } from "../redux/authSlice";

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query({
      query: () => "/users/me",
      transformResponse: (res) => res.data.user,
      providesTags: ["Me"],
    }),
    updateMe: build.mutation({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      transformResponse: (res) => res.data.user,
      invalidatesTags: ["Me"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: user } = await queryFulfilled;
          dispatch(userUpdated({ name: user.name }));
        } catch {
          /* komponent göstərir */
        }
      },
    }),
    changePassword: build.mutation({
      query: (body) => ({ url: "/users/me/password", method: "PATCH", body }),
      transformResponse: (res) => res.data,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setCredentials({ accessToken: data.accessToken }));
        } catch {
          /* komponent göstərir */
        }
      },
    }),

    // ---- Admin ----
    getUsers: build.query({
      query: (params) => ({ url: "/users", params }),
      transformResponse: (res) => ({ users: res.data.users, meta: res.meta }),
      providesTags: (result) => [
        { type: "User", id: "LIST" },
        ...(result?.users ?? []).map((u) => ({ type: "User", id: u._id })),
      ],
    }),
    updateUser: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/users/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (res) => res.data.user,
      invalidatesTags: (_r, _e, { id }) => [
        { type: "User", id },
        { type: "User", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} = usersApi;
