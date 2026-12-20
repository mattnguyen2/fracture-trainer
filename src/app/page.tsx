import { loadCaseSummaries, loadPacks } from "@/lib/content";
import { HomeScreen } from "./HomeScreen";

export default function Home() {
  return <HomeScreen cases={loadCaseSummaries()} packs={loadPacks()} />;
}
