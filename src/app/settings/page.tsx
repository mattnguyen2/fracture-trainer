import { modelFiles } from "@/lib/anatomy";
import { loadAnatomy, loadCases } from "@/lib/content";
import { SettingsPanel } from "./SettingsPanel";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <SettingsPanel
      caseIds={loadCases().map((c) => c.id)}
      models={modelFiles(loadAnatomy()).map(({ src, bytes }) => ({ src, bytes }))}
    />
  );
}
