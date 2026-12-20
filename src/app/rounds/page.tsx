import { loadCases } from "@/lib/content";
import { RoundsSession } from "./RoundsSession";

export const metadata = { title: "Rounds" };

export default function RoundsPage() {
  return <RoundsSession cases={loadCases()} />;
}
