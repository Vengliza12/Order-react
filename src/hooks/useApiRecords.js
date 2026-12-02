import { useEffect, useState } from "react";

export default function useApiRecords(api, enabled) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    api
      .list(AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]))
      .then((items) => {
        if (active) setRecords(items);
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
  }, [api, enabled, revision]);

  async function save(id, fields) {
    const record = id ? await api.update(id, fields) : await api.create(fields);
    setRecords((current) =>
      id
        ? current.map((item) => (item.id === id ? record : item))
        : [...current, record],
    );
  }

  async function remove(id) {
    await api.remove(id);
    setRecords((current) => current.filter((record) => record.id !== id));
  }

  return {
    records,
    loading,
    error,
    save,
    remove,
    reload: () => setRevision((value) => value + 1),
  };
}
