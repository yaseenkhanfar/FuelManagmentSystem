import { scoped as scope } from "../../api.js";
export function editorFor(r, request, companyId, tText) {
  const api = request,
    scoped = (path) => scope(path, companyId);
  const edit = (title, fields, save) => ({ title, fields, save });
  return edit(
    r ? "Configure tank" : "Add tank",
    [
      ["name", "Tank name", "text", r?.name || ""],
      ["capacity", "Capacity (L)", "number", r?.capacity || 1000],
      [
        "pulsesPerLiter",
        "Calibrated pulses per liter",
        "number",
        r?.pulsesPerLiter || 0,
      ],
      [
        "emptyVoltage",
        "Measured empty voltage",
        "number",
        r?.emptyVoltage || 0,
      ],
      ["fullVoltage", "Measured full voltage", "number", r?.fullVoltage || 0],
      [
        "maxDurationSeconds",
        "Maximum duration (seconds)",
        "number",
        r?.maxDurationSeconds || 300,
      ],
      [
        "flowTimeoutSeconds",
        "Flow timeout (seconds)",
        "number",
        r?.flowTimeoutSeconds || 10,
      ],
      [
        "maxTransactionLiters",
        "Maximum transaction (L)",
        "number",
        r?.maxTransactionLiters || 50,
      ],
      [
        "isEnabled",
        "Enable dispensing (requires calibration)",
        "checkbox",
        r?.isEnabled || false,
      ],
    ],
    (data) =>
      api(
        scoped("tanks" + (r ? "/" + r.tankId : "")),
        r ? "PUT" : "POST",
        data,
      ),
  );
}
