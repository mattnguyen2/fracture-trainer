"use client";

import Image from "next/image";
import { useEffect, useState, type ComponentType } from "react";
import { Icon } from "@/components/Icon";
import { regionForPack, type AnatomyRegion } from "@/lib/anatomy";
import { loadRegion, loadViewer } from "@/lib/anatomyOffline";
import type { AnatomyMode, AnatomyViewerProps } from "./AnatomyViewer";

/**
 * Opens the 3D viewer over the page, because Learn keeps its session in memory. The viewer, three.js and the
 * model load when `open` is called, never before.
 */
function useViewer(region: string, credits: Record<string, string>) {
  const [ready, setReady] = useState<{ Viewer: ComponentType<AnatomyViewerProps>; region: AnatomyRegion } | null>(null);
  const [start, setStart] = useState<AnatomyMode>("explore");
  const [state, setState] = useState<"closed" | "loading" | "open" | "failed">("closed");
  // Left screens stay mounted but hidden (cacheComponents): coming back must not reopen the viewer.
  useEffect(() => () => setState("closed"), []);

  const open = async (mode: AnatomyMode = "explore") => {
    setStart(mode);
    setState("loading");
    try {
      // The region too: the viewer then opens with its layout already final.
      const [m, r] = await Promise.all([loadViewer(), loadRegion(region)]);
      setReady({ Viewer: m.AnatomyViewer, region: r });
      setState((s) => (s === "loading" ? "open" : s)); // the learner may have left while it loaded
    } catch {
      setState((s) => (s === "loading" ? "failed" : s));
    }
  };

  const viewer = (
    <>
      {state === "failed" && (
        <p role="alert" className="mt-2 text-sm text-danger">
          The 3D viewer could not load. It needs a connection the first time. Check yours and try again.
        </p>
      )}
      {state === "open" && ready && <ready.Viewer region={ready.region} credits={credits} start={start} onClose={() => setState("closed")} />}
    </>
  );
  return { open, loading: state === "loading" ? start : null, viewer };
}

interface Props {
  credits: Record<string, string>;
}

/** "See it in 3D" (specs/anatomy-3d.md) on reveals and reference pages. Renders nothing for packs without a model. */
export function AnatomyButton({ pack, credits }: Props & { pack: string }) {
  const region = regionForPack(pack);
  return region ? <OpenButton region={region} credits={credits} /> : null;
}

function OpenButton({ region, credits }: Props & { region: string }) {
  const { open, loading, viewer } = useViewer(region, credits);
  return (
    <div>
      <button
        type="button"
        onClick={() => open()}
        disabled={loading !== null}
        className="press flex min-h-14 w-full items-center justify-center rounded-card border border-line bg-surface px-4 text-lg font-medium text-ink active:bg-raised"
      >
        {loading ? "Opening\u2026" : "See it in 3D"}
      </button>
      {viewer}
    </div>
  );
}

const GAMES: { id: AnatomyMode; label: string; blurb: string }[] = [
  { id: "name", label: "Name it", blurb: "A part lights up, you name it" },
  { id: "find", label: "Find it", blurb: "You get a name, you tap the part" },
];

/** The two games, at the top of the 3D Identifier page. */
export function GameButtons({ region, credits }: Props & { region: string }) {
  const { open, loading, viewer } = useViewer(region, credits);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => open(g.id)}
            disabled={loading !== null}
            className="press min-h-14 rounded-card bg-surface px-4 py-3 text-left active:bg-raised"
          >
            <span className="block font-medium text-ink">{loading === g.id ? "Opening\u2026" : g.label}</span>
            <span className="block mt-0.5 text-sm leading-snug text-muted">{g.blurb}</span>
          </button>
        ))}
      </div>
      {viewer}
    </div>
  );
}

interface RegionCardProps extends Props {
  region: string;
  title: string;
  blurb: string;
  size: string;
  /** The skeleton's still picture. */
  image?: string;
}

/** One region on the 3D Identifier page: the whole row opens it. With a picture it is the skeleton's large card. */
export function RegionCard({ region, credits, title, blurb, size, image }: RegionCardProps) {
  const { open, loading, viewer } = useViewer(region, credits);
  return (
    <>
      <button
        type="button"
        onClick={() => open()}
        disabled={loading !== null}
        className={`press flex w-full items-center text-left active:bg-raised ${image ? "gap-5 rounded-sheet bg-surface p-5" : "min-h-16 gap-4 rounded-card px-5 py-3"}`}
      >
        {/* Lighten drops the picture's dark background, so the bones stand on the card itself. */}
        {image && <Image src={image} alt="" width={780} height={860} unoptimized priority className="-my-1 h-52 w-28 shrink-0 object-cover mix-blend-lighten" />}
        <span className="flex-1">
          <span className={`block text-ink ${image ? "text-2xl font-semibold" : "font-medium"}`}>{loading ? "Opening\u2026" : title}</span>
          <span className={`block text-sm leading-snug text-muted ${image ? "mt-2" : "mt-0.5"}`}>
            {blurb} <span className="whitespace-nowrap">{size}</span>
          </span>
        </span>
        <Icon name="chevron-right" className="h-5 w-5 text-muted" />
      </button>
      {viewer}
    </>
  );
}
