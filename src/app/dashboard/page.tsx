import { loadCaseSummaries, loadPacks } from "@/lib/content";
import { Dashboard } from "./Dashboard";

export const metadata = { title: "Progress" };

export default function DashboardPage() {
  return <Dashboard cases={loadCaseSummaries()} packs={loadPacks()} />;
}
