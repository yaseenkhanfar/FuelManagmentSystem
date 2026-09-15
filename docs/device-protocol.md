# Device protocol

All endpoints require HTTPS, X-Device-ID and X-Device-Key. The server resolves the
company/tank from the device record; browser authentication is not accepted here.

| Method and path | Request | Result |
|---|---|---|
| GET /api/device/configuration | none | Calibration, capacity, enabled flag, limits |
| POST /api/device/status | state, rawAdc, voltage, currentMa/null, sensorValid | Estimate and enabled flag |
| POST /api/device/authenticate-rfid | transactionId UUID, rfid | Authorized session |
| POST /api/device/dispensing/start | transactionId | Pulses/L and limits snapshot, 8-second lease |
| POST /api/device/dispensing/heartbeat | transactionId | Renew permission if still eligible |
| POST /api/device/dispensing/transaction | transactionId, pulseCount, elapsedMilliseconds, stopReason | Computed liters/status |

The UUID is persisted before authorization. Authorization expires after 15 seconds.
Start is not replayable: a lost response causes closure/settlement, not a late valve
opening. An open session locks the tank until completion. Only expired never-started
authorizations are automatically closed.

The local request-send time begins a lease, so slow responses cannot extend it.
The safety loop checks roughly every 5 ms; blocking HTTPS runs on the other core.
Lost network/lease, invalid sensor, emergency input, flow timeout, duration or quantity
limit closes both outputs. Actual stop latency also depends on the valve/circuit.

Identical completion retries return the existing transaction; conflicting totals or
reasons return 409. Rowversions guard concurrent updates. Liters use the session's
pulses/L snapshot. End time derives from server start plus device monotonic elapsed
time; dashboard timestamps display in browser local time.

Quantity is an absolute sensor estimate, so completion does not subtract it again.
Invalid samples preserve the last estimate but mark it invalid. Authorization needs
a valid sample within 20 seconds. The firmware posts the next level sample after
settling a transaction, which updates the estimate after dispensing.

NVS checkpoints the session once per second. Power loss can lose pulses since the
last checkpoint. Restart submissions are ReviewRequired and disable the tank;
investigate physical totals before re-enabling. Use persistent hardware counting,
FRAM or power hold-up if exact recovery from arbitrary power loss is required.
Corrupt journals remain blocked for service, not automatically erased.

No programmable LCD interface was supplied. The flow meter's built-in LCD is not
assumed to be controllable; startup diagnostics use serial. Standard Wiegand 26/34
parity is implemented; another format requires the exact reader specification.
