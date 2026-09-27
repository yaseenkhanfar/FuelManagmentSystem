import { scoped as scope } from "../../api.js";
export function editorFor(r, request, companyId, tText) {
  const api = request,
    scoped = (path) => scope(path, companyId);
  const edit = (title, fields, save) => ({ title, fields, save });
  return edit(
    "Provision device",
    [
      ["deviceId", "Device ID"],
      ["tankId", "Tank ID", "number"],
    ],
    async (data) => {
      const result = await api(scoped("devices"), "POST", data);
      return `${tText("Device key (copy now)")}: ${result.key}`;
    },
  );
}
