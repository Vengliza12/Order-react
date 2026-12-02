import { createResourceApi } from "./resourceApi.js";

export function createAuthApi(baseUrl = "/api", fetcher) {
  const { request } = createResourceApi("auth", baseUrl, fetcher);
  const bearerHeaders = (token) => ({ Authorization: `Bearer ${token}` });
  return {
    login: (email, password) =>
      request("/login", { method: "POST", body: { email, password } }),
    session: (token, signal) =>
      request("/session", { headers: bearerHeaders(token), signal }),
    logout: (token) =>
      request("/session", { method: "DELETE", headers: bearerHeaders(token) }),
  };
}

export const authApi = createAuthApi(import.meta.env?.VITE_API_BASE_URL ?? "/api");
