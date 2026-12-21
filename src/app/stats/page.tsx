import type { Metadata } from "next";
import { StatsPanel } from "./StatsPanel";

export const metadata: Metadata = { title: "Stats", robots: { index: false, follow: false } };

/** Private, linked from nowhere. This shell holds no numbers; /api/stats checks the password. */
export default function StatsPage() {
  return <StatsPanel />;
}
