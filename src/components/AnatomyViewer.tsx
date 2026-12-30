"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  formatSize,
  groupOf,
  inGames,
  inSentence,
  LAYER_GROUPS,
  nameOptions,
  openingGroups,
  resolveTap,
  shownIds,
  switchFor,
  tapFinds,
  unmirrorTap,
  type AnatomyRegion,
  type AnatomyStructure,
  type LayerGroup,
  type Tap,
} from "@/lib/anatomy";
import { loadRegion } from "@/lib/anatomyOffline";
import { describeBone } from "@/lib/boneDescriptions";
import { StructureCard, StructureList } from "./AnatomyParts";
import { Credit } from "./Credit";
import { Icon } from "./Icon";
import { SlideUp } from "./Motion";
import { createAnatomyScene, createRenderer, type AnatomyScene } from "@/lib/anatomyScene";

export interface AnatomyViewerProps {
  /** Already loaded, so the first frame has the final layout. */
  region: AnatomyRegion;
  credits: Record<string, string>;
  /** Which of the three to open in. */
  start?: AnatomyMode;
  onClose: () => void;
}

export type AnatomyMode = "explore" | "find" | "name";
type Status = "loading" | "ready" | "failed" | "no-webgl";

const MODES: { id: AnatomyMode; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "find", label: "Find it" },
  { id: "name", label: "Name it" },
];
const DOT: Record<LayerGroup, string> = {
  bones: "bg-[#e8dcc0]",
  ligaments: "bg-[#4fd1b5]",
  cartilage: "bg-[#c3dcea]",
  "nerves-vessels": "bg-[linear-gradient(90deg,#facc15_50%,#e5383b_50%)]",
};
const SECONDARY = "press min-h-12 rounded-full bg-raised px-5 font-medium active:bg-line";
const PRIMARY = "press min-h-12 rounded-full bg-primary px-4 font-semibold text-on-primary active:bg-primary-press";

