import { loadWalkthroughs } from "@/lib/content";
import { tracksOf, TIER_LABEL, walkthroughHref } from "@/lib/walkthrough";
import { WalkthroughList, type WalkthroughCard } from "./WalkthroughList";

export const metadata = { title: "Walkthrough" };

export default function WalkthroughIndex() {
  const cards: WalkthroughCard[] = loadWalkthroughs().map((w) => {
    const p = w.steps[0];
    return {
      id: w.id,
      href: walkthroughHref(w.id),
      title: w.title,
      tier: p.type === "presentation" ? TIER_LABEL[p.tier] : "",
      density: w.density,
      tracks: tracksOf(w),
    };
  });
  return <WalkthroughList cards={cards} />;
}
