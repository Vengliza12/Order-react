import test from "node:test";
import assert from "node:assert/strict";
import {
  createRolesApi,
  roleFromApi,
  roleToApi,
  rolePermissionFields,
} from "./rolesApi.js";

test("maps every supported role checkbox in both directions", () => {
  const ids = Object.keys(rolePermissionFields);
  const fields = roleToApi({
    name: "Manager",
    description: "Daily operations",
    permissionIds: ids,
  });
  assert.equal(fields.role, "Manager");
  assert.equal(fields.description, "Daily operations");
  assert.equal(fields.store_manager, true);
  assert.equal(fields.users_manage, true);
  assert.deepEqual(
    roleFromApi({ id: "role-id", ...fields }).permissionIds,
    ids,
  );
  const cleared = roleToApi({ name: "Manager", permissionIds: [] });
  for (const field of Object.values(rolePermissionFields))
    assert.equal(cleared[field], false);
  assert.deepEqual(roleToApi({ name: "Renamed" }), { role: "Renamed" });
  const custom = roleToApi({ permissionIds: ["reports.view"] });
  assert.deepEqual(custom.permissionIds, ["reports.view"]);
  assert.deepEqual(roleFromApi({ id: "role-id", ...custom }).permissionIds, [
    "reports.view",
  ]);
});

test("roles client lists, creates, patches and deletes using backend-generated IDs", async () => {
  const calls = [];
  const api = createRolesApi("/api/", async (url, options) => {
    calls.push({ url, ...options });
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    if (!options.method)
      return Response.json([
        { id: "server-id", role: "Staff", orders_manage: true },
      ]);
    return Response.json({ id: "server-id", ...JSON.parse(options.body) });
  });
  assert.equal((await api.list())[0].name, "Staff");
  const created = await api.create({
    name: "New role",
    description: "Details",
    permissionIds: ["orders.manage"],
  });
  assert.equal(created.id, "server-id");
  assert.equal(created.description, "Details");
  assert.deepEqual(created.permissionIds, ["orders.manage"]);
  assert.equal(calls[1].url, "/api/roles");
  assert.equal(calls[1].method, "POST");
  assert.equal(JSON.parse(calls[1].body).orders_manage, true);
  await api.update(created.id, { name: "Renamed", permissionIds: [] });
  assert.equal(calls[2].url, "/api/roles/server-id");
  assert.equal(calls[2].method, "PATCH");
  assert.equal(JSON.parse(calls[2].body).orders_manage, false);
  assert.equal(await api.remove(created.id), undefined);
  assert.equal(calls[3].method, "DELETE");
});

test("role conflict errors are available to the form", async () => {
  const api = createRolesApi("/api", async () =>
    Response.json({ message: "Role name is already in use" }, { status: 409 }),
  );
  await assert.rejects(
    api.create({ name: "Duplicate", permissionIds: [] }),
    /Role name is already in use/,
  );
  const assigned = createRolesApi("/api", async () =>
    Response.json(
      { message: "Reassign users before deleting this role" },
      { status: 409 },
    ),
  );
  await assert.rejects(assigned.remove("role-id"), /Reassign users/);
});
