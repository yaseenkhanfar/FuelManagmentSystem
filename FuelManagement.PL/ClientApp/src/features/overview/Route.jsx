import { useEffect, useState } from "react";
import { useAuth } from "../../auth.jsx";
import { scoped } from "../../api.js";
import { usePreferences } from "../../preferences.jsx";
import { Page } from "../../ui.jsx";
import View from "./View.jsx";
export default function OverviewRoute() {
  const { user, request } = useAuth();
  const { t } = usePreferences();
  const [data, setData] = useState(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!user.companyId) return;
    const controller = new AbortController();
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const result = await request(
          scoped("dashboard", user.companyId),
          "GET",
          undefined,
          { signal: controller.signal },
        );
        setData(result);
        setNotice("");
      } catch (e) {
        if (e.name !== "AbortError") setNotice(e.message);
      } finally {
        pending = false;
      }
    }
    load();
    const timer = setInterval(load, 10000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [request, user.companyId]);
  return (
    <Page
      section="Overview"
      description="Your fuel operation at a glance."
      notice={notice}
    >
      {!user.companyId ? (
        <div className="empty">
          {t("No company is assigned to this account.")}
        </div>
      ) : (
        data && <View data={data} />
      )}
    </Page>
  );
}
