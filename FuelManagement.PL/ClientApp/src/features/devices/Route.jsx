import { useManagement } from "../../useManagement.js";
import { Page, Editor } from "../../ui.jsx";
import { usePreferences } from "../../preferences.jsx";
import { editorFor } from "./editor.js";
import View from "./View.jsx";
export default function DevicesRoute() {
  const state = useManagement("Devices", editorFor);
  const { t } = usePreferences();
  return (
    <>
      <Page
        section="Devices"
        description="Secure connections to your dispensing hardware."
        onAdd={state.hasCompany ? state.add : undefined}
        notice={state.notice}
      >
        {state.hasCompany ? (
          <View records={state.records} onEdit={state.open} />
        ) : (
          <div className="empty">
            {t("No company is assigned to this account.")}
          </div>
        )}
      </Page>
      {state.editor && (
        <Editor
          config={state.editor}
          onClose={state.close}
          onSave={state.save}
        />
      )}
    </>
  );
}
