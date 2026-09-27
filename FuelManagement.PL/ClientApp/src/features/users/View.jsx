import { memo, useMemo } from "react";
import { Table, Badge } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function UsersView({ records, onEdit }) {
  const { t } = usePreferences();
  const rows = useMemo(
    () =>
      records.map((x) => ({
        id: x.userId,
        cells: [
          x.name,
          x.userId,
          x.rfid,
          t(x.isAdmin ? "Yes" : "No"),
          <Badge active={x.isActive} />,
          <button className="secondary" onClick={() => onEdit(x)}>
            {t("Edit")}
          </button>,
        ],
      })),
    [records, onEdit, t],
  );
  return (
    <Table
      headers={["Name", "User ID", "RFID", "Administrator", "Status", ""]}
      rows={rows}
    />
  );
});
