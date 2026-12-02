import { createResourceApi } from "./resourceApi.js";

export function createStoresApi(baseUrl = "/api", fetcher) {
  return createResourceApi("stores", baseUrl, fetcher);
}
export const storesApi = createStoresApi(
  import.meta.env?.VITE_API_BASE_URL ?? "/api",
);

function contactFields(store) {
  return {
    name: store.name,
    address: store.address ?? "",
    phone: store.phone ?? "",
    email: store.email ?? "",
  };
}

export async function loadWorkspaceStores(workspace, api = storesApi, signal) {
  let stores = await api.list(signal);
  const idMap = {};
  if (workspace.storeApiVersion !== 1 || stores.length === 0) {
    for (const local of workspace.stores) {
      signal?.throwIfAborted();
      const legacyId = local.legacyId ?? local.id;
      const findMatch = (records) =>
        records.find(
          (store) => store.id === local.id || store.legacyId === legacyId,
        ) ??
        records.find(
          (store) =>
            store.name.trim().toLowerCase() === local.name.trim().toLowerCase(),
        );
      let remote = findMatch(stores);
      if (!remote) {
        try {
          remote = await api.create({ ...contactFields(local), legacyId });
          stores = [...stores, remote];
        } catch (error) {
          stores = await api.list(signal);
          remote = findMatch(stores);
          if (!remote) throw error;
        }
      }
      idMap[local.id] = remote.id;
    }
  }
  signal?.throwIfAborted();
  if (!stores.length) throw new Error("No stores are available. Please retry.");
  return { stores, idMap };
}
