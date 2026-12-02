// Run after building digital-order-backend. Exercises the real Vite proxy and API client.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createUsersApi } from '../src/utils/usersApi.js';

const requireBackend = createRequire(new URL('../../digital-order-backend/package.json', import.meta.url));
const { Test } = requireBackend('@nestjs/testing');

test('frontend client performs CRUD through Vite against Nest', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'order-frontend-'));
  const oldFile = process.env.USERS_DATA_FILE;
  const oldTarget = process.env.API_PROXY_TARGET;
  process.env.USERS_DATA_FILE = join(folder, 'users.json');
  let app;
  let vite;
  try {
    const { UsersModule } = await import('../../digital-order-backend/dist/users/users.module.js');
    const module = await Test.createTestingModule({ imports: [UsersModule] }).compile();
    app = module.createNestApplication({ logger: false });
    await app.listen(0, '127.0.0.1');
    process.env.API_PROXY_TARGET = await app.getUrl();
    const root = fileURLToPath(new URL('../', import.meta.url));
    vite = await createServer({ root, configFile: join(root, 'vite.config.js'), server: { port: 0, host: '127.0.0.1', watch: null } });
    await vite.listen();
    const port = vite.httpServer.address().port;
    const api = createUsersApi(`http://127.0.0.1:${port}/api`);
    assert.deepEqual(await api.list(), []);
    const user = await api.create({ name: 'API Member', email: 'api@example.com', password: 'Password123!', roleId: 'staff' });
    assert.ok(user.id);
    assert.equal(user.passwordHash, undefined);
    await assert.rejects(api.create({ name: 'Duplicate', email: 'API@example.com', password: 'Password123!', roleId: 'staff' }), /Email is already in use/);
    const updated = await api.update(user.id, { name: 'Changed Member', status: 'Inactive' });
    assert.equal(updated.name, 'Changed Member');
    assert.equal(updated.status, 'Inactive');
    assert.deepEqual(await api.list(), [updated]);
    await api.remove(user.id);
    assert.deepEqual(await api.list(), []);
  } finally {
    await vite?.close();
    await app?.close();
    if (oldFile === undefined) delete process.env.USERS_DATA_FILE;
    else process.env.USERS_DATA_FILE = oldFile;
    if (oldTarget === undefined) delete process.env.API_PROXY_TARGET;
    else process.env.API_PROXY_TARGET = oldTarget;
    await rm(folder, { recursive: true, force: true });
  }
});
