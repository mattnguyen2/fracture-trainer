"use client";

import Image from "next/image";
import { useEffect, useState, type ComponentType } from "react";
import { Icon } from "@/components/Icon";
import { regionForPack } from "@/lib/anatomy";
import { loadViewer } from "@/lib/anatomyOffline";
import type { AnatomyMode, AnatomyViewerProps } from "./AnatomyViewer";

/**
 * Opens the 3D viewer over the page, because Learn keeps its session in memory. The viewer, three.js and the
 * model load when `open` is called, never before.
 */
function useViewer(region: string, credits: Record<string, string>) {
  const [Viewer, setViewer] = useState<ComponentType<AnatomyViewerProps> | null>(null);
  const [start, setStart] = useState<AnatomyMode>("explore");
  const [state, setState] = useState<"closed" | "loading" | "open" | "failed">("closed");
  // Left screens stay mounted but hidden (cacheComponents): coming back must not reopen the viewer.
  useEffect(() => () => setState("closed"), []);

  const open = async (mode: AnatomyMode = "explore") => {
    setStart(mode);
    setState("loading");
    try {
      const m = await loadViewer();
      setViewer(() => m.AnatomyViewer);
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
      {state === "open" && Viewer && <Viewer region={region} credits={credits} start={start} onClose={() => setState("closed")} />}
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
        className="press flex min-h-14 w-full items-center justify-center rounded-2xl border border-gold/60 bg-gold/10 px-4 text-lg font-medium text-gold active:bg-gold/20"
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
      <div className="grid grid-cols-2 gap-2">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => open(g.id)}
            disabled={loading !== null}
            className="press min-h-14 rounded-xl border border-line bg-raised px-3 py-2 text-left active:bg-line"
          >
            <span className="block font-medium text-gold">{loading === g.id ? "Opening\u2026" : g.label}</span>
            <span className="block text-sm leading-snug text-muted">{g.blurb}</span>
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

/** One region on the 3D Identifier page: the whole row opens it. */
export function RegionCard({ region, credits, title, blurb, size, image }: RegionCardProps) {
  const { open, loading, viewer } = useViewer(region, credits);
  return (
    <>
      <button
        type="button"
        onClick={() => open()}
        disabled={loading !== null}
        className={`press flex w-full items-center gap-3 rounded-2xl border bg-surface px-4 text-left active:bg-raised ${image ? "min-h-40 border-gold/60 py-3" : "min-h-14 border-line py-2"}`}
      >
        {image && <Image src={image} alt="" width={780} height={860} unoptimized priority className="h-36 w-auto shrink-0 rounded-xl" />}
        <span className="flex-1">
          <span className={`block text-ink ${image ? "text-xl font-semibold" : "font-medium"}`}>{loading ? "Opening\u2026" : title}</span>
          <span className="block text-sm leading-snug text-muted">
            {blurb} ({size})
          </span>
        </span>
        <Icon name="chevron-right" className="h-5 w-5 text-gold" />
      </button>
      {viewer}
    </>
  );
}
