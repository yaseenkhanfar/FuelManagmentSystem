import { scoped as scope } from "../../api.js";
export function editorFor(r, request, companyId, tText) {
  const api = request,
    scoped = (path) => scope(path, companyId);
  const edit = (title, fields, save) => ({ title, fields, save });
  return edit(
    r ? "Edit user" : "Add user",
    [
      ["name", "Full name", "text", r?.name || ""],
      ["rfid", "RFID (bit count:hex payload)", "text", r?.rfid || ""],
      ["isAdmin", "Company administrator", "checkbox", r?.isAdmin || false],
      ["isActive", "Active", "checkbox", r?.isActive ?? true],
      ["email", "Admin email (new admins only)", "email", "", false],
      ["password", "Initial admin password", "password", "", false],
    ],
    (data) =>
      api(scoped("users" + (r ? "/" + r.userId : "")), r ? "PUT" : "POST", {
        ...data,
        email: data.email || null,
        password: data.password || null,
      }),
  );
}
