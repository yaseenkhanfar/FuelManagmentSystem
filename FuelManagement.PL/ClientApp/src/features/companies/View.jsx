import { memo, useMemo } from "react";
import { Table, Badge } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
export default memo(function CompaniesView({ records, onEdit }) {
  const { t, date } = usePreferences();
  const rows = useMemo(
    () =>
      records.map((x) => ({
        id: x.companyId,
        cells: [
          x.companyName,
          x.email,
          <Badge active={x.isActive} />,
          date(x.createdAt),
          <button className="secondary" onClick={() => onEdit(x)}>
            {t("Edit")}
          </button>,
        ],
      })),
    [records, onEdit, t, date],
  );
  return (
    <Table
      headers={["Company", "Email", "Status", "Created", ""]}
      rows={rows}
    />
  );
});
