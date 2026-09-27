import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { chromium } = await import(
  pathToFileURL(
    resolve(
      process.env.PLAYWRIGHT_MODULE || "node_modules/playwright/index.mjs",
    ),
  ).href
);
const webroot = resolve("../wwwroot"),
  artifacts = resolve("../../.tools/react-migration");
await mkdir(artifacts, { recursive: true });
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname,
      legacy = pathname.startsWith("/legacy");
    const file = legacy
      ? resolve(
          artifacts,
          pathname === "/legacy" ? "legacy.html" : pathname.slice(8),
        )
      : resolve(webroot, pathname === "/" ? "index.html" : "." + pathname);
    if (!file.startsWith(webroot) && !file.startsWith(artifacts)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(file);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".woff2": "font/woff2",
        ".ttf": "font/ttf",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(
      legacy && extname(file) === ".html"
        ? data
            .toString()
            .replaceAll('src="/app.js', 'src="/legacy/app.js')
            .replaceAll('src="/i18n.js', 'src="/legacy/i18n.js')
            .replaceAll('src="/theme.js', 'src="/legacy/theme.js')
            .replaceAll('src="/particles.js', 'src="/legacy/particles.js')
        : data,
    );
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  headless: true,
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
const errors = [],
  calls = [];
let signedIn = false,
  system = false,
  expire = false;
const tank = {
  tankId: 3,
  name: "North tank",
  capacity: 1000,
  quantity: 650,
  levelPercentage: 65,
  isEnabled: true,
  sensorValid: true,
  lastReadingAt: new Date().toISOString(),
  pulsesPerLiter: 10,
  emptyVoltage: 0,
  fullVoltage: 10,
  maxDurationSeconds: 300,
  flowTimeoutSeconds: 10,
  maxTransactionLiters: 50,
};
const transaction = {
  transactionId: "tx-1",
  user: "Operator",
  rfid: "26:123456",
  tank: "North tank",
  companyId: 7,
  quantity: 20,
  pulseCount: 200,
  status: "Completed",
  createdAt: "2026-09-25T10:00:00Z",
  startTime: "2026-09-25T10:00:00Z",
  endTime: "2026-09-25T10:01:00Z",
};
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
await context.addInitScript(() => {
  // Observe React's DevTools integration without logging props or session values.
  window.__renderCounts = {};
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true,
    inject: () => 1,
    onCommitFiberUnmount() {},
    onCommitFiberRoot(_id, root) {
      function visit(fiber) {
        if (!fiber) return;
        const type = fiber.type;
        const name = typeof type === "function" ? type.name : type?.type?.name;
        if (name && fiber.flags & 1)
          window.__renderCounts[name] = (window.__renderCounts[name] || 0) + 1;
        visit(fiber.child);
        visit(fiber.sibling);
      }
      visit(root.current);
    },
  };
  localStorage.setItem("yakh-language", "en");
  localStorage.setItem("fluenta-theme", "light");
});
await context.route("**/api/**", async (route) => {
  const r = route.request(),
    url = new URL(r.url()),
    path = url.pathname,
    method = r.method();
  calls.push({ path, query: url.search, method, body: r.postDataJSON() });
  let data = {},
    status = 200;
  if (path.endsWith("/csrf")) data = { token: "test-csrf" };
  else if (path.endsWith("/login")) {
    if (r.postDataJSON().password === "bad") {
      status = 401;
      data = { message: "Invalid credentials or inactive account." };
    } else signedIn = true;
  } else if (path.endsWith("/logout")) {
    signedIn = false;
    status = 204;
  } else if (!signedIn || expire) {
    status = 401;
    data = { message: "Expired" };
  } else if (path.endsWith("/me"))
    data = {
      name: "Test administrator",
      companyId: system ? null : 7,
      roles: [system ? "SystemAdmin" : "CompanyAdmin"],
    };
  else if (method !== "GET")
    data = path.endsWith("/devices") ? { key: "test-device-key" } : {};
  else if (path.endsWith("/dashboard"))
    data = { tanks: [tank], users: 2, recentTransactions: [transaction] };
  else if (path.endsWith("/tanks")) data = [tank];
  else if (path.endsWith("/users"))
    data = [
      {
        userId: 11,
        name: "<img src=x onerror=alert(1)>",
        rfid: "26:123456",
        isAdmin: false,
        isActive: true,
      },
    ];
  else if (path.endsWith("/devices"))
    data = Array.from(
      { length: process.env.PROFILE_REACT ? 500 : 1 },
      (_, index) => ({
        deviceId: `esp-${index + 1}`,
        tankId: 3,
        state: "IDLE",
        lastSeenAt: "2026-09-25T10:00:00Z",
        isActive: true,
      }),
    );
  else if (path.endsWith("/transactions"))
    data = {
      items: Array.from(
        { length: process.env.PROFILE_REACT ? 20 : 1 },
        (_, index) => ({ ...transaction, transactionId: `tx-${index + 1}` }),
      ),
      total: 42,
      page: Number(url.searchParams.get("page")) || 1,
    };
  else if (path === "/api/companies")
    data = [
      {
        companyId: 7,
        companyName: "Example Company",
        email: "owner@example.test",
        isActive: true,
        createdAt: "2026-09-25T10:00:00Z",
      },
    ];
  await route.fulfill({
    status,
    contentType: "application/json",
    body: status === 204 ? "" : JSON.stringify(data),
  });
});
const page = await context.newPage();
page.setDefaultTimeout(8000);
page.on("pageerror", (e) => errors.push(e.message));
const visible = (s) => page.locator(s).first().waitFor({ state: "visible" });
const nav = async (name) => {
  await page
    .locator("#navigation button")
    .filter({ hasText: new RegExp("^" + name + "$") })
    .click();
  await page
    .locator("#page-title")
    .filter({ hasText: new RegExp("^" + name + "$") })
    .waitFor();
};
try {
  if (process.env.COMPARE_LEGACY) {
    await page.goto(base + "/legacy");
    await visible("#login");
    await page.addStyleTag({ content: "#particles{visibility:hidden}" });
    await page.screenshot({
      path: resolve(artifacts, "login-before.png"),
      fullPage: true,
    });
    const before = await page.locator("#login-form").boundingBox();
    await page.goto(base);
    await visible("#login");
    await page.addStyleTag({ content: "#particles{visibility:hidden}" });
    await page.screenshot({
      path: resolve(artifacts, "login-after.png"),
      fullPage: true,
    });
    assert.deepEqual(await page.locator("#login-form").boundingBox(), before);
  } else {
    await page.goto(base);
    await visible("#login");
  }
  await page.locator("[name=email]").fill("admin@example.test");
  await page.locator("[name=password]").fill("bad");
  await page.locator("#login-form button[type=submit]").click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Invalid credentials" })
    .waitFor();
  await page.locator("[name=password]").fill("test-password");
  await page.locator("#login-form button[type=submit]").click();
  await visible(".tank-card");
  assert.match(page.url(), /#\/overview/);
  await page.screenshot({
    path: resolve(artifacts, "overview-after.png"),
    fullPage: true,
  });
  if (process.env.COMPARE_LEGACY) {
    const legacy = await context.newPage();
    await legacy.goto(base + "/legacy");
    await legacy.locator(".tank-card").waitFor();
    for (const name of [
      "Overview",
      "Tanks",
      "Users",
      "Devices",
      "Transactions",
    ]) {
      if (name !== "Overview") {
        await nav(name);
        await legacy
          .locator("#navigation button")
          .filter({ hasText: new RegExp("^" + name + "$") })
          .click();
      }
      await page.locator("#page tbody tr").waitFor();
      await legacy.locator("#page tbody tr").waitFor();
      for (const selector of [
        ".page-title",
        "#page table",
        "header",
        "aside",
      ]) {
        const actual = await page.locator(selector).boundingBox(),
          expected = await legacy.locator(selector).boundingBox();
        for (const key of ["x", "y", "width", "height"])
          assert(
            Math.abs(actual[key] - expected[key]) < 1,
            name + " " + selector + " " + key + " changed",
          );
      }
      await page.screenshot({
        path: resolve(artifacts, name.toLowerCase() + "-after.png"),
        fullPage: true,
      });
      await legacy.screenshot({
        path: resolve(artifacts, name.toLowerCase() + "-before.png"),
        fullPage: true,
      });
    }
    await legacy.close();
  }
  for (const name of ["Tanks", "Users", "Devices"]) {
    await nav(name);
    await visible("#page tbody tr");
    await page.locator("#add").click();
    await visible("#editor");
    assert.equal(
      await page.locator("#editor input").count(),
      name === "Tanks" ? 9 : name === "Users" ? 6 : 2,
    );
    await page.locator("#close-editor").click();
  }
  console.log("Users checks");
  await nav("Users");
  await visible("#page tbody tr");
  assert.equal(await page.locator("#page tbody img").count(), 0);
  assert.match(
    await page.locator("#page").innerText(),
    /<img src=x onerror=alert\(1\)>/,
  );
  await page.locator("#page button").filter({ hasText: "Edit" }).click();
  await visible("#editor");
  await page.locator("#fields [name=name]").fill("Changed name");
  await page.locator("#edit-form button[type=submit]").click();
  await page.locator("#editor").waitFor({ state: "detached" });
  assert(
    calls.some(
      (c) =>
        c.method === "PUT" &&
        c.path.endsWith("/users/11") &&
        c.body.name === "Changed name" &&
        c.body.email === null,
    ),
  );
  console.log("Devices checks");
  await nav("Devices");
  await visible("#page tbody tr");
  const deviceRenders = await page.evaluate(
    () => window.__renderCounts.DevicesView || 0,
  );
  await page.locator("#add").click();
  if (process.env.PROFILE_REACT) {
    assert(
      deviceRenders > 0,
      "Use a development build for named render counts",
    );
    assert.equal(
      await page.evaluate(() => window.__renderCounts.DevicesView),
      deviceRenders,
      "Opening editor must not re-render device list",
    );
  }
  await page.locator("#fields [name=deviceId]").fill("esp-new");
  await page.locator("#fields [name=tankId]").fill("3");
  await page.locator("#edit-form button[type=submit]").click();
  await page
    .locator("#notice")
    .filter({ hasText: "test-device-key" })
    .waitFor();
  await page
    .locator("#page button")
    .filter({ hasText: "Disable" })
    .first()
    .click();
  await page.waitForTimeout(100);
  assert(
    calls.some(
      (c) => c.method === "DELETE" && c.path.endsWith("/devices/esp-1"),
    ),
  );
  console.log("Transactions checks");
  await nav("Transactions");
  await visible("#filters");
  const transactionRenders = await page.evaluate(
    () => window.__renderCounts.TransactionsView || 0,
  );
  await page.locator("[name=search]").fill("Operator");
  if (process.env.PROFILE_REACT) {
    assert(transactionRenders > 0);
    assert.equal(
      await page.evaluate(() => window.__renderCounts.TransactionsView),
      transactionRenders,
      "Typing must not re-render transaction rows",
    );
  }
  await page.locator("[name=to]").fill("2026-09-25");
  await page.locator("[name=sort]").selectOption("quantity");
  await page.locator("#filters button").click();
  await page.waitForTimeout(100);
  await page.locator("#next").click();
  await page.waitForTimeout(100);
  assert(
    calls.some(
      (c) =>
        c.path.endsWith("/transactions") &&
        new URLSearchParams(c.query).get("page") === "2" &&
        new URLSearchParams(c.query).get("to") === "2026-09-25T23:59:59.999Z",
    ),
  );
  await nav("Tanks");
  console.log("Transactions checks");
  await nav("Transactions");
  await visible("#filters");
  assert.equal(await page.locator("[name=search]").inputValue(), "Operator");
  await page.reload();
  await visible("#filters");
  assert.match(page.url(), /#\/transactions/);
  await page.locator("#workspace-language").click();
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.locator("[data-theme-toggle]").click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.screenshot({
    path: resolve(artifacts, "transactions-ar-dark.png"),
    fullPage: true,
  });
  await page.locator("#workspace-language").click();
  expire = true;
  await page
    .locator("#navigation button")
    .filter({ hasText: /^Devices$/ })
    .click();
  await visible("#login");
  assert.match(page.url(), /#\/login/);
  expire = false;
  system = true;
  await page.locator("[name=email]").fill("admin@example.test");
  await page.locator("[name=password]").fill("test-password");
  await page.locator("#login-form button[type=submit]").click();
  await visible("#page tbody tr");
  assert.match(page.url(), /#\/companies/);
  assert.equal(await page.locator("#navigation button").count(), 1);
  await page.locator("#add").click();
  await visible("#editor");
  await page.locator("[name=companyName]").fill("New Company");
  await page.locator("#fields [name=email]").fill("new@example.test");
  await page.locator("#fields [name=password]").fill("Long-password-123!");
  await page.locator("#edit-form button[type=submit]").click();
  await page.locator("#editor").waitFor({ state: "detached" });
  assert(
    calls.some(
      (c) =>
        c.path === "/api/companies" &&
        c.method === "POST" &&
        c.body.companyName === "New Company",
    ),
  );
  await page.goto(base + "/#/devices");
  await visible("#page-title");
  await page.waitForTimeout(100);
  assert.match(page.url(), /#\/companies/);
  await page.locator("#logout").click();
  await visible("#login");
  assert.equal(signedIn, false);
  if (process.env.COMPARE_LEGACY) {
    await page.setViewportSize({width:390,height:844});
    const legacy = await context.newPage();
    await legacy.setViewportSize({width:390,height:844});
    await legacy.goto(base + '/legacy');
    await legacy.locator('#login-form').waitFor();
    for (const mode of ['light-en','light-ar','dark-ar']) {
      if (mode === 'light-ar') {
        await page.locator('#language-toggle').click();
        await legacy.locator('#language-toggle').click();
      }
      if (mode === 'dark-ar') {
        await page.locator('#login [data-theme-toggle]').click();
        // Both tabs share the existing theme preference via the storage event.
        await legacy.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
      }
      assert.deepEqual(await page.locator('#login-form').boundingBox(),await legacy.locator('#login-form').boundingBox());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
      await page.screenshot({path:resolve(artifacts,`mobile-${mode}-after.png`),fullPage:true});
    }
    await legacy.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Browser checks passed: login geometry, login errors, all routes, CRUD payloads, XSS escaping, filters/paging, preferences, refresh, role guards, 401 and logout.",
  );
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
