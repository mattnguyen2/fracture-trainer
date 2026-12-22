"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { Film } from "@/lib/films";
import type { Annotation, NoFilm } from "@/lib/types";

interface Props {
  /** Films in switcher order (from filmsFor). One film = no switcher. */
  films: Film[];
  /** Film shown first (the primary film, image.src). */
  initialIndex?: number;
  /** attributionId -> credit line. */
  credits: Record<string, string>;
  /** Shrink to the top part of the screen (questions) instead of filling width. */
  compact?: boolean;
  /** Show annotation pins (reveal only). */
  withPins?: boolean;
  /**
   * Show the credit line under the film (reveal only). Source titles often name the
   * diagnosis, so credits stay hidden before the answers; /attribution lists every film.
   */
  withCredits?: boolean;
}

interface FilmProps {
  src: string;
  alt: string;
  compact: boolean;
  annotations?: Annotation[];
  credit?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * X-ray viewer: pinch zoom + pan (pointer events), +/- buttons as a fallback,
 * brightness/contrast via CSS filters, optional toggleable annotation pins.
 * Pins are positioned in % of the image box, so normalized 0-1 coordinates survive resizing and zoom.
 */
export function FilmViewer({ films, initialIndex = 0, credits, compact = false, withPins = false, withCredits = false }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const film = films[Math.min(index, films.length - 1)];
  return (
    // The question-screen film never moves between steps (src/lib/motion.ts).
    <div className="flex flex-col gap-2" data-steady={compact || undefined}>
      {films.length > 1 && (
        <div role="tablist" aria-label="Views" className="flex gap-2 overflow-x-auto">
          {films.map((f, i) => (
            <button
              key={f.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`min-h-11 shrink-0 rounded-lg border px-4 text-sm ${
                i === index ? "border-amber-500 bg-amber-500 font-semibold text-zinc-950" : "border-zinc-700 bg-zinc-900 text-zinc-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      {film.noFilm ? (
        <NoFilmPanel noFilm={film.noFilm} compact={compact} />
      ) : film.pending ? (
        <PendingImage alt={film.alt} compact={compact} />
      ) : (
        <ZoomableFilm
          key={film.src}
          src={film.src}
          alt={film.alt}
          compact={compact}
          annotations={withPins ? film.annotations : undefined}
          credit={withCredits ? credits[film.attributionId] : undefined}
        />
      )}
    </div>
  );
}

/** Deliberate no-film case: the text stands in for the film (content from the case JSON). */
function NoFilmPanel({ noFilm, compact }: { noFilm: NoFilm; compact: boolean }) {
  return (
    <div
      role="img"
      aria-label={`${noFilm.label}. ${noFilm.detail}`}
      className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-6 text-center ${
        compact ? "min-h-32 py-4" : "aspect-[4/3] max-h-[58dvh]"
      }`}
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-zinc-200">{noFilm.label}</p>
      <p className="text-sm text-zinc-400">{noFilm.detail}</p>
    </div>
  );
}

function PendingImage({ alt, compact }: { alt: string; compact: boolean }) {
  return (
    <div
      role="img"
      aria-label={`Image pending license check. Intended image: ${alt}`}
      className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-900 px-6 text-center ${
        compact ? "min-h-32 py-4" : "aspect-[4/3] max-h-[58dvh]"
      }`}
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-amber-500">Image pending license check</p>
      {!compact && <p className="text-sm text-zinc-400">Intended film: {alt}</p>}
    </div>
  );
}

function ZoomableFilm({ src, alt, compact, annotations, credit }: FilmProps) {
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [showAdjust, setShowAdjust] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [activePin, setActivePin] = useState<number | null>(null);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);

  const reset = () => {
    setScale(1);
    setTx(0);
    setTy(0);
  };

  const zoomTo = (s: number) => {
    const next = clamp(s, MIN_SCALE, MAX_SCALE);
    setScale(next);
    if (next === 1) {
      setTx(0);
      setTy(0);
    }
  };

  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinchStart.current = { dist: distance(), scale };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      zoomTo((pinchStart.current.scale * distance()) / pinchStart.current.dist);
    } else if (pointers.current.size === 1 && scale > 1) {
      setTx((v) => v + (e.clientX - prev.x) / scale);
      setTy((v) => v + (e.clientY - prev.y) / scale);
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
  };

  const btn =
    "min-h-11 min-w-11 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-200 active:bg-zinc-800";

  return (
    <figure className="flex flex-col gap-2">
      <div
        className="relative flex touch-none select-none justify-center overflow-hidden rounded-xl bg-black"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={reset}
      >
        <div
          className="relative inline-block origin-center transition-transform duration-75"
          style={{ transform: `scale(${scale}) translate(${tx}px, ${ty}px)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local licensed files; next/image adds nothing for SVG placeholders and complicates the zoom box */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className={`block h-auto w-auto max-w-full ${compact ? "max-h-[36dvh]" : "max-h-[58dvh]"}`}
            style={{ filter: `brightness(${brightness}%) contrast(${contrast}%)` }}
          />
          {showPins &&
            annotations?.map((a, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Annotation ${i + 1}: ${a.label}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setActivePin(activePin === i ? null : i)}
                className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-zinc-950 bg-amber-500 text-xs font-bold text-zinc-950 shadow"
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, scale: `${1 / scale}` }}
              >
                {i + 1}
              </button>
            ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => zoomTo(scale * 1.5)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={btn} onClick={() => zoomTo(scale / 1.5)} aria-label="Zoom out">
          −
        </button>
        {scale > 1 && (
          <button type="button" className={btn} onClick={reset}>
            Reset
          </button>
        )}
        <button
          type="button"
          className={btn}
          aria-expanded={showAdjust}
          onClick={() => setShowAdjust((v) => !v)}
        >
          Adjust
        </button>
        {annotations && annotations.length > 0 && (
          <button type="button" className={btn} aria-pressed={showPins} onClick={() => setShowPins((v) => !v)}>
            {showPins ? "Hide pins" : "Show pins"}
          </button>
        )}
      </div>

      {showAdjust && (
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-xl border border-zinc-800 p-3 text-sm">
          <label htmlFor="brightness">Brightness</label>
          <input
            id="brightness"
            type="range"
            min={50}
            max={200}
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="h-8"
          />
          <label htmlFor="contrast">Contrast</label>
          <input
            id="contrast"
            type="range"
            min={50}
            max={250}
            value={contrast}
            onChange={(e) => setContrast(Number(e.target.value))}
            className="h-8"
          />
        </div>
      )}

      {showPins && annotations && annotations.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {annotations.map((a, i) => (
            <li key={i} className={`flex gap-2 ${activePin === null || activePin === i ? "" : "opacity-50"}`}>
              <span className="font-bold text-amber-500">{i + 1}</span>
              <span>{a.label}</span>
            </li>
          ))}
        </ol>
      )}

      {credit && <figcaption className="text-[11px] leading-snug text-zinc-500 [overflow-wrap:anywhere]">{credit}</figcaption>}
    </figure>
  );
}
