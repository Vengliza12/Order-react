// Requires the backend (PostgreSQL) and Vite dev server to be running.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRolesApi } from "../src/utils/rolesApi.js";
import { createUsersApi } from "../src/utils/usersApi.js";

test("role client persists permissions and user assignments through the live proxy", async () => {
  const base = process.env.TEST_API_BASE_URL ?? "http://localhost:5173/api";
  const roles = createRolesApi(base);
  const users = createUsersApi(base);
  const suffix = randomUUID();
  let role;
  let user;
  try {
    role = await roles.create({
      name: `Role integration ${suffix}`,
      description: "Temporary test role",
      permissionIds: ["orders.manage", "users.manage"],
    });
    assert.ok(role.id);
    assert.equal(role.description, "Temporary test role");
    assert.deepEqual(
      new Set(role.permissionIds),
      new Set(["orders.manage", "users.manage"]),
    );
    assert.ok((await roles.list()).some((item) => item.id === role.id));
    await assert.rejects(
      roles.create({ name: role.name.toUpperCase(), permissionIds: [] }),
      /already in use/,
    );
    role = await roles.update(role.id, {
      name: role.name,
      description: "Updated details",
      permissionIds: ["dashboard.view"],
    });
    const persisted = (await roles.list()).find((item) => item.id === role.id);
    assert.equal(persisted.description, "Updated details");
    assert.deepEqual(persisted.permissionIds, ["dashboard.view"]);
    user = await users.create({
      name: "Temporary integration user",
      email: `role-${suffix}@example.com`,
      password: randomUUID(),
      roleId: role.id,
    });
    assert.equal(user.roleId, role.id);
    await assert.rejects(roles.remove(role.id), /Reassign users/);
    await users.remove(user.id);
    user = null;
    await roles.remove(role.id);
    const removedId = role.id;
    role = null;
    assert.ok(!(await roles.list()).some((item) => item.id === removedId));
  } finally {
    if (user) await users.remove(user.id);
    if (role) await roles.remove(role.id);
  }
});
