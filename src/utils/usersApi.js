import { createResourceApi } from "./resourceApi.js";

export function createUsersApi(baseUrl = "/api", fetcher) {
  return createResourceApi("users", baseUrl, fetcher);
}

export const usersApi = createUsersApi(
  import.meta.env?.VITE_API_BASE_URL ?? "/api",
);
