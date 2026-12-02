import { createResourceApi } from "./resourceApi.js";

export function createPermissionsApi(baseUrl = "/api", fetcher) {
  const api = createResourceApi("permissions", baseUrl, fetcher);
  return {
    list: api.list,
    create: ({ key, name, description }) =>
      api.create({ key, name, description }),
    update: (id, { name, description }) =>
      api.update(id, { name, description }),
    remove: api.remove,
  };
}

export const permissionsApi = createPermissionsApi(
  import.meta.env?.VITE_API_BASE_URL ?? "/api",
);
