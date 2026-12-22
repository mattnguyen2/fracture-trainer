"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatSize,
  LAYERS,
  nameOptions,
  resolveTap,
  tapFinds,
  type AnatomyLayer,
  type AnatomyRegion,
  type AnatomyStructure,
  type Tap,
} from "@/lib/anatomy";
import { loadRegion } from "@/lib/anatomyOffline";
import { createAnatomyScene, createRenderer, type AnatomyScene } from "@/lib/anatomyScene";

export interface AnatomyViewerProps {
  region: string;
  credits: Record<string, string>;
  onClose: () => void;
}

type Mode = "explore" | "find" | "name";
type Status = "loading" | "ready" | "failed" | "no-webgl";

const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "find", label: "Find it" },
  { id: "name", label: "Name it" },
];
const ALL_LAYERS: ReadonlySet<AnatomyLayer> = new Set(LAYERS.map((l) => l.id));
const DOT: Record<AnatomyLayer, string> = {
  bone: "bg-[#e8dcc0]",
  landmark: "bg-amber-500",
  ligament: "bg-[#4fd1b5]",
  nerve: "bg-yellow-400",
  artery: "bg-[#e5383b]",
};
const CHIP = "press flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm";
const SECONDARY = "press min-h-12 rounded-xl border border-zinc-700 px-4 font-medium active:bg-zinc-900";
const PRIMARY = "press min-h-12 rounded-xl bg-amber-500 px-4 font-semibold text-zinc-950 active:bg-amber-400";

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

/**
 * Full-screen 3D anatomy (specs/anatomy-3d.md section 4): Explore, Find it, Name it. Practice only:
 * nothing here is scored, saved or sent. Without WebGL it shows a still picture and the structure list.
 */
