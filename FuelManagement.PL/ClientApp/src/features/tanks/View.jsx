import { memo, useMemo } from "react";
import { Table, Badge, TankCard } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function TanksView({ records, onEdit }) {
  const { t, number } = usePreferences();
  const rows = useMemo(
    () =>
      records.map((x) => ({
        id: x.tankId,
        cells: [
          x.name,
          number(x.capacity) + " " + t("L"),
          number(x.quantity) + " " + t("L"),
          number(x.pulsesPerLiter),
          <Badge active={x.isEnabled} />,
          <button className="secondary" onClick={() => onEdit(x)}>
            {t("Edit")}
          </button>,
        ],
      })),
    [records, onEdit, t, number],
  );
  return (
    <>
      <div className="tank-grid">
        {records.map((tank) => (
          <TankCard key={tank.tankId} tank={tank} />
        ))}
      </div>
      <div className="section-heading">
        <h2>{t("Tank configuration")}</h2>
      </div>
      <Table
        headers={[
          "Tank",
          "Capacity",
          "Estimated quantity",
          "Pulses/L",
          "Status",
          "",
        ]}
        rows={rows}
      />
    </>
  );
});
