import { memo, useMemo } from "react";
import { Table, TankCard } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function OverviewView({ data }) {
  const { t, number, date } = usePreferences();
  const rows = useMemo(
    () =>
      data.recentTransactions.map((x) => ({
        id: x.transactionId,
        cells: [
          x.user,
          x.tank,
          number(x.quantity) + " " + t("L"),
          t(x.status),
          date(x.createdAt),
        ],
      })),
    [data.recentTransactions, t, number, date],
  );
  const total = useMemo(
    () => data.tanks.reduce((a, tank) => a + tank.quantity, 0),
    [data.tanks],
  );
  return (
    <>
      <div className="stats">
        <div className="card">
          <div className="stat-label">{t("TOTAL FUEL ESTIMATE")}</div>
          <div className="stat-value">
            {number(total)} <small>{t("L")}</small>
          </div>
        </div>
        <div className="card">
          <div className="stat-label">{t("CONNECTED TANKS")}</div>
          <div className="stat-value">{number(data.tanks.length)}</div>
        </div>
        <div className="card">
          <div className="stat-label">{t("ACTIVE USERS")}</div>
          <div className="stat-value">{number(data.users)}</div>
        </div>
      </div>
      <div className="section-heading">
        <h2>{t("Tank levels")}</h2>
        <small>{t("Sensor estimates · refreshed every 10s")}</small>
      </div>
      <div className="tank-grid">
        {data.tanks.length ? (
          data.tanks.map((tank) => <TankCard key={tank.tankId} tank={tank} />)
        ) : (
          <div className="empty">
            {t("Add your first tank to begin monitoring.")}
          </div>
        )}
      </div>
      <div className="section-heading">
        <h2>{t("Recent transactions")}</h2>
      </div>
      <Table
        headers={["User", "Tank", "Quantity", "Status", "Date"]}
        rows={rows}
      />
    </>
  );
});
