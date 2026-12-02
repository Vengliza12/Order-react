import test from "node:test";
import assert from "node:assert/strict";
import { createPermissionsApi } from "./permissionsApi.js";

test("permission CRUD uses string keys and never sends immutable fields on PATCH", async () => {
  const calls = [];
  const api = createPermissionsApi("/api", async (url, options) => {
    calls.push({ url, ...options });
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    if (!options.method)
      return Response.json([{ id: "reports.view", name: "Reports" }]);
    return Response.json({ id: "reports.view", ...JSON.parse(options.body) });
  });
  assert.equal((await api.list())[0].id, "reports.view");
  await api.create({
    key: "reports.view",
    name: "Reports",
    description: "Details",
    builtIn: true,
  });
  assert.deepEqual(JSON.parse(calls[1].body), {
    key: "reports.view",
    name: "Reports",
    description: "Details",
  });
  await api.update("reports.view", {
    key: "changed.key",
    name: "Updated",
    description: "",
  });
  assert.equal(calls[2].url, "/api/permissions/reports.view");
  assert.equal(calls[2].method, "PATCH");
  assert.deepEqual(JSON.parse(calls[2].body), {
    name: "Updated",
    description: "",
  });
  assert.equal(await api.remove("reports.view"), undefined);
});

test("assigned-permission deletion errors reach the UI", async () => {
  const api = createPermissionsApi("/api", async () =>
    Response.json(
      { message: "Remove this permission from roles before deleting it" },
      { status: 409 },
    ),
  );
  await assert.rejects(
    api.remove("reports.view"),
    /Remove this permission from roles/,
  );
});
