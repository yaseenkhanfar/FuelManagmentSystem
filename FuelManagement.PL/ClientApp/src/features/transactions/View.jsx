import { memo, useMemo } from "react";
import { Table } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function TransactionsView({
  result,
  filters,
  page,
  onFilter,
  onPrevious,
  onNext,
}) {
  const { t, number, date } = usePreferences();
  const rows = useMemo(
    () =>
      result.items.map((x) => ({
        id: x.transactionId,
        cells: [
          x.transactionId,
          <>
            {x.user}
            <br />
            <small>{x.rfid}</small>
          </>,
          x.tank,
          x.companyId,
          number(x.quantity) + " " + t("L"),
          number(x.pulseCount),
          date(x.startTime),
          date(x.endTime),
          t(x.status),
        ],
      })),
    [result.items, t, number, date],
  );
  return (
    <>
      <form id="filters" className="toolbar" onSubmit={onFilter}>
        <input
          name="search"
          placeholder={t("Search user or RFID")}
          aria-label={t("Search")}
          defaultValue={filters.search || ""}
        />
        <input
          name="from"
          type="date"
          aria-label={t("From date")}
          defaultValue={filters.from || ""}
        />
        <input
          name="to"
          type="date"
          aria-label={t("To date")}
          defaultValue={filters.to?.slice(0, 10) || ""}
        />
        <select
          name="sort"
          aria-label={t("Sort")}
          defaultValue={filters.sort || "date"}
        >
          <option value="date">{t("Newest first")}</option>
          <option value="quantity">{t("Highest quantity")}</option>
        </select>
        <button className="secondary">{t("Apply filters")}</button>
      </form>
      <Table
        headers={[
          "Transaction",
          "User / RFID",
          "Tank",
          "Company",
          "Quantity",
          "Pulses",
          "Start",
          "End",
          "Status",
        ]}
        rows={rows}
      />
      <div className="pagination">
        <button
          id="previous"
          className="secondary"
          disabled={page <= 1}
          onClick={onPrevious}
        >
          {t("Previous")}
        </button>
        <span>
          {t("Page")} {number(page)} · {number(result.total)} {t("records")}
        </span>
        <button
          id="next"
          className="secondary"
          disabled={page * 20 >= result.total}
          onClick={onNext}
        >
          {t("Next")}
        </button>
      </div>
    </>
  );
});
