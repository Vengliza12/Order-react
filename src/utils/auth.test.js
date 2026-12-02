import test from 'node:test';
import assert from 'node:assert/strict';
import { readStored, storeSession } from './auth.js';
import { createAuthApi } from './authApi.js';

test('the auth client signs in and uses the bearer token to restore and revoke the session', async () => {
  const profile = { user: { id: 'olivia' }, expiresAt: 2000 };
  const requests = [];
  const api = createAuthApi('/api/', async (url, options) => {
    requests.push([url, options.method ?? 'GET', options.headers.Authorization]);
    if (options.method === 'POST') {
      assert.deepEqual(JSON.parse(options.body), { email: 'olivia@example.com', password: 'Orderly123!' });
      return Response.json({ ...profile, accessToken: 'session-token' });
    }
    if (options.method === 'DELETE') return new Response(null, { status: 204 });
    return Response.json(profile);
  });

  const session = await api.login('olivia@example.com', 'Orderly123!');
  assert.deepEqual(await api.session(session.accessToken), profile);
  assert.equal(await api.logout(session.accessToken), undefined);
  assert.deepEqual(requests, [
    ['/api/auth/login', 'POST', undefined],
    ['/api/auth/session', 'GET', 'Bearer session-token'],
    ['/api/auth/session', 'DELETE', 'Bearer session-token'],
  ]);
});

test('the auth client exposes invalid credentials separately from unavailable service', async () => {
  const api = createAuthApi('/api', async () =>
    Response.json({ message: 'Invalid email or password' }, { status: 401 }),
  );
  await assert.rejects(api.login('olivia@example.com', 'wrong'), { status: 401 });
});

test('session storage restores a token and logout removes it, with safe fallback on malformed storage', () => {
  const items = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
  storeSession('test', 'session-token');
  assert.equal(readStored('test', null), 'session-token');
  storeSession('test', null);
  assert.equal(readStored('test', null), null);
  items.set('test', '{bad json');
  assert.equal(readStored('test', null), null);
  delete globalThis.sessionStorage;
  assert.doesNotThrow(() => storeSession('test', 'session-token'));
});
