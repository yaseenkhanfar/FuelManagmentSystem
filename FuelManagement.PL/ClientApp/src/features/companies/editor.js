import { scoped as scope } from "../../api.js";
export function editorFor(r, request, companyId, tText) {
  const api = request,
    scoped = (path) => scope(path, companyId);
  const edit = (title, fields, save) => ({ title, fields, save });
  return edit(
    r ? "Edit company" : "Create company",
    r
      ? [
          ["companyName", "Company name", "text", r.companyName],
          ["isActive", "Active", "checkbox", r.isActive],
        ]
      : [
          ["companyName", "Company name"],
          ["email", "Administrator email", "email"],
          ["password", "Initial password", "password"],
        ],
    async (data) => {
      await api(
        "/api/companies" + (r ? "/" + r.companyId : ""),
        r ? "PUT" : "POST",
        data,
      );
    },
  );
}
