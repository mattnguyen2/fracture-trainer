"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatSize,
  groupOf,
  LAYER_GROUPS,
  nameOptions,
  openingGroups,
  resolveTap,
  shownIds,
  switchFor,
  tapFinds,
  type AnatomyRegion,
  type AnatomyStructure,
  type LayerGroup,
  type Tap,
} from "@/lib/anatomy";
import { loadRegion } from "@/lib/anatomyOffline";
import { StructureCard, StructureList } from "./AnatomyParts";
import { createAnatomyScene, createRenderer, type AnatomyScene } from "@/lib/anatomyScene";

export interface AnatomyViewerProps {
  region: string;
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
const CHIP = "press flex min-h-11 shrink-0 items-center gap-2 rounded-full border text-sm";
const SECONDARY = "press min-h-12 rounded-xl border border-line px-4 font-medium active:bg-raised";
const PRIMARY = "press min-h-12 rounded-xl bg-primary px-4 font-semibold text-on-primary active:bg-primary-press";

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
  const [regionId, setRegionId] = useState(firstRegion);
  const [region, setRegion] = useState<AnatomyRegion | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<AnatomyMode>("explore");
  const [layers, setLayers] = useState<ReadonlySet<LayerGroup>>(new Set());
  /** The region's layer files. Missing: not asked for yet. */
  const [files, setFiles] = useState<Partial<Record<LayerGroup, "loading" | "ready" | "failed">>>({});
  const [ghostOn, setGhostOn] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [q, setQ] = useState<Question | null>(null);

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
        setStatus("no-webgl");
        return;
      }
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
      setMode(startMode);
      if (startMode !== "explore") {
        const first = question(r, startMode, 0);
        setQ(first);
        scene.setView(startView(r, startMode, first.target));
      }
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
  }, [regionId, attempt, startMode]);

  // Keep the picture in step with the state.
  // Joint cartilage is thin and lies between bones, so a selected one shows through them.
  const covered = mode === "explore" && region?.structures.find((s) => s.id === selected)?.layer === "joint-cartilage";
  const solo = covered || (mode === "name" && q !== null && !q.done);
  const lit = mode === "explore" ? selected : mode === "name" ? (q?.target.id ?? null) : q?.done ? q.target.id : null;
  useEffect(() => {
    if (status !== "ready" || !region) return;
    sceneRef.current?.setShown(shownIds(region, layers, mode !== "explore", ghostOn));
    sceneRef.current?.highlight(lit, solo);
  }, [status, region, mode, layers, files, ghostOn, lit, solo]);

  const onTap = useCallback(
    (tap: Tap) => {
      if (!region) return;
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

  const nested = regionId !== firstRegion;
  const go = (id: string) => {
    setStatus("loading");
    setRegion(null); // the old title and list must not stand beside the new model
    setSelected(null);
    setRegionId(id);
    dialogRef.current?.scrollTo({ top: 0 });
  };
  const ghost = region?.structures.find((s) => s.ghost);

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
        if (nested) go(firstRegion);
        else onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-canvas text-ink backdrop:bg-canvas"
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <header className="flex items-center justify-between gap-3 px-4 pt-2">
          <h2 id="anatomy-title" className="text-lg font-semibold">
            {region?.title ?? "3D anatomy"}
          </h2>
          <div className="flex shrink-0">
            {nested && (
              <button type="button" onClick={() => go(firstRegion)} className="press min-h-11 px-2 text-ink underline underline-offset-2">
                Back to skeleton
              </button>
            )}
            <button type="button" onClick={onClose} className="press min-h-11 px-2 text-ink underline underline-offset-2">
              Close
            </button>
          </div>
        </header>

        {status !== "no-webgl" && region?.quiz.length !== 0 && (
          <div role="group" aria-label="Mode" className="mx-4 mt-2 grid grid-cols-3 gap-1 rounded-xl bg-surface p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                disabled={status !== "ready"}
                onClick={() => switchMode(m.id)}
                className={`press min-h-11 rounded-lg text-sm font-medium ${mode === m.id ? "bg-raised text-ink" : "text-muted"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {mode !== "explore" && q && (
          <p aria-live="polite" className="px-4 pt-3 text-lg font-medium leading-snug">
            <span className="mr-2 text-sm font-normal text-muted">
              {(index % total) + 1}/{total}{" "}
            </span>
            {mode === "find" ? `Tap the ${lowerFirst(q.target.name)}` : "What is the blue structure?"}
          </p>
        )}

        <div ref={boxRef} data-testid="anatomy-canvas" className={`relative mt-2 h-[46svh] min-h-64 w-full ${status === "no-webgl" ? "hidden" : ""}`}>
          {status === "loading" && (
            <p role="status" className="absolute inset-0 grid place-items-center text-muted">
              Loading 3D model{region ? ` (${formatSize(region.model.bytes)})` : ""}…
            </p>
          )}
          {status === "failed" && (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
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
          <figure className="px-4 pt-3">
            <Image src={region.fallbackImage.src} alt={region.fallbackImage.alt} width={780} height={860} unoptimized className="w-full rounded-2xl" />
            <figcaption className="mt-2 text-sm text-muted">
              This browser cannot show 3D, so here is a still picture and the list.
            </figcaption>
          </figure>
        )}

        {status === "ready" && region && (
          <div role="group" aria-label="Turn the model" className="flex shrink-0 gap-2 overflow-x-auto px-4 py-2">
            {region.views.map((v) => (
              <button key={v.id} type="button" onClick={() => view(v.id)} className={`${CHIP} px-4 border-line bg-surface text-ink`}>
                {v.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-4">
          {region && mode === "explore" && (
            <>
              {status === "ready" && (
                <div role="group" aria-label="Show or hide" className={region.donor ? "grid grid-cols-3 gap-1" : "flex flex-wrap gap-1"}>
                  {LAYER_GROUPS.filter((l) => switchFor(region, l.id)).map((l) => {
                    const on = layers.has(l.id);
                    if (switchFor(region, l.id) === "soon")
                      return (
                        <button key={l.id} type="button" disabled className={`${CHIP} justify-center border-dashed border-line px-2 text-muted`}>
                          <span className="leading-tight">
                            {l.label}
                            <span className="block text-xs">coming soon</span>
                          </span>
                        </button>
                      );
                    return (
                      <button
                        key={l.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          if (on) setLayers(new Set([...layers].filter((g) => g !== l.id)));
                          else showGroup(l.id);
                          const now = byId(selected);
                          if (on && now && groupOf(now.layer) === l.id) setSelected(null);
                        }}
                        className={`${CHIP} px-3 ${on ? "border-muted text-ink" : "border-line text-muted line-through"}`}
                      >
                        <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${DOT[l.id]} ${on ? "" : "opacity-30"}`} />
                        {l.label}
                      </button>
                    );
                  })}
                  {ghost?.ghost && (
                    <button
                      type="button"
                      aria-pressed={ghostOn}
                      onClick={() => {
                        setGhostOn(!ghostOn);
                        if (ghostOn && selected === ghost.id) setSelected(null);
                      }}
                      className={`${CHIP} col-span-3 justify-self-start px-3 ${ghostOn ? "border-muted text-ink" : "border-line text-muted line-through"}`}
                    >
                      <span aria-hidden className={`h-2.5 w-2.5 rounded-full bg-[#a9a3e0] ${ghostOn ? "" : "opacity-30"}`} />
                      {ghost.ghost.toggle}
                    </button>
                  )}
                </div>
              )}
              {LAYER_GROUPS.map(({ id, label }) => {
                const file = region.layerFiles?.[id];
                return (
                  file && (
                    <p key={id} role="status" className="text-sm leading-snug text-muted empty:hidden">
                      {files[id] === "failed"
                        ? `${label} could not load. Check your connection, then tap ${label} again.`
                        : layers.has(id) && (files[id] === "loading" ? `Loading ${label.toLowerCase()} (${formatSize(file.bytes)})\u2026` : file.note)}
                    </p>
                  )
                );
              })}
              {ghost?.ghost && <p className="text-sm leading-snug text-muted">{ghostOn ? ghost.ghost.label : ghost.ghost.off}</p>}
              <div aria-live="polite">
                {byId(selected) ? (
                  <StructureCard s={byId(selected)!} region={region} onOpen={go} />
                ) : (
                  <p className="text-muted">
                    {status === "ready" ? "Drag to turn, pinch to zoom, tap a structure to name it." : "Pick a structure below."}
                  </p>
                )}
              </div>
              <details open={status === "no-webgl"} className="rounded-2xl border border-line px-4">
                <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted">All structures ({region.structures.length})</summary>
                <StructureList region={region} selected={selected} onSelect={select} />
              </details>
            </>
          )}

          {region && mode === "find" && q && (
            <div aria-live="polite" className="flex flex-col gap-3">
              {q.done ? (
                <>
                  <p className={`font-semibold ${q.done === "right" ? "text-primary" : "text-ink"}`}>
                    {q.done === "right" ? "Found it." : "Here it is, in blue."}
                  </p>
                  <StructureCard s={q.target} region={region} />
                </>
              ) : (
                <p className="min-h-6 text-ink">
                  {q.picked ? `That is the ${lowerFirst(byId(q.picked)!.name)}. Try again.` : "Turn the model if you need another side."}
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
            <div className="flex flex-col gap-2">
              {q.options.map((o) => {
                const right = q.done && o.id === q.target.id;
                const wrong = q.done && o.id === q.picked && !right;
                return (
                  <button
                    key={o.id}
                    type="button"
                    disabled={q.done !== null}
                    onClick={() => setQ({ ...q, picked: o.id, done: o.id === q.target.id ? "right" : "shown" })}
                    className={`press min-h-12 rounded-xl border px-4 text-left font-medium ${
                      right
                        ? "border-primary bg-primary/15 text-primary"
                        : wrong
                          ? "border-danger bg-danger/15 text-danger"
                          : "border-line text-ink"
                    }`}
                  >
                    {o.name}
                    {right && " (correct)"}
                    {wrong && " (your answer)"}
                  </button>
                );
              })}
              <div aria-live="polite">{q.done && <StructureCard s={q.target} region={region} />}</div>
            </div>
          )}

          {mode !== "explore" && q?.done && (
            <button type="button" className={PRIMARY} onClick={() => ask(mode, (index + 1) % total)}>
              Next
            </button>
          )}

          {region && (
            <footer className="mt-auto flex flex-col gap-2 border-t border-line pt-3 text-xs leading-relaxed text-muted">
              <p>{region.note}</p>
              <p>Educational tool built by a medical student. Not for clinical use. Cases from public sources, cited.</p>
              <p className="[overflow-wrap:anywhere]">{credits[region.model.attributionId]}</p>
              {LAYER_GROUPS.map(({ id }) => {
                const file = region.layerFiles?.[id];
                return (
                  file &&
                  layers.has(id) && (
                    <p key={id} className="[overflow-wrap:anywhere]">
                      {credits[file.attributionId]}
                    </p>
                  )
                );
              })}
              <p>
                <a href="/attribution#models" target="_blank" className="inline-block py-1 text-sky underline">
                  How the 3D models were made, and their limits
                </a>
              </p>
            </footer>
          )}
        </div>
      </div>
    </dialog>
  );
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
