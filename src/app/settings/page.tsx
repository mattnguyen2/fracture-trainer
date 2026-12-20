import { loadCases } from "@/lib/content";
import { SettingsPanel } from "./SettingsPanel";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsPanel caseIds={loadCases().map((c) => c.id)} />;
}
