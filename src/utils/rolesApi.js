import { createResourceApi } from "./resourceApi.js";

export const rolePermissionFields = {
  "stores.manage": "store_manager",
  "dashboard.view": "dashboard_view",
  "products.manage": "products_manage",
  "orders.manage": "orders_manage",
  "orders.delete": "orders_delete",
  "users.manage": "users_manage",
  "roles.manage": "roles_manage",
  "permissions.manage": "permissions_manage",
};

export function roleFromApi(role) {
  return {
    id: role.id,
    name: role.role,
    description: role.description ?? "",
    permissionIds: [
      ...new Set([
        ...(role.permissionIds ?? []),
        ...Object.entries(rolePermissionFields)
          .filter(([, field]) => role[field] === true)
          .map(([id]) => id),
      ]),
    ],
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
}

export function roleToApi(role) {
  const fields = {};
  if (role.name !== undefined) fields.role = role.name;
  if (role.description !== undefined) fields.description = role.description;
  if (role.permissionIds !== undefined) {
    fields.permissionIds = [...new Set(role.permissionIds)];
    // Send every flag so clearing a checkbox explicitly revokes that permission.
    for (const [id, field] of Object.entries(rolePermissionFields))
      fields[field] = role.permissionIds.includes(id);
  }
  return fields;
}

export function createRolesApi(baseUrl = "/api", fetcher) {
  const api = createResourceApi("roles", baseUrl, fetcher);
  return {
    list: async (signal) => (await api.list(signal)).map(roleFromApi),
    create: async (role) => roleFromApi(await api.create(roleToApi(role))),
    update: async (id, role) =>
      roleFromApi(await api.update(id, roleToApi(role))),
    remove: api.remove,
  };
}

export const rolesApi = createRolesApi(
  import.meta.env?.VITE_API_BASE_URL ?? "/api",
);
