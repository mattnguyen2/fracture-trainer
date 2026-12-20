import { loadCases, loadPacks } from "@/lib/content";
import { BrowseLibrary } from "./BrowseLibrary";

export const metadata = {
  title: "Browse cases · Fracture Classification Trainer",
  description: "Every fracture case by pack. Study any case with its annotated film, science card and pearl.",
};

export default function BrowsePage() {
  return <BrowseLibrary cases={loadCases()} packs={loadPacks()} />;
}