export function AnatomyViewer({ region: regionId, credits, onClose }: AnatomyViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<AnatomyScene | null>(null);
  const [region, setRegion] = useState<AnatomyRegion | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<Mode>("explore");
  const [layers, setLayers] = useState(ALL_LAYERS);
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
  }, [regionId, attempt]);

  // Keep the picture in step with the state.
  const solo = mode === "name" && q !== null && !q.done;
  const lit = mode === "explore" ? selected : mode === "name" ? (q?.target.id ?? null) : q?.done ? q.target.id : null;
  useEffect(() => {
    if (status !== "ready") return;
    sceneRef.current?.setLayers(mode === "explore" ? layers : ALL_LAYERS);
    sceneRef.current?.highlight(lit, solo);
  }, [status, mode, layers, lit, solo]);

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

  const view = (id: string) => sceneRef.current?.setView(id);

  const ask = (m: "find" | "name", i: number) => {
    if (!region) return;
    const next = question(region, m, i);
    setIndex(i);
    setQ(next);
    // Find it starts from the front, so finding the right side is part of the question.
    view(m === "name" ? next.target.view : region.views[0].id);
  };
  const switchMode = (m: Mode) => {
    setMode(m);
    setSelected(null);
    if (m === "explore") setQ(null);
    else ask(m, 0);
  };
  const select = (s: AnatomyStructure) => {
    if (!layers.has(s.layer)) setLayers(new Set([...layers, s.layer]));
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
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-zinc-950 text-zinc-100 backdrop:bg-zinc-950"
    >
      <div className="mx-auto flex min-h-full max-w-xl flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <header className="flex items-center justify-between gap-3 px-4 pt-2">
          <h2 id="anatomy-title" className="text-lg font-semibold">
            {region?.title ?? "3D anatomy"}
          </h2>
          <button type="button" onClick={onClose} className="press min-h-11 px-2 text-zinc-300 underline underline-offset-2">
            Close
          </button>
        </header>

        {status !== "no-webgl" && (
          <div role="group" aria-label="Mode" className="mx-4 mt-2 grid grid-cols-3 gap-1 rounded-xl bg-zinc-900 p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                disabled={status !== "ready"}
                onClick={() => switchMode(m.id)}
                className={`min-h-11 rounded-lg text-sm font-medium ${mode === m.id ? "bg-zinc-700 text-white" : "text-zinc-400"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {mode !== "explore" && q && (
          <p aria-live="polite" className="px-4 pt-3 text-lg font-medium leading-snug">
            <span className="mr-2 text-sm font-normal text-zinc-500">
              {(index % total) + 1}/{total}{" "}
            </span>
            {mode === "find" ? `Tap the ${lowerFirst(q.target.name)}` : "What is the blue structure?"}
          </p>
        )}

        <div ref={boxRef} data-testid="anatomy-canvas" className={`relative mt-2 h-[46svh] min-h-64 w-full ${status === "no-webgl" ? "hidden" : ""}`}>
          {status === "loading" && (
            <p role="status" className="absolute inset-0 grid place-items-center text-zinc-400">
              Loading 3D model{region ? ` (${formatSize(region.model.bytes)})` : ""}…
            </p>
          )}
          {status === "failed" && (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-zinc-300">The model could not load. If you are offline, open it once with a connection to save it.</p>
              <button
                type="button"
                className={SECONDARY}
                onClick={() => {
                  setStatus("loading");
                  switchMode("explore");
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
            <figcaption className="mt-2 text-sm text-zinc-400">This browser cannot show 3D, so here is a still picture and the list.</figcaption>
          </figure>
        )}

        {status === "ready" && region && (
          <div role="group" aria-label="Turn the model" className="flex shrink-0 gap-2 overflow-x-auto px-4 py-2">
            {region.views.map((v) => (
              <button key={v.id} type="button" onClick={() => view(v.id)} className={`${CHIP} border-zinc-700 bg-zinc-900 text-zinc-200`}>
                {v.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-4">
          {region && mode === "explore" && (
            <>
              {status === "ready" && (
                <div role="group" aria-label="Show or hide" className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4">
                  {LAYERS.filter((l) => region.structures.some((s) => s.layer === l.id)).map((l) => {
                    const on = layers.has(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          const next = new Set(layers);
                          if (!next.delete(l.id)) next.add(l.id);
                          setLayers(next);
                          if (on && byId(selected)?.layer === l.id) setSelected(null);
                        }}
                        className={`${CHIP} ${on ? "border-zinc-500 text-zinc-100" : "border-zinc-800 text-zinc-500 line-through"}`}
                      >
                        <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${DOT[l.id]} ${on ? "" : "opacity-30"}`} />
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <div aria-live="polite">
                {byId(selected) ? (
                  <StructureCard s={byId(selected)!} region={region} />
                ) : (
                  <p className="text-zinc-400">
                    {status === "ready" ? "Drag to turn, pinch to zoom, tap a structure to name it." : "Pick a structure below."}
                  </p>
                )}
              </div>
              <details open={status === "no-webgl"} className="rounded-2xl border border-zinc-800 px-4">
                <summary className="min-h-11 cursor-pointer py-3 text-sm text-zinc-400">All structures ({region.structures.length})</summary>
                {LAYERS.map((l) => {
                  const items = region.structures.filter((s) => s.layer === l.id);
                  return items.length ? (
                    <div key={l.id} className="mt-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{l.label}</h3>
                      <ul>
                        {items.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              aria-pressed={selected === s.id}
                              onClick={() => select(s)}
                              className={`min-h-11 w-full text-left ${selected === s.id ? "font-semibold text-sky-300" : "text-zinc-200"}`}
                            >
                              {s.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null;
                })}
              </details>
            </>
          )}

          {region && mode === "find" && q && (
            <div aria-live="polite" className="flex flex-col gap-3">
              {q.done ? (
                <>
                  <p className={`font-semibold ${q.done === "right" ? "text-emerald-300" : "text-zinc-300"}`}>
                    {q.done === "right" ? "Found it." : "Here it is, in blue."}
                  </p>
                  <StructureCard s={q.target} region={region} />
                </>
              ) : (
                <p className="min-h-6 text-zinc-300">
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
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                        : wrong
                          ? "border-rose-500 bg-rose-500/15 text-rose-200"
                          : "border-zinc-700 text-zinc-100"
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
            <footer className="mt-auto flex flex-col gap-2 border-t border-zinc-800 pt-3 text-xs leading-relaxed text-zinc-400">
              <p>
                {region.note}
                {region.reviewStatus === "pending" && " Not yet checked by an anatomy reviewer."}
              </p>
              <p>Educational tool built by a medical student. Not for clinical use. Cases from public sources, cited.</p>
              <p className="[overflow-wrap:anywhere]">{credits[region.model.attributionId]}</p>
            </footer>
          )}
        </div>
      </div>
    </dialog>
  );
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function StructureCard({ s, region }: { s: AnatomyStructure; region: AnatomyRegion }) {
  return (
    <section className="rounded-2xl border border-sky-500/50 bg-sky-500/10 p-4">
      <h3 className="text-lg font-semibold text-sky-200">{s.name}</h3>
      <p className="mt-1 leading-snug text-zinc-200">{s.whyItMatters}</p>
      <p className="mt-2 text-xs text-zinc-400">
        {s.sources.map((label, i) => (
          <span key={label}>
            {i > 0 && " · "}
            <a
              href={region.sources.find((x) => x.label === label)?.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 underline"
            >
              {label}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
