import { loadCaseSummaries, loadPacks } from "@/lib/content";
import { Dashboard } from "./Dashboard";

export const metadata = { title: "Progress · Fracture Classification Trainer" };

export default function DashboardPage() {
  return <Dashboard cases={loadCaseSummaries()} packs={loadPacks()} />;
}
