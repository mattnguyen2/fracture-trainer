import { loadWalkthroughs } from "@/lib/content";
import { stepsFor, TIER_LABEL, walkthroughHref } from "@/lib/walkthrough";
import { WalkthroughHub, type WalkthroughCard } from "./WalkthroughHub";

export const metadata = { title: "Walkthrough" };

export default function WalkthroughIndex() {
  const cards: WalkthroughCard[] = loadWalkthroughs().map((w) => {
    const p = w.steps[0];
    return {
      id: w.id,
      href: walkthroughHref(w.id),
      title: w.title,
      tier: p.type === "presentation" ? TIER_LABEL[p.tier] : "",
      steps: { standard: stepsFor(w, "standard").length, field: stepsFor(w, "field").length, paired: stepsFor(w, "paired").length },
    };
  });
  return <WalkthroughHub cards={cards} />;
}
