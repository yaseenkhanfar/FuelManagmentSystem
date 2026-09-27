import { memo, useMemo } from "react";
import { Table, Badge } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function DevicesView({ records, onEdit }) {
  const { t, date } = usePreferences();
  const rows = useMemo(
    () =>
      records.map((x) => ({
        id: x.deviceId,
        cells: [
          x.deviceId,
          x.tankId,
          t(x.state),
          date(x.lastSeenAt),
          <Badge active={x.isActive} />,
          x.isActive ? (
            <button className="secondary" onClick={() => onEdit(x)}>
              {t("Disable")}
            </button>
          ) : (
            "—"
          ),
        ],
      })),
    [records, onEdit, t, date],
  );
  return (
    <Table
      headers={["Device", "Tank ID", "State", "Last seen", "Status", ""]}
      rows={rows}
    />
  );
});
