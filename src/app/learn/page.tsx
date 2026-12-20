import { loadCases, loadCredits } from "@/lib/content";
import { LearnSession } from "./LearnSession";

export const metadata = { title: "Learn" };

export default function LearnPage() {
  return <LearnSession cases={loadCases()} credits={loadCredits()} />;
}