/** A layer switch. The finger gets 44px; the pill itself is smaller. On is filled with a solid dot, off is bare with a ring. */
function LayerPill({ on, dot, label, onClick }: { on: boolean; dot: string; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="press flex min-h-11 items-center rounded-full">
      <span className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-sm ${on ? "bg-raised text-ink" : "text-muted"}`}>
        <span aria-hidden className={`h-2 w-2 rounded-full ${on ? dot : "ring-1 ring-muted"}`} />
        {label}
      </span>
    </button>
  );
}

interface Question {
  target: AnatomyStructure;
  options: AnatomyStructure[];
  /** Name it: option picked. Find it: the last wrong structure tapped. */
  picked: string | null;
  done: "right" | "shown" | null;
}

function question(region: AnatomyRegion, mode: "find" | "name", index: number): Question {
  const items = region.quiz.filter((q) => q.type === mode);
  const id = items[index % items.length].target;
  const target = region.structures.find((s) => s.id === id)!;
  return { target, options: mode === "name" ? nameOptions(region, id, Math.random) : [], picked: null, done: null };
}

/** Find it starts from the front, so finding the right side is part of the question, unless the part needs a close-up. */
function startView(region: AnatomyRegion, mode: "find" | "name", target: AnatomyStructure): string {
  return mode === "name" || region.views.find((v) => v.id === target.view)?.closeUp ? target.view : region.views[0].id;
}

/**
 * Full-screen 3D anatomy (specs/anatomy-3d.md section 4): Explore, Find it, Name it. Practice only:
 * nothing here is scored, saved or sent. Without WebGL it shows a still picture and the structure list.
 */
export function AnatomyViewer({ region: firstRegion, credits, start: startMode = "explore", onClose }: AnatomyViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AnatomyScene | null>(null);
  /** The region on screen. The body view opens others from here, one at a time. */
  const [regionId, setRegionId] = useState(firstRegion.region);
  const [region, setRegion] = useState<AnatomyRegion | null>(firstRegion);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<AnatomyMode>(startMode);
  const [layers, setLayers] = useState<ReadonlySet<LayerGroup>>(() => openingGroups(firstRegion));
  /** The region's layer files. Missing: not asked for yet. */
  const [files, setFiles] = useState<Partial<Record<LayerGroup, "loading" | "ready" | "failed">>>({});
  const [ghostOn, setGhostOn] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  /** Kept, because its answers are shuffled. */
  const [opener] = useState(() => (startMode === "explore" ? null : question(firstRegion, startMode, 0)));
  const [q, setQ] = useState<Question | null>(opener);

  useEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    // The page behind must not scroll under a finger that is turning the model.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  useEffect(() => {
    let live = true;
    let cleanup = () => {};
    const start = async () => {
      const r = await loadRegion(regionId);
      if (!live) return;
      setRegion(r);
      setLayers(openingGroups(r));
      setFiles({});
      let renderer;
      try {
        renderer = createRenderer();
      } catch {
        setMode("explore"); // the games need the model
        setQ(null);
        setStatus("no-webgl");
        return;
      }
      // Before the model, so nothing moves when it arrives. A region opened from the skeleton is there to be explored, and may have no games.
      const home = regionId === firstRegion.region;
      setMode(home ? startMode : "explore");
      setQ(home ? opener : null);
      setIndex(0);
      const box = boxRef.current!;
      const free = () => {
        renderer.dispose();
        renderer.forceContextLoss(); // phones allow few live contexts; do not wait for garbage collection
        renderer.domElement.remove();
      };
      cleanup = free;
      const res = await fetch(r.model.src);
      if (!res.ok) throw new Error(`model ${res.status}`);
      const scene = await createAnatomyScene(renderer, box, r, await res.arrayBuffer(), () => live && setStatus("failed"));
      cleanup = () => {
        sceneRef.current = null;
        scene.dispose();
        free();
      };
      if (!live) return cleanup();
      renderer.domElement.setAttribute("aria-hidden", "true"); // the list and view buttons are the accessible way in
      box.appendChild(renderer.domElement);
      sceneRef.current = scene;
      if (home && startMode !== "explore" && opener) scene.setView(startView(r, startMode, opener.target));
      setStatus("ready");
    };
    start().catch(() => {
      cleanup();
      cleanup = () => {};
      if (live) setStatus("failed");
    });
    return () => {
      live = false;
      cleanup();
    };
  }, [regionId, firstRegion, opener, attempt, startMode]);

  // Keep the picture in step with the state.
  // Joint cartilage is thin and lies between bones, so a selected one shows through them.
  const covered = mode === "explore" && region?.structures.find((s) => s.id === selected)?.layer === "joint-cartilage";
  const about = q ? describeBone(q.target.name) : undefined;
  const solo = covered || (mode === "name" && q !== null && !q.done && !about?.neighbors);
  const lit = mode === "explore" ? selected : mode === "name" ? (q?.target.id ?? null) : q?.done ? q.target.id : null;
  useEffect(() => {
    if (status !== "ready" || !region) return;
    sceneRef.current?.setShown(shownIds(region, layers, mode !== "explore", ghostOn));
    sceneRef.current?.highlight(lit, solo);
  }, [status, region, mode, layers, files, ghostOn, lit, solo]);

  const onTap = useCallback(
    (tap: Tap) => {
      if (!region) return;
      if (mode === "find") tap = unmirrorTap(region, tap);
      const hit = resolveTap(tap, (id) => region.structures.find((s) => s.id === id)!.layer);
      if (mode === "explore") {
        setSelected(hit);
      } else if (mode === "find" && q && !q.done) {
        if (tapFinds(q.target, tap)) setQ({ ...q, done: "right", picked: null });
        else setQ({ ...q, picked: hit });
      }
    },
    [region, mode, q],
  );
  useEffect(() => {
    if (status === "ready") sceneRef.current?.setOnTap(onTap);
  }, [status, onTap]);

  const nested = regionId !== firstRegion.region;
  const go = (id: string) => {
    setStatus("loading");
    setRegion(null); // the old title and list must not stand beside the new model
    setSelected(null);
    setRegionId(id);
    dialogRef.current?.scrollTo({ top: 0 });
  };
  const ghost = region?.structures.find((s) => s.ghost);
  const soon = region ? LAYER_GROUPS.filter((l) => switchFor(region, l.id) === "soon").map((l) => l.label.toLowerCase()) : [];

  const showGroup = (group: LayerGroup) => {
    setLayers((now) => new Set([...now, group]));
    void loadLayer(group);
  };
  const loadLayer = async (group: LayerGroup) => {
    const scene = sceneRef.current;
    const file = region?.layerFiles?.[group];
    if (!scene || !file || files[group] === "loading" || files[group] === "ready") return;
    setFiles((now) => ({ ...now, [group]: "loading" }));
    let ok = false;
    try {
      const res = await fetch(file.src);
      if (res.ok) {
        await scene.addLayer(await res.arrayBuffer());
        ok = true;
      }
    } catch {
      // offline: said below the switches
    }
    if (sceneRef.current !== scene) return; // another region is open by now
    setFiles((now) => ({ ...now, [group]: ok ? "ready" : "failed" }));
    if (!ok) setLayers((now) => new Set([...now].filter((g) => g !== group)));
  };

  const view = (id: string) => sceneRef.current?.setView(id);

  const ask = (m: "find" | "name", i: number) => {
    if (!region) return;
    const next = question(region, m, i);
    setIndex(i);
    setQ(next);
    view(startView(region, m, next.target));
    dialogRef.current?.scrollTo({ top: 0 });
  };
  const switchMode = (m: AnatomyMode) => {
    setMode(m);
    setSelected(null);
    if (m === "explore") setQ(null);
    else ask(m, 0);
  };
  const select = (s: AnatomyStructure) => {
    if (s.ghost) setGhostOn(true);
    if (!layers.has(groupOf(s.layer))) showGroup(groupOf(s.layer));
    setSelected(s.id);
    view(s.view);
    dialogRef.current?.scrollTo({ top: 0 });
  };

  const byId = (id: string | null) => region?.structures.find((s) => s.id === id) ?? null;
  const total = region ? region.quiz.filter((x) => x.type === mode).length : 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="anatomy-title"
      onCancel={(e) => {
        e.preventDefault(); // React owns open/closed
        if (nested) go(firstRegion.region);
        else onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-canvas text-ink backdrop:bg-canvas"
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[auto_auto_auto_1fr] pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <header className="flex items-center justify-between gap-3 px-5 pt-3 lg:col-start-2 lg:row-start-1">
          <h2 id="anatomy-title" className="text-xl font-semibold">
            {region?.title ?? "3D anatomy"}
          </h2>
          <div className="-mr-2 flex shrink-0 items-center">
            {nested && (
              <button type="button" onClick={() => go(firstRegion.region)} className="press min-h-11 rounded-full px-3 text-sm text-muted">
                Back to skeleton
              </button>
            )}
            <button type="button" aria-label="Close" onClick={onClose} className="press grid h-11 w-11 place-items-center rounded-full text-muted">
              <Icon name="x" />
            </button>
          </div>
        </header>

        {status !== "no-webgl" && region?.quiz.length !== 0 && (
          <div role="group" aria-label="Mode" className="mx-5 mt-3 grid grid-cols-3 rounded-full bg-surface p-1 lg:col-start-2 lg:row-start-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                disabled={status !== "ready"}
                onClick={() => switchMode(m.id)}
                className={`press min-h-11 rounded-full text-sm font-medium ${mode === m.id ? "bg-raised text-ink" : "text-muted"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {mode !== "explore" && q && (
          <div aria-live="polite" className="px-5 pt-4 lg:col-start-2 lg:row-start-3">
            <p className="text-lg font-medium leading-snug">
              <span className="mr-2 text-sm font-normal text-muted">
                {(index % total) + 1}/{total}{" "}
              </span>
              {mode === "find" ? `Tap ${inSentence(q.target.name)}` : "What is the blue structure?"}
            </p>
            {about && <p className="mt-1 leading-snug text-muted">{about.identify.text}</p>}
          </div>
        )}

        <div ref={boxRef} data-testid="anatomy-canvas" className={`anatomy-stage relative mt-2 min-h-64 w-full shrink-0 lg:sticky lg:top-0 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:mt-0 lg:h-[calc(100dvh-4rem)] ${mode === "explore" ? "max-lg:h-[50svh]" : mode === "find" ? "max-lg:h-[44svh]" : "max-lg:h-[38svh]"} ${status === "no-webgl" ? "hidden" : ""}`}>
          {region && status !== "failed" && (
            <div
              key={region.region}
              aria-hidden
              data-done={status === "ready" ? "" : undefined}
              className="anatomy-silhouette pointer-events-none absolute inset-0"
              style={{ "--still": `url(${region.fallbackImage.src})` } as CSSProperties}
            />
          )}
          <div aria-hidden className="anatomy-veil pointer-events-none absolute inset-0 z-10" />
          {status === "loading" && (
            <p role="status" className="absolute inset-x-0 bottom-3 z-20 text-center text-sm text-muted">
              Loading 3D model{region ? ` (${formatSize(region.model.bytes)})` : ""}…
            </p>
          )}
          {status === "failed" && (
            <div role="alert" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-ink">The model could not load. If you are offline, open it once with a connection to save it.</p>
              <button
                type="button"
                className={SECONDARY}
                onClick={() => {
                  setStatus("loading");
                  setAttempt(attempt + 1);
                }}
              >
                Try again
              </button>
            </div>
          )}
        </div>

        {status === "no-webgl" && region && (
          <figure className="px-5 pt-4 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:mx-auto lg:max-w-xl">
            <Image src={region.fallbackImage.src} alt={region.fallbackImage.alt} width={780} height={860} unoptimized className="w-full rounded-card" />
            <figcaption className="mt-2 text-sm text-muted">
              This browser cannot show 3D, so here is a still picture and the list.
            </figcaption>
          </figure>
        )}

        {status !== "no-webgl" && region && (
          <div role="group" aria-label="Turn the model" inert={status !== "ready"} className="flex inert:opacity-50 shrink-0 overflow-x-auto px-2 pt-1 lg:sticky lg:top-[calc(100dvh-4rem)] lg:z-20 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:h-12 lg:max-w-full lg:self-start lg:justify-self-center">
            {region.views.map((v) => (
              <button key={v.id} type="button" onClick={() => view(v.id)} className="press min-h-11 shrink-0 rounded-full px-3 text-sm text-muted first:ml-auto last:mr-auto active:text-ink">
                {v.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-4 px-5 pt-1 pb-6 lg:col-start-2 lg:row-start-4 lg:pt-4">
          {region && mode === "explore" && (
            <>
              {status !== "no-webgl" && (
                <div role="group" aria-label="Show or hide" inert={status !== "ready"} className="inert:opacity-50 -mx-1 flex flex-wrap justify-center gap-x-1">
                  {LAYER_GROUPS.filter((l) => switchFor(region, l.id) === "live").map((l) => {
                    const on = layers.has(l.id);
                    return (
                      <LayerPill
                        key={l.id}
                        on={on}
                        dot={DOT[l.id]}
                        label={l.label}
                        onClick={() => {
                          if (on) setLayers(new Set([...layers].filter((g) => g !== l.id)));
                          else showGroup(l.id);
                          const now = byId(selected);
                          if (on && now && groupOf(now.layer) === l.id) setSelected(null);
                        }}
                      />
                    );
                  })}
                  {ghost?.ghost && (
                    <LayerPill
                      on={ghostOn}
                      dot="bg-[#a9a3e0]"
                      label={ghost.ghost.toggle}
                      onClick={() => {
                        setGhostOn(!ghostOn);
                        if (ghostOn && selected === ghost.id) setSelected(null);
                      }}
                    />
                  )}
                </div>
              )}
              {LAYER_GROUPS.map(({ id, label }) => {
                const file = region.layerFiles?.[id];
                return (
                  file && (
                    <p key={id} role="status" className="text-center text-sm leading-snug text-muted empty:hidden">
                      {files[id] === "failed"
                        ? `${label} could not load. Check your connection, then tap ${label} again.`
                        : layers.has(id) && (files[id] === "loading" ? `Loading ${label.toLowerCase()} (${formatSize(file.bytes)})\u2026` : file.note)}
                    </p>
                  )
                );
              })}
              {ghost?.ghost && ghostOn && <p className="text-center text-sm leading-snug text-muted">{ghost.ghost.label}</p>}
              <div aria-live="polite">
                {byId(selected) ? (
                  <SlideUp key={selected}>
                    <StructureCard s={byId(selected)!} region={region} onOpen={go} />
                  </SlideUp>
                ) : (
                  <p className="text-center text-sm text-muted">
                    {status === "ready" || status === "loading" ? "Drag to turn, pinch to zoom, tap a structure to name it." : "Pick a structure below."}
                  </p>
                )}
              </div>
              <details open={status === "no-webgl"} className="group mt-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-ink [&::-webkit-details-marker]:hidden">
                  <span>
                    All structures <span className="text-sm text-muted">{region.structures.length}</span>
                  </span>
                  <Icon name="chevron-down" className="h-5 w-5 text-muted group-open:rotate-180" />
                </summary>
                <StructureList region={region} selected={selected} onSelect={select} />
              </details>
            </>
          )}

          {region && mode === "find" && q && (
            <div aria-live="polite" inert={status !== "ready"} className="flex flex-col gap-3 inert:opacity-50">
              {q.done ? (
                <>
                  <p className={`font-semibold ${q.done === "right" ? "text-correct" : "text-ink"}`}>
                    {q.done === "right" ? "Found it." : "Here it is, in blue."}
                  </p>
                  <SlideUp key={q.target.id}>
                    <StructureCard s={q.target} region={region} about={about} />
                  </SlideUp>
                </>
              ) : (
                // Room for two lines, so Show me stays put after a miss.
                <p className="min-h-12 text-ink">
                  {!q.picked
                    ? "Turn the model if you need another side. Pinch to zoom in."
                    : inGames(byId(q.picked)!)
                      ? `That is ${inSentence(byId(q.picked)!.name)}. Try again.`
                      : "That one is Explore only. Try another."}
                </p>
              )}
              {!q.done && (
                <button
                  type="button"
                  className={SECONDARY}
                  onClick={() => {
                    setQ({ ...q, done: "shown", picked: null });
                    view(q.target.view);
                  }}
                >
                  Show me
                </button>
              )}
            </div>
          )}

          {region && mode === "name" && q && (
            <div inert={status !== "ready"} className="flex flex-col gap-2 inert:opacity-50">
              {q.options.map((o) => {
                const right = q.done && o.id === q.target.id;
                const wrong = q.done && o.id === q.picked && !right;
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={q.done !== null}
                    onClick={() => setQ({ ...q, picked: o.id, done: o.id === q.target.id ? "right" : "shown" })}
                    className={`press min-h-12 rounded-card px-5 py-2 text-left font-medium ${
                      right
                        ? "bg-correct/15 text-correct"
                        : wrong
                          ? "bg-danger/15 text-danger"
                          : "bg-surface text-ink"
                    }`}
                  >
                    {o.name}
                    {right && " (correct)"}
                    {wrong && " (your answer)"}
                  </button>
                );
              })}
              <div aria-live="polite">
                {q.done && (
                  <SlideUp key={q.target.id}>
                    <StructureCard s={q.target} region={region} about={about} />
                  </SlideUp>
                )}
              </div>
            </div>
          )}

          {mode !== "explore" && q?.done && (
            <button type="button" className={PRIMARY} onClick={() => ask(mode, (index + 1) % total)}>
              Next
            </button>
          )}

          {region && (
            <footer className="mt-auto flex flex-col gap-2 pt-8 text-xs leading-relaxed text-muted">
              <p>Educational tool built by a medical student. Not for clinical use. Cases from public sources, cited.</p>
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm [&::-webkit-details-marker]:hidden">
                  About this model
                  <Icon name="chevron-down" className="h-4 w-4 group-open:rotate-180" />
                </summary>
                <div className="flex flex-col gap-2 pb-2">
              {soon.length > 0 && <p>Coming soon for this region: {soon.join(" and ")}.</p>}
              <p>{region.note}</p>
              {ghost?.ghost && <p>{ghost.ghost.off}</p>}
              <p className="[overflow-wrap:anywhere]"><Credit text={credits[region.model.attributionId]} /></p>
              {LAYER_GROUPS.map(({ id }) => {
                const file = region.layerFiles?.[id];
                return (
                  file &&
                  layers.has(id) && (
                    <p key={id} className="[overflow-wrap:anywhere]">
                      <Credit text={credits[file.attributionId]} />
                    </p>
                  )
                );
              })}
              <p>
                <a href="/attribution#models" target="_blank" className="inline-block py-1 text-sky underline">
                  How the 3D models were made, and their limits
                </a>
              </p>
                </div>
              </details>
            </footer>
          )}
        </div>
      </div>
    </dialog>
  );
}
