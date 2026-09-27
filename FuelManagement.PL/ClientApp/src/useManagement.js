import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth.jsx";
import { scoped } from "./api.js";
import { usePreferences } from "./preferences.jsx";
export function useManagement(section, editorFor) {
  const { user, request } = useAuth();
  const { t } = usePreferences();
  const [records, setRecords] = useState([]),
    [notice, setNotice] = useState(""),
    [editor, setEditor] = useState(null),
    [revision, setRevision] = useState(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const hasCompany = section === "Companies" || Boolean(user.companyId);
  useEffect(() => {
    if (!hasCompany) return;
    const controller = new AbortController();
    request(
      section === "Companies"
        ? "/api/companies"
        : scoped(section.toLowerCase(), user.companyId),
      "GET",
      undefined,
      { signal: controller.signal },
    )
      .then(setRecords)
      .catch((e) => {
        if (e.name !== "AbortError") setNotice(e.message);
      });
    return () => controller.abort();
  }, [request, section, user.companyId, revision, hasCompany]);
  const open = useCallback(
    (r) => {
      setNotice("");
      if (section === "Devices" && r) {
        request(
          scoped("devices/" + encodeURIComponent(r.deviceId), user.companyId),
          "DELETE",
        )
          .then(() => {
            if (alive.current) setRevision((n) => n + 1);
          })
          .catch((e) => {
            if (alive.current && e.name !== "AbortError") setNotice(e.message);
          });
        return;
      }
      setEditor(editorFor(r, request, user.companyId, t));
    },
    [editorFor, request, section, user.companyId, t],
  );
  const add = useCallback(() => open(), [open]);
  const close = useCallback(() => setEditor(null), []);
  const save = useCallback(
    async (data) => {
      const message = await editor.save(data);
      if (!alive.current) return;
      setEditor(null);
      setRevision((n) => n + 1);
      setNotice(typeof message === "string" ? message : "");
    },
    [editor],
  );
  return { records, notice, editor, open, add, close, save, hasCompany };
}
