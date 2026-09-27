import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient, scoped } from "../src/api.js";
import { editorFor as companyEditor } from "../src/features/companies/editor.js";
import { editorFor as userEditor } from "../src/features/users/editor.js";
import { editorFor as tankEditor } from "../src/features/tanks/editor.js";
import { editorFor as deviceEditor } from "../src/features/devices/editor.js";
const response = (data, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(data), { status });
test("cookie and CSRF request contract, no bearer token or browser token storage", async () => {
  const calls = [];
  const client = createApiClient({
    fetchImpl: async (...args) => {
      calls.push(args);
      return response(
        args[0].endsWith("/csrf") ? { token: "test-csrf" } : { ok: true },
      );
    },
  });
  await client.refreshCsrf();
  await client.request("/api/companies", "POST", { companyName: "Example" });
  assert.equal(calls[1][1].credentials, "same-origin");
  assert.equal(calls[1][1].headers["X-CSRF-TOKEN"], "test-csrf");
  assert.equal(calls[1][1].headers.Authorization, undefined);
  assert.equal(calls[1][1].body, JSON.stringify({ companyName: "Example" }));
});
test("401 clears session once and invalidates older in-flight requests", async () => {
  let invalidations = 0,
    resolveOld;
  const client = createApiClient({
    onUnauthorized: () => invalidations++,
    fetchImpl: async (path) =>
      path === "/old"
        ? new Promise((resolve) => (resolveOld = resolve))
        : response({ message: "Expired" }, 401),
  });
  const old = client.request("/old");
  await assert.rejects(client.request("/current"), /Expired/);
  resolveOld(response({ sensitive: "stale" }));
  await assert.rejects(old, { name: "AbortError" });
  assert.equal(invalidations, 1);
});
test("login rejection stays a form error; 403 does not end session", async () => {
  let invalidations = 0;
  const client = createApiClient({
    onUnauthorized: () => invalidations++,
    fetchImpl: async (path) =>
      response({ message: "Denied" }, path === "/login" ? 401 : 403),
  });
  await assert.rejects(
    client.request("/login", "POST", {}, { anonymous: true }),
    /Denied/,
  );
  await assert.rejects(client.request("/forbidden"), /Denied/);
  assert.equal(invalidations, 0);
});
test("204, validation errors and cancellation preserve fetch behavior", async () => {
  let options;
  const client = createApiClient({
    fetchImpl: async (path, opt) => {
      options = opt;
      return path === "/empty"
        ? response(null, 204)
        : response({ errors: { Name: ["Required"] } }, 400);
    },
  });
  const signal = new AbortController().signal;
  assert.equal(
    await client.request("/empty", "GET", undefined, { signal }),
    null,
  );
  assert.equal(options.signal, signal);
  await assert.rejects(client.request("/bad"), /Required/);
});
test("management editor payloads and paths retain existing contracts", async () => {
  const calls = [];
  const api = async (...args) => {
    calls.push(args);
    return { key: "test-only-key" };
  };
  await companyEditor(null, api, 7, (x) => x).save({
    companyName: "A",
    email: "a@example.test",
    password: "test",
  });
  assert.deepEqual(calls.pop(), [
    "/api/companies",
    "POST",
    { companyName: "A", email: "a@example.test", password: "test" },
  ]);
  await userEditor({ userId: 12 }, api, 7, (x) => x).save({
    name: "U",
    email: "",
    password: "",
  });
  assert.deepEqual(calls.pop(), [
    "/api/management/users/12?companyId=7",
    "PUT",
    { name: "U", email: null, password: null },
  ]);
  await tankEditor({ tankId: 3 }, api, 7, (x) => x).save({
    capacity: 1500,
    isEnabled: false,
  });
  assert.deepEqual(calls.pop(), [
    "/api/management/tanks/3?companyId=7",
    "PUT",
    { capacity: 1500, isEnabled: false },
  ]);
  const message = await deviceEditor(null, api, 7, (x) => x).save({
    deviceId: "esp",
    tankId: 3,
  });
  assert.deepEqual(calls.pop(), [
    "/api/management/devices?companyId=7",
    "POST",
    { deviceId: "esp", tankId: 3 },
  ]);
  assert.equal(message, "Device key (copy now): test-only-key");
  assert.equal(
    scoped("transactions?page=2", 7),
    "/api/management/transactions?page=2&companyId=7",
  );
});
