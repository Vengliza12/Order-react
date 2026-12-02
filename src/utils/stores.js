import { initialOrders, initialProducts } from "../data.js";
import { initialPermissions } from "../accessData.js";

export const WORKSPACE_KEY = "orderly.stores.v1";
export const MAIN_STORE_ID = "main-store";

export function createWorkspace() {
  return {
    stores: [
      {
        id: MAIN_STORE_ID,
        name: "Main Store",
        address: "",
        phone: "",
        email: "",
      },
    ],
    activeStoreId: MAIN_STORE_ID,
    products: initialProducts.map((product) => ({
      ...product,
      storeId: MAIN_STORE_ID,
    })),
    orders: initialOrders.map((order) => ({
      ...order,
      storeId: MAIN_STORE_ID,
    })),
  };
}

export function restoreWorkspace(stored) {
  if (
    !stored ||
    !Array.isArray(stored.stores) ||
    !stored.stores.length ||
    !stored.stores.every(
      (store) => typeof store.id === "string" && typeof store.name === "string",
    ) ||
    !Array.isArray(stored.products) ||
    !Array.isArray(stored.orders)
  )
    return createWorkspace();
  return {
    ...stored,
    activeStoreId: stored.stores.some(
      (store) => store.id === stored.activeStoreId,
    )
      ? stored.activeStoreId
      : stored.stores[0].id,
  };
}

export function recordsForStore(workspace, storeId, collection) {
  return workspace[collection].filter((record) => record.storeId === storeId);
}

export function syncWorkspaceStores(workspace, stores, idMap = {}) {
  if (!stores.length) throw new Error("At least one store is required");
  const mapped = idMap[workspace.activeStoreId] ?? workspace.activeStoreId;
  const remap = (record) =>
    idMap[record.storeId]
      ? { ...record, storeId: idMap[record.storeId] }
      : record;
  return {
    ...workspace,
    stores,
    storeApiVersion: 1,
    activeStoreId: stores.some((store) => store.id === mapped)
      ? mapped
      : stores[0].id,
    products: workspace.products.map(remap),
    orders: workspace.orders.map(remap),
  };
}

export function updateStoreRecords(workspace, storeId, collection, update) {
  if (!workspace.stores.some((store) => store.id === storeId)) return workspace;
  const records = update(recordsForStore(workspace, storeId, collection));
  return {
    ...workspace,
    [collection]: [
      ...workspace[collection].filter((record) => record.storeId !== storeId),
      ...records.map((record) => ({ ...record, storeId })),
    ],
  };
}

export function storeDeletionReason(workspace, storeId) {
  if (workspace.stores.length <= 1) return "Keep at least one store.";
  if (
    workspace.products.some((record) => record.storeId === storeId) ||
    workspace.orders.some((record) => record.storeId === storeId)
  ) {
    return "Only empty stores can be deleted. This store has products or order history.";
  }
  return "";
}

export function removeStore(workspace, storeId) {
  if (storeDeletionReason(workspace, storeId)) return workspace;
  const stores = workspace.stores.filter((store) => store.id !== storeId);
  return {
    ...workspace,
    stores,
    activeStoreId:
      workspace.activeStoreId === storeId
        ? stores[0].id
        : workspace.activeStoreId,
  };
}

export function migrateStorePermission(access) {
  if (access.storePermissionVersion === 1) return access;
  const permission = initialPermissions.find(
    (item) => item.id === "stores.manage",
  );
  return {
    ...access,
    storePermissionVersion: 1,
    permissions: access.permissions.some((item) => item.id === permission.id)
      ? access.permissions
      : [...access.permissions, permission],
    roles: access.roles.map((role) =>
      role.id === "admin" && !role.permissionIds.includes(permission.id)
        ? { ...role, permissionIds: [...role.permissionIds, permission.id] }
        : role,
    ),
  };
}
