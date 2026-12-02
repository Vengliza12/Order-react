export function createResourceApi(
  resource,
  baseUrl = "/api",
  fetcher = (...args) => fetch(...args),
) {
  const base = baseUrl.replace(/\/+$/, "");
  async function request(path, { body, signal, headers, ...options } = {}) {
    let response;
    try {
      response = await fetcher(`${base}/${resource}${path}`, {
        ...options,
        signal: signal ?? AbortSignal.timeout(15000),
        headers: {
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...headers,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new Error(
        "Cannot reach the server. Check your connection and try again.",
      );
    }
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      const message = Array.isArray(problem?.message)
        ? problem.message.join(" ")
        : problem?.message;
      throw Object.assign(
        new Error(
          typeof message === "string"
            ? message
            : `Request failed (${response.status}). Please try again.`,
        ),
        { status: response.status },
      );
    }
    if (response.status === 204) return undefined;
    return response.json();
  }
  return {
    request,
    list: (signal) => request("", { signal }),
    create: (body) => request("", { method: "POST", body }),
    update: (id, body) =>
      request(`/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    remove: (id) => request(`/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };
}
