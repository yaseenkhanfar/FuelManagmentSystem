// The existing server authenticates dashboard requests with HttpOnly Identity cookies.
// Cookie expiry is deliberately inaccessible to JavaScript; the server is authoritative.
export function createApiClient({
  fetchImpl = (...args) => fetch(...args),
  onUnauthorized = () => {},
} = {}) {
  let csrf;
  let generation = 0;
  async function request(
    path,
    method = "GET",
    body,
    { signal, anonymous = false } = {},
  ) {
    const started = generation;
    const response = await fetchImpl(path, {
      method,
      signal,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (started !== generation)
      throw new DOMException("Session changed", "AbortError");
    if (response.status === 401 && !anonymous) {
      csrf = undefined;
      generation++;
      onUnauthorized();
    }
    if (response.status === 204) return null;
    const data = await response
      .json()
      .catch(() => ({ message: "Request failed. Please try again." }));
    if (!response.ok)
      throw new Error(
        data.message ||
          Object.values(data.errors || {})
            .flat()
            .join(" ") ||
          "Request failed. Please try again.",
      );
    return data;
  }
  return {
    request,
    async refreshCsrf() {
      csrf = (
        await request("/api/account/csrf", "GET", undefined, {
          anonymous: true,
        })
      ).token;
    },
    clear() {
      csrf = undefined;
      generation++;
    },
  };
}
export function scoped(path, companyId) {
  return `/api/management/${path}${path.includes("?") ? "&" : "?"}companyId=${companyId || ""}`;
}
