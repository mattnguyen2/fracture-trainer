import { loadCases } from "@/lib/content";
import { RoundsSession } from "./RoundsSession";

export const metadata = { title: "Rounds · Fracture Classification Trainer" };

export default function RoundsPage() {
  return <RoundsSession cases={loadCases()} />;
}
