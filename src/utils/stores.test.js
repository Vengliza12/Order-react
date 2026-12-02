import test from 'node:test';
import assert from 'node:assert/strict';
import { initialRoles, initialPermissions } from '../accessData.js';
import { createWorkspace, restoreWorkspace, recordsForStore, updateStoreRecords, storeDeletionReason, removeStore, migrateStorePermission } from './stores.js';

function twoStores() {
  const workspace = createWorkspace();
  return { ...workspace, stores: [...workspace.stores, { id: 'branch', name: 'Branch Store', address: '', phone: '', email: '' }], activeStoreId: 'branch' };
}

test('existing demo data belongs to Main Store and a new store starts empty', () => {
  const workspace = twoStores();
  assert.equal(recordsForStore(workspace, 'main-store', 'products').length, 5);
  assert.equal(recordsForStore(workspace, 'main-store', 'orders').length, 5);
  assert.deepEqual(recordsForStore(workspace, 'branch', 'products'), []);
  assert.deepEqual(recordsForStore(workspace, 'branch', 'orders'), []);
});

test('adding, updating and deleting branch records preserves Main Store data and totals', () => {
  let workspace = twoStores();
  const mainProducts = recordsForStore(workspace, 'main-store', 'products');
  const mainOrders = recordsForStore(workspace, 'main-store', 'orders');
  workspace = updateStoreRecords(workspace, 'branch', 'products', () => [{ id: 'product-branch', name: 'Branch Coffee', stock: 2 }]);
  workspace = updateStoreRecords(workspace, 'branch', 'orders', () => [{ id: 'ORD-1053', customer: 'Branch Customer', status: 'Pending', total: 12 }]);
  workspace = updateStoreRecords(workspace, 'branch', 'orders', (orders) => orders.map((order) => ({ ...order, status: 'Completed' })));
  const branchOrders = recordsForStore(workspace, 'branch', 'orders');
  assert.equal(branchOrders[0].storeId, 'branch');
  assert.equal(branchOrders.filter((order) => order.status === 'Completed').reduce((sum, order) => sum + order.total, 0), 12);
  workspace = updateStoreRecords(workspace, 'branch', 'products', () => []);
  workspace = updateStoreRecords(workspace, 'branch', 'orders', () => []);
  assert.deepEqual(recordsForStore(workspace, 'main-store', 'products'), mainProducts);
  assert.deepEqual(recordsForStore(workspace, 'main-store', 'orders'), mainOrders);
});

test('a record update cannot move another store records or write to a missing store', () => {
  const workspace = twoStores();
  const updated = updateStoreRecords(workspace, 'branch', 'products', () => [{ id: 'new', storeId: 'main-store' }]);
  assert.equal(recordsForStore(updated, 'branch', 'products')[0].storeId, 'branch');
  assert.equal(updateStoreRecords(workspace, 'missing', 'orders', () => []), workspace);
});

test('deletion protects populated and last stores and switches away from an empty deleted store', () => {
  const workspace = twoStores();
  assert.match(storeDeletionReason(workspace, 'main-store'), /history/);
  assert.equal(removeStore(workspace, 'main-store'), workspace);
  const removed = removeStore(workspace, 'branch');
  assert.equal(removed.stores.length, 1);
  assert.equal(removed.activeStoreId, 'main-store');
  assert.equal(removeStore(removed, 'main-store'), removed);
});

test('workspace restoration retains store data and fixes missing selected stores', () => {
  const workspace = twoStores();
  assert.deepEqual(restoreWorkspace(JSON.parse(JSON.stringify(workspace))), workspace);
  assert.equal(restoreWorkspace({ ...workspace, activeStoreId: 'missing' }).activeStoreId, 'main-store');
  assert.equal(restoreWorkspace(null).stores[0].name, 'Main Store');
  assert.equal(restoreWorkspace({ stores: [] }).stores.length, 1);
});

test('existing admin sessions gain store management once without overriding later permission changes', () => {
  const access = {
    roles: initialRoles.map((role) => ({ ...role, permissionIds: role.permissionIds.filter((id) => id !== 'stores.manage') })),
    permissions: initialPermissions.filter((permission) => permission.id !== 'stores.manage'),
  };
  const migrated = migrateStorePermission(access);
  assert.equal(migrated.permissions.some((permission) => permission.id === 'stores.manage'), true);
  assert.equal(migrated.roles.find((role) => role.id === 'admin').permissionIds.includes('stores.manage'), true);
  assert.equal(migrated.roles.find((role) => role.id === 'staff').permissionIds.includes('stores.manage'), false);
  const changed = { ...migrated, permissions: [] };
  assert.equal(migrateStorePermission(changed), changed);
});
