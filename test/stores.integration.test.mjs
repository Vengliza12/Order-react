// Uses an isolated PostgreSQL schema and starts its own Nest/Vite servers.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createServer } from "vite";
import {
  createStoresApi,
  loadWorkspaceStores,
} from "../src/utils/storesApi.js";
import {
  createWorkspace,
  recordsForStore,
  storeDeletionReason,
  syncWorkspaceStores,
} from "../src/utils/stores.js";

const requireBackend = createRequire(
  new URL("../../digital-order-backend/package.json", import.meta.url),
);
const { Test } = requireBackend("@nestjs/testing");
const { TypeOrmModule } = requireBackend("@nestjs/typeorm");
const { ConfigModule, ConfigService } = requireBackend("@nestjs/config");
const { Client } = requireBackend("pg");

test("stores persist through Vite/PostgreSQL, preserve workspace ownership and protect the last store concurrently", async () => {
  const backendRoot = fileURLToPath(
    new URL("../../digital-order-backend/", import.meta.url),
  );
  const frontendRoot = fileURLToPath(new URL("../", import.meta.url));
  await ConfigModule.forRoot({ envFilePath: join(backendRoot, ".env") });
  const config = new ConfigService();
  const options = {
    host: config.getOrThrow("DB_HOST"),
    port: Number(config.getOrThrow("DB_PORT")),
    username: config.getOrThrow("DB_USERNAME"),
    password: config.getOrThrow("DB_PASSWORD"),
    database: config.getOrThrow("DB_DATABASE"),
  };
  const client = new Client({
    host: options.host,
    port: options.port,
    user: options.username,
    password: options.password,
    database: options.database,
    connectionTimeoutMillis: 5000,
  });
  const schema = `store_test_${randomUUID().replaceAll("-", "")}`;
  assert.match(schema, /^store_test_[a-f0-9]+$/);
  const oldProxy = process.env.API_PROXY_TARGET;
  let schemaCreated = false;
  let app;
  let vite;
  try {
    await client.connect();
    await client.query(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    const [{ StoresModule }, { Store }] = await Promise.all([
      import("../../digital-order-backend/dist/stores/stores.module.js"),
      import("../../digital-order-backend/dist/stores/entities/store.entity.js"),
    ]);
    const module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...options,
          type: "postgres",
          schema,
          entities: [Store],
          synchronize: true,
        }),
        StoresModule,
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.listen(0, "127.0.0.1");
    process.env.API_PROXY_TARGET = await app.getUrl();
    vite = await createServer({
      root: frontendRoot,
      configFile: join(frontendRoot, "vite.config.js"),
      server: { host: "127.0.0.1", port: 0, watch: null },
    });
    await vite.listen();
    const base = `http://127.0.0.1:${vite.httpServer.address().port}/api`;
    const api = createStoresApi(base);
    const local = createWorkspace();
    local.stores.push({
      id: "local-branch",
      name: "Branch",
      address: "Branch street",
      email: "",
      phone: "",
    });
    local.products.push({ id: "branch-product", storeId: "local-branch" });
    local.activeStoreId = "local-branch";
    const loaded = await loadWorkspaceStores(local, api);
    const workspace = syncWorkspaceStores(local, loaded.stores, loaded.idMap);
    assert.equal(workspace.stores.length, 2);
    assert.equal(
      recordsForStore(workspace, loaded.idMap["main-store"], "products").length,
      5,
    );
    assert.equal(
      recordsForStore(workspace, workspace.activeStoreId, "products")[0].id,
      "branch-product",
    );
    assert.match(
      storeDeletionReason(workspace, workspace.activeStoreId),
      /Only empty stores/,
    );
    assert.equal((await loadWorkspaceStores(workspace, api)).stores.length, 2);
    await assert.rejects(
      api.create({ name: " MAIN STORE " }),
      /already exists/,
    );
    await assert.rejects(
      api.create({ name: "Invalid", email: "invalid" }),
      /valid email/,
    );
    const third = await api.create({
      name: "Third",
      phone: "123",
      email: " THIRD@EXAMPLE.COM ",
    });
    assert.equal(third.email, "third@example.com");
    const updated = await api.update(third.id, {
      name: "Renamed Third",
      phone: "",
      address: "Updated address",
    });
    assert.equal(updated.phone, "");
    assert.equal(updated.email, third.email);
    const read = await fetch(`${base}/stores/${third.id}`);
    assert.equal(read.status, 200);
    assert.equal((await read.json()).address, "Updated address");
    await api.remove(third.id);
    const results = await Promise.allSettled(
      workspace.stores.map((store) => api.remove(store.id)),
    );
    assert.equal(
      results.filter((result) => result.status === "fulfilled").length,
      1,
    );
    assert.equal(
      results.filter((result) => result.status === "rejected").length,
      1,
    );
    const remaining = await api.list();
    assert.equal(remaining.length, 1);
    await assert.rejects(
      api.remove(remaining[0].id),
      /Keep at least one store/,
    );
    const refreshed = await loadWorkspaceStores(workspace, api);
    assert.equal(refreshed.stores.length, 1);
    assert.equal(
      syncWorkspaceStores(workspace, refreshed.stores).products.length,
      workspace.products.length,
    );
  } finally {
    await vite?.close();
    await app?.close();
    if (oldProxy === undefined) delete process.env.API_PROXY_TARGET;
    else process.env.API_PROXY_TARGET = oldProxy;
    if (schemaCreated) {
      assert.match(schema, /^store_test_[a-f0-9]+$/);
      await client.query(`DROP SCHEMA "${schema}" CASCADE`);
    }
    await client.end();
  }
});
