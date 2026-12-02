import { useEffect, useRef, useState } from "react";
import { storesApi, loadWorkspaceStores } from "../utils/storesApi";
import {
  removeStore,
  storeDeletionReason,
  syncWorkspaceStores,
} from "../utils/stores";

export default function useStores(enabled, workspace, setWorkspace) {
  const current = useRef(workspace);
  current.current = workspace;
  const mutating = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    loadWorkspaceStores(
      current.current,
      storesApi,
      AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
    )
      .then(({ stores, idMap }) => {
        if (active)
          setWorkspace((value) => syncWorkspaceStores(value, stores, idMap));
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, revision, setWorkspace]);

  async function mutate(action) {
    if (mutating.current)
      throw new Error("Another store change is in progress. Please try again.");
    mutating.current = true;
    setBusy(true);
    try {
      return await action();
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  }

  function save(id, fields) {
    return mutate(async () => {
      const store = id
        ? await storesApi.update(id, fields)
        : await storesApi.create(fields);
      setWorkspace((value) => ({
        ...value,
        stores: id
          ? value.stores.map((item) => (item.id === id ? store : item))
          : [...value.stores, store],
      }));
      return store;
    });
  }

  function remove(id) {
    return mutate(async () => {
      const reason = storeDeletionReason(current.current, id);
      if (reason) throw new Error(reason);
      await storesApi.remove(id);
      setWorkspace((value) => removeStore(value, id));
    });
  }

  return {
    loading,
    error,
    busy,
    save,
    remove,
    reload: () => setRevision((value) => value + 1),
  };
}
