import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../auth.jsx";
import { scoped } from "../../api.js";
import { usePreferences } from "../../preferences.jsx";
import { Page } from "../../ui.jsx";
import View from "./View.jsx";
export default function TransactionsRoute() {
  const { user, request } = useAuth();
  const { t } = usePreferences();
  const savedFilters = useOutletContext();
  const [filters, setFilters] = useState(() => savedFilters.current),
    [page, setPage] = useState(1),
    [result, setResult] = useState(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!user.companyId) return;
    const controller = new AbortController();
    request(
      scoped(
        "transactions?" + new URLSearchParams({ ...filters, page }),
        user.companyId,
      ),
      "GET",
      undefined,
      { signal: controller.signal },
    )
      .then((data) => {
        setResult(data);
        setNotice("");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setNotice(e.message);
      });
    return () => controller.abort();
  }, [request, user.companyId, filters, page]);
  const filter = useCallback(
    (e) => {
      e.preventDefault();
      const next = Object.fromEntries(
        [...new FormData(e.currentTarget)].filter(([, v]) => v),
      );
      if (next.to) next.to += "T23:59:59.999Z";
      savedFilters.current = next;
      setFilters(next);
      setPage(1);
    },
    [savedFilters],
  );
  const previous = useCallback(() => setPage((n) => n - 1), []),
    next = useCallback(() => setPage((n) => n + 1), []);
  return (
    <Page
      section="Transactions"
      description="A traceable record of every dispensing session."
      notice={notice}
    >
      {!user.companyId ? (
        <div className="empty">
          {t("No company is assigned to this account.")}
        </div>
      ) : (
        result && (
          <View
            result={result}
            filters={filters}
            page={page}
            onFilter={filter}
            onPrevious={previous}
            onNext={next}
          />
        )
      )}
    </Page>
  );
}
