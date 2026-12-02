import test from 'node:test';
import assert from 'node:assert/strict';
import { createUsersApi } from './usersApi.js';

test('user requests send only supplied fields and handle no-content deletion', async () => {
  const calls = [];
  const api = createUsersApi('/api/', async (url, options) => {
    calls.push({ url, ...options });
    return options.method === 'DELETE'
      ? new Response(null, { status: 204 })
      : Response.json({ id: 'server-id', name: 'Member' });
  });
  await api.create({ name: 'Member', password: 'Password123!' });
  await api.update('server-id', { name: 'Changed' });
  assert.equal(await api.remove('server-id'), undefined);
  assert.equal(calls[0].url, '/api/users');
  assert.equal(calls[0].headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[0].body), { name: 'Member', password: 'Password123!' });
  assert.equal(calls[1].method, 'PATCH');
  assert.deepEqual(JSON.parse(calls[1].body), { name: 'Changed' });
  assert.equal(calls[2].method, 'DELETE');
});

test('server validation errors and network failures reach the UI', async () => {
  const duplicate = createUsersApi('/api', async () => Response.json({ message: 'Email is already in use' }, { status: 409 }));
  await assert.rejects(duplicate.create({}), /Email is already in use/);
  const validation = createUsersApi('/api', async () => Response.json({ message: ['Invalid email', 'Invalid password'] }, { status: 400 }));
  await assert.rejects(validation.create({}), /Invalid email Invalid password/);
  const proxyError = createUsersApi('/api', async () => new Response('Bad gateway', { status: 502 }));
  await assert.rejects(proxyError.list(), /Request failed \(502\)/);
  const unavailable = createUsersApi('/api', async () => { throw new TypeError('fetch failed'); });
  await assert.rejects(unavailable.list(), /Cannot reach the server/);
});

test('list cancellation is passed through without becoming a server error', async () => {
  const controller = new AbortController();
  const api = createUsersApi('/api', async (_url, { signal }) => {
    assert.equal(signal, controller.signal);
    throw new DOMException('Cancelled', 'AbortError');
  });
  await assert.rejects(api.list(controller.signal), { name: 'AbortError' });
});
