# Testing and evidence

Run `dotnet run --project tests/FuelManagement.Tests`. It uses the actual HTTP
pipeline, Identity, antiforgery, EF migrations and a fresh SQL Server LocalDB database.
The final passing run completed 57 HTTP checks plus domain-value assertions:

- Admin/company login and provisioning; no public registration.
- Duplicate email/RFID rejection; user and tank creation.
- CompanyId spoofing ignored; cross-company mutations and history isolated.
- Device authentication, authorization denial/acceptance, one-time start, heartbeat.
- Calibrated pulse quantity, completion retry idempotency, conflict rejection.
- Sensor quantity updates without double subtraction; invalid sensor denial.
- Antiforgery enforcement and disabled-company access rejection.
- Expired lease, mid-flow tank disabling, invalid device credentials and restart recovery.

The initial C# build had no warnings/errors and migrations matched the model.
JavaScript passed `node --check`. Login layout was visually inspected in-browser.
ESP32 firmware compiled successfully (47,344 bytes RAM, 945,353 bytes flash).
Full dashboard interaction and physical tests should be performed on setup.

## Physical/manual acceptance plan

| Test | Required outcome |
|---|---|
| Unknown/disabled/wrong-company RFID | No energizing; denial logged |
| Known/invalid-parity Wiegand frames | Correct payload; invalid frame rejected |
| Maximum-rate pulse generator | Count exactly matches generator |
| Calibrated measured volume | Quantity matches independent reference |
| No-flow timeout | Both outputs close, transaction uploaded |
| Quantity/duration limits | Closure within measured software + hardware latency |
| Emergency loop opens | Local shutdown independent of HTTP; hardwired power cut |
| Company/tank/user disabled during flow | Renewal denied; no indefinite dispensing |
| WiFi loss/backend unavailable | Local stop; no unknown authorization; durable retry |
| Invalid TLS certificate | Connection rejected without insecure fallback |
| Sensor open/short/out-of-range | Denial/stop and invalid/stale UI indication |
| Restart mid-dispense | Outputs stay off; journal submitted as ReviewRequired |
| Repeated power interruptions | No automatic resume; reconcile physical totals |
| Lost completion response | One transaction despite repeated submission |
| Corrupt journal | Remains disabled for investigation |
| Stuck relay/valve | Independent interlock/feedback handles physical failure |
| ADC intermediate levels | Compare voltage and liters against independent measurements |
| User create/edit/disable/admin assignment | Correct access and retained history |
| Transactions search/filter/sort/paging | Results match the selected company |
| Tablet UI | Forms/cards usable; tables scroll without page overflow |

Also rehearse backups/restores and Azure staging before deployment. Compilation
and API simulation do not establish hardware safety or calibrated accuracy.

## React frontend migration

See [React dashboard verification](react-dashboard.md#verification) for the Node
contract tests and optional fixture-backed browser acceptance harness. Existing
backend tests and all physical/manual acceptance requirements above still apply.
