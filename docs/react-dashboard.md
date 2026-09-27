# React dashboard

The dashboard source is `FuelManagement.PL/ClientApp`; ASP.NET continues to serve
its compiled files from `FuelManagement.PL/wwwroot` using the existing middleware.
No controller, service, DTO, authentication configuration, or backend route changed.

## Build and run

Use Node.js 20.19+ (Node 24 was used for verification):

```powershell
npm ci --prefix FuelManagement.PL/ClientApp
npm run build --prefix FuelManagement.PL/ClientApp
dotnet run --project FuelManagement.PL --urls https://localhost:7243
```

Run the frontend build **before** `dotnet build` / `dotnet publish` when changing
frontend sources. Generated `wwwroot/index.html` and `wwwroot/react/` are checked
in, so an unchanged checkout can run without Node. The build only replaces its
own generated JavaScript and entry HTML; CSS, fonts, images and favicon stay in
wwwroot. Do not edit generated bundles manually.

Runtime dependencies are only React, React DOM and React Router DOM. esbuild is
the sole development dependency, needed for JSX compilation and route splitting.
The lockfile fixes transitive dependency versions. No CSS/state framework was added.

## Structure and routing

- `src/main.jsx`: entry, lazy routes, session and role guards, workspace shell.
- `src/auth.jsx`: session Context, cookie-session restoration, login and logout.
- `src/api.js`: centralized same-origin fetch, CSRF, cancellation, 401 invalidation.
- `src/features/*/Route.jsx`: feature data, requests and local state.
- `src/features/*/View.jsx`: memoized presentational components.
- `src/features/*/editor.js`: original field definitions and mutation contracts.
- `src/useManagement.js`: shared CRUD lifecycle, scoped to each mounted feature.
- `src/ui.jsx`: shared table, tank card, modal, branding and page components.
- `src/preferences.jsx` / `translations.js`: existing theme/language preferences.
- `src/features/login/particles.js`: original canvas effect with effect cleanup.

Routes use `HashRouter` (`/#/overview`, `/#/companies`, etc.). Hash locations never
reach ASP.NET, so direct links and refreshes work without adding a server fallback.
React Router handles navigation and logout without full-page reloads. Only the
active feature mounts; overview requests poll every ten seconds and stop when
leaving that route. Pending reads abort on unmount or when query parameters change.

Auth, locale and theme use separate Context values; a CSS theme change does not
invalidate table data or translated views. Feature records, errors, pagination,
and modal state stay local. The workspace Outlet retains only a ref to the last
applied transaction filters, preserving them across navigation as in the original;
it is cleared on logout and never persists to browser storage. Stable entity IDs
key rows and cards. Memoized views and callbacks isolate form edits from tables.

## Authentication compatibility

The repository's dashboard actually uses **ASP.NET Identity HttpOnly cookies plus
antiforgery tokens**, not JWT. `AccountController.Login` returns a success message;
`/api/account/me` returns user information and roles, with no token or expiry.
The ESP32's separate API-key scheme is unchanged.

Therefore this frontend deliberately does not invent JWTs, attach a Bearer header,
decode claims, or estimate cookie expiry. A pre-request JWT expiry check cannot be
implemented against this contract: HttpOnly cookies and their expiry are not
readable by JavaScript. Cookie validity and authorization remain enforced by ASP.NET.
The central wrapper explicitly sends same-origin credentials and the existing
`X-CSRF-TOKEN`. An authenticated 401 clears the session and redirects to login;
responses from an earlier session are discarded. Invalid login credentials remain
a form error, and a 403 does not incorrectly log out the user. CSRF refreshes after
login and session restoration are retained. No tokens are stored in web storage.

All data is rendered through React text interpolation; no `dangerouslySetInnerHTML`
or DOM-based translation is used. The one-time device key is displayed after
provisioning, preserving the required copy flow, but is never logged or persisted.
Only existing language and theme preferences use localStorage.

## Verification

```powershell
npm test --prefix FuelManagement.PL/ClientApp
dotnet build FuelManagement.slnx --no-restore
```

The Node built-in tests exercise CSRF/cookie contracts, 401 invalidation, stale
responses, 403/login errors, 204 responses, validation errors, request cancellation
and editor payloads. `tests/browser.mjs` is an optional browser acceptance harness
using externally available Playwright and Microsoft Edge; Playwright is not a
project dependency. It serves the actual generated bundle and intercepts API calls
with test fixtures, so it never creates production records:

```powershell
cd FuelManagement.PL/ClientApp
$env:PLAYWRIGHT_MODULE = 'C:/path/to/playwright/index.mjs'
node tests/browser.mjs
```

It checks all routes, authentication, edits, device-key display, disable requests,
transaction filtering/paging, Arabic/RTL, theme switching, direct-link refresh,
role restrictions, XSS escaping and logout. These browser checks use mocked API
responses; they are not a substitute for the existing SQL-backed integration suite.

For React DevTools inspection, run `npm run build -- --development` from ClientApp,
open the dashboard with the React DevTools extension, enable highlighting and record
Transactions and Devices. Opening an editor or typing a filter should not render
unchanged list views; applying a filter should render its new result only. Theme or
language changes intentionally update displayed content. Always rebuild production
assets afterwards with `npm run build`.

The automated harness can also run with `PROFILE_REACT=1` against a development
bundle: it observes React's DevTools hook to count named view renders and asserts
that opening the device editor and typing a transaction filter do not re-render
those lists, using 500 devices and a 20-row transaction page. This is hook-level instrumentation, not an interactive DevTools
Profiler recording. The old plain-JavaScript app has no React render baseline.
