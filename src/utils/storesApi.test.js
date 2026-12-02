import test from "node:test";
import assert from "node:assert/strict";
import { createStoresApi, loadWorkspaceStores } from "./storesApi.js";
import {
  createWorkspace,
  recordsForStore,
  syncWorkspaceStores,
} from "./stores.js";

test("store client uses backend IDs and propagates validation/conflict messages", async () => {
  const calls = [];
  const api = createStoresApi("/api", async (url, options) => {
    calls.push({ url, ...options });
    return options.method === "DELETE"
      ? new Response(null, { status: 204 })
      : Response.json({ id: "server-id", name: "Branch" });
  });
  await api.create({ name: "Branch", address: "", phone: "", email: "" });
  await api.update("server-id", { phone: "123" });
  assert.equal(calls[0].url, "/api/stores");
  assert.equal(calls[1].url, "/api/stores/server-id");
  assert.deepEqual(JSON.parse(calls[1].body), { phone: "123" });
  assert.equal(await api.remove("server-id"), undefined);
  const blocked = createStoresApi("/api", async () =>
    Response.json({ message: "Keep at least one store" }, { status: 409 }),
  );
  await assert.rejects(blocked.remove("last-id"), /Keep at least one store/);
});

test("imports legacy stores once and preserves all product/order ownership and selected store", async () => {
  const local = createWorkspace();
  local.stores.push({
    id: "branch",
    name: "Branch",
    address: "Branch address",
    phone: "",
    email: "",
  });
  local.activeStoreId = "branch";
  local.products.push({ id: "branch-product", storeId: "branch" });
  const remote = [
    { id: "main-uuid", legacyId: "main-store", name: "Renamed Main" },
  ];
  let creates = 0;
  const api = {
    list: async () => [...remote],
    create: async (fields) => {
      creates++;
      const result = { id: "branch-uuid", ...fields };
      remote.push(result);
      return result;
    },
  };
  const loaded = await loadWorkspaceStores(local, api);
  assert.equal(creates, 1);
  const migrated = syncWorkspaceStores(local, loaded.stores, loaded.idMap);
  assert.equal(migrated.activeStoreId, "branch-uuid");
  assert.equal(recordsForStore(migrated, "main-uuid", "products").length, 5);
  assert.equal(recordsForStore(migrated, "main-uuid", "orders").length, 5);
  assert.deepEqual(
    recordsForStore(migrated, "branch-uuid", "products").map((item) => item.id),
    ["branch-product"],
  );
  assert.equal(migrated.stores[0].name, "Renamed Main");
  await loadWorkspaceStores(migrated, api);
  assert.equal(creates, 1);
});

test("recovers concurrent imports and matches a canonical unique store name", async () => {
  let reads = 0;
  const canonical = {
    id: "remote-id",
    legacyId: "main-store",
    name: "Main Store",
  };
  const api = {
    list: async () => (++reads === 1 ? [] : [canonical]),
    create: async () => {
      throw new Error("Already imported");
    },
  };
  const loaded = await loadWorkspaceStores(createWorkspace(), api);
  assert.equal(loaded.idMap["main-store"], "remote-id");
  const sameName = {
    list: async () => [{ ...canonical, legacyId: "other-tab-id" }],
    create: async () => {
      assert.fail("Duplicate named store should not be created");
    },
  };
  assert.equal(
    (await loadWorkspaceStores(createWorkspace(), sameName)).idMap[
      "main-store"
    ],
    "remote-id",
  );
});

test("failed imports preserve local state; refresh never resurrects externally removed stores or moves orphaned records", async () => {
  const local = createWorkspace();
  const before = structuredClone(local);
  await assert.rejects(
    loadWorkspaceStores(local, {
      list: async () => [],
      create: async () => {
        throw new Error("Server offline");
      },
    }),
    /Server offline/,
  );
  assert.deepEqual(local, before);
  const cached = { ...local, storeApiVersion: 1 };
  const server = [{ id: "different-store", name: "Other store" }];
  const loaded = await loadWorkspaceStores(cached, {
    list: async () => server,
    create: async () => {
      assert.fail("Deleted store must not be recreated");
    },
  });
  const synced = syncWorkspaceStores(cached, loaded.stores, loaded.idMap);
  assert.equal(synced.activeStoreId, "different-store");
  assert.deepEqual(synced.products, cached.products);
  assert.deepEqual(recordsForStore(synced, "different-store", "products"), []);
  assert.throws(() => syncWorkspaceStores(cached, []), /At least one store/);
});
