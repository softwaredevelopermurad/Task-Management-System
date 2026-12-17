/**
 * api/authApi.js — qeydiyyat, giriş, çıxış
 */
import { baseApi, forceLogout } from "./baseApi";
import { setCredentials } from "../redux/authSlice";

async function storeCredentials(_arg, { dispatch, queryFulfilled }) {
  try {
    const { data } = await queryFulfilled;
    dispatch(setCredentials(data));
  } catch {
    // Xətanı komponent özü göstərir
  }
}

async function clearSession(_arg, { dispatch, queryFulfilled }) {
  try {
    await queryFulfilled;
  } catch {
    // Server cavab verməsə də lokal olaraq çıxırıq
  } finally {
    forceLogout(dispatch);
  }
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      transformResponse: (res) => res.data,
      onQueryStarted: storeCredentials,
    }),
    register: build.mutation({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      transformResponse: (res) => res.data,
      onQueryStarted: storeCredentials,
    }),
    logout: build.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      onQueryStarted: clearSession,
    }),
    logoutAll: build.mutation({
      query: () => ({ url: "/auth/logout-all", method: "POST" }),
      onQueryStarted: clearSession,
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useLogoutAllMutation,
} = authApi;
