// Requires the running Vite proxy and PostgreSQL-backed backend.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createPermissionsApi } from "../src/utils/permissionsApi.js";
import { createRolesApi } from "../src/utils/rolesApi.js";

test("permission CRUD and custom role assignments persist through the live API", async () => {
  const base = process.env.TEST_API_BASE_URL ?? "http://localhost:5173/api";
  const permissions = createPermissionsApi(base);
  const roles = createRolesApi(base);
  const suffix = randomUUID();
  let permission;
  let role;
  try {
    const builtIns = await permissions.list();
    assert.ok(
      builtIns.some((item) => item.id === "users.manage" && item.builtIn),
    );
    await assert.rejects(permissions.remove("users.manage"), /Built-in/);
    permission = await permissions.create({
      key: `test.${suffix}`,
      name: `Integration permission ${suffix}`,
      description: "Temporary",
    });
    assert.equal(permission.builtIn, false);
    await assert.rejects(
      permissions.create({ key: permission.id, name: `Duplicate ${suffix}` }),
      /already in use/,
    );
    permission = await permissions.update(permission.id, {
      name: permission.name,
      description: "Updated",
    });
    assert.equal(
      (await permissions.list()).find((item) => item.id === permission.id)
        .description,
      "Updated",
    );
    role = await roles.create({
      name: `Permission role ${suffix}`,
      permissionIds: [permission.id, "dashboard.view"],
    });
    assert.ok(role.permissionIds.includes(permission.id));
    assert.ok(
      (await roles.list())
        .find((item) => item.id === role.id)
        .permissionIds.includes(permission.id),
    );
    await assert.rejects(
      permissions.remove(permission.id),
      /Remove this permission from roles/,
    );
    role = await roles.update(role.id, { permissionIds: ["dashboard.view"] });
    assert.ok(!role.permissionIds.includes(permission.id));
    await permissions.remove(permission.id);
    const removedId = permission.id;
    permission = null;
    assert.ok(
      !(await permissions.list()).some((item) => item.id === removedId),
    );
  } finally {
    if (role) await roles.remove(role.id);
    if (permission) await permissions.remove(permission.id);
  }
});
