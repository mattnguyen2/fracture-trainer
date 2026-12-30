"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { Credit } from "@/components/Credit";
import { Icon } from "@/components/Icon";
import { isDoubleTap, throwSpeed, type Tap } from "@/lib/filmZoom";
import type { Film } from "@/lib/films";
import { isDecoded, markDecoded } from "@/lib/filmPreload";
import { useFilmZoom } from "@/lib/motion";
import { stepMarker, type FilmTap, type TapGrade } from "@/lib/tapGrade";
import type { Annotation, ImageSize, NoFilm } from "@/lib/types";

interface Props {
  /** Films in switcher order (from filmsFor). One film = no switcher. */
  films: Film[];
  /** Film shown first (the primary film, image.src). */
  initialIndex?: number;
  /** attributionId -> credit line. */
  credits: Record<string, string>;
  /** Phone: shrink to the top part of the screen (questions) instead of filling width. Desktop: one size everywhere. */
  compact?: boolean;
  /** Show annotation pins (reveal only). */
  withPins?: boolean;
  /**
   * Show the credit line under the film (reveal only). Source titles often name the
   * diagnosis, so credits stay hidden before the answers; /attribution lists every film.
   */
  withCredits?: boolean;
  /** The learner's tap, marked on the film it landed on. */
  tap?: FilmTap | null;
  /** Taps on the film, or arrows and Enter, move the mark (before the questions only). */
  onTap?: (tap: FilmTap | null) => void;
  /** Draws the graded pin's tolerance circle and a line to the tap (reveal only). */
  grade?: TapGrade | null;
}

interface FilmProps {
  src: string;
  alt: string;
  size?: ImageSize;
  annotations?: Annotation[];
  credit?: string;
  tap?: FilmTap | null;
  onTap?: (tap: FilmTap | null) => void;
  grade?: TapGrade | null;
}

/**
 * X-ray viewer: pinch zoom (around the fingers) + pan, +/- buttons that ease to the next step,
 * brightness/contrast via CSS filters, optional toggleable annotation pins.
 * Pins are positioned in % of the image box, so normalized 0-1 coordinates survive resizing and zoom.
 */
export function FilmViewer({ films, initialIndex = 0, credits, compact = false, withPins = false, withCredits = false, tap, onTap, grade }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const film = films[Math.min(index, films.length - 1)];
  return (
    // The question-screen film never moves between steps (src/lib/motion.ts).
    <div className={`flex flex-col gap-2 lg:[--film-h:62svh] ${compact ? "[--film-h:36svh]" : "[--film-h:58svh]"}`} data-steady={compact || undefined}>
      {films.length > 1 && (
        <div role="tablist" aria-label="Views" className="flex gap-2 overflow-x-auto overscroll-x-contain">
          {films.map((f, i) => (
            <button
              key={f.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`press min-h-11 shrink-0 rounded-control border px-4 text-sm ${
                i === index ? "border-ink bg-raised font-semibold text-ink" : "border-line bg-surface text-ink"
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
          size={film.size}
          annotations={withPins ? film.annotations : undefined}
          credit={withCredits ? credits[film.attributionId] : undefined}
          tap={tap}
          onTap={onTap}
          grade={grade?.filmIndex === index ? grade : null}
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
      className={`flex flex-col items-center justify-center gap-2 rounded-control border border-line bg-surface px-6 text-center ${
        compact ? "min-h-32 py-4" : "aspect-[4/3] max-h-(--film-h)"
      }`}
    >
      <p className="text-sm font-semibold text-ink">{noFilm.label}</p>
      <p className="text-sm text-muted">{noFilm.detail}</p>
    </div>
  );
}

function PendingImage({ alt, compact }: { alt: string; compact: boolean }) {
  return (
    <div
      role="img"
      aria-label={`Image pending license check. Intended image: ${alt}`}
      className={`flex flex-col items-center justify-center gap-2 rounded-control border border-dashed border-line bg-surface px-6 text-center ${
        compact ? "min-h-32 py-4" : "aspect-[4/3] max-h-(--film-h)"
      }`}
    >
      <p className="text-sm font-semibold text-accent">Image pending license check</p>
      {!compact && <p className="text-sm text-muted">Intended film: {alt}</p>}
    </div>
  );
}

function ZoomableFilm({ src, alt, size, annotations, credit, tap, onTap, grade }: FilmProps) {
  const [zoomed, setZoomed] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [showAdjust, setShowAdjust] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [activePin, setActivePin] = useState<number | null>(null);

  const box = useRef<HTMLDivElement>(null);
  const zoom = useFilmZoom(box, setZoomed);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  /** Center of the fingers on the film, and the distance between them (0 for one finger). */
  const grip = () => {
    const [a, b = a] = [...pointers.current.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  /** The current one-finger drag: recent moves, and whether it went far enough not to be a tap. */
  const drag = useRef<{ trail: Tap[]; moved: boolean }>({ trail: [], moved: false });
  const lastTap = useRef<Tap | null>(null);
  /** The mark before the last tap: a double tap zooms, so it puts the mark back. */
  const markBefore = useRef<FilmTap | null>(null);
  const frame = useRef<HTMLDivElement>(null);

  // Two fingers always belong to the film, never to a page scroll. React's touch handlers are passive, so listen directly.
  useEffect(() => {
    const el = frame.current!;
    const hold = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchstart", hold, { passive: false });
    el.addEventListener("touchmove", hold, { passive: false });
    return () => {
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchmove", hold);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setMarker(null);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current =
      pointers.current.size === 1
        ? { trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], moved: false }
        : { trail: [], moved: true };
    zoom.grab();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const before = grip();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = grip();
    const d = drag.current;
    if (pointers.current.size === 1 && d.trail.length > 0) {
      const start = d.trail[0];
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) d.moved = true;
      d.trail = [...d.trail.filter((p) => e.timeStamp - p.t < 100), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
    }
    const spread = before.dist > 0 && now.dist > 0 ? now.dist / before.dist : 1;
    zoom.move(now.x - before.x, now.y - before.y, spread, before);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size > 0) {
      // Down to one finger after a pinch: it drags from here, and can throw.
      drag.current = { trail: [{ ...grip(), t: e.timeStamp }], moved: true };
      return;
    }
    const { trail, moved } = drag.current;
    // Cancelled means the browser took the finger to scroll the page: neither a tap nor a throw.
    const tap = !moved && e.type === "pointerup" ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
    if (tap && isDoubleTap(lastTap.current, tap)) {
      lastTap.current = null;
      onTap?.(markBefore.current);
      zoom.toggle(tap);
      return;
    }
    lastTap.current = tap;
    if (tap && onTap) {
      // The zoomed box, so the spot is right at any zoom. Outside it is the black surround, not the film.
      const r = box.current!.getBoundingClientRect();
      const x = (tap.x - r.left) / r.width;
      const y = (tap.y - r.top) / r.height;
      markBefore.current = mark;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) onTap({ src, x, y, ratio: r.height / r.width });
    }
    zoom.release(moved && e.type === "pointerup" ? throwSpeed(trail, e.timeStamp) : { x: 0, y: 0 });
  };

  /** Keyboard marker, shown only while the keyboard is in use on the film. */
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);
  const start = () => (tap?.src === src ? { x: tap.x, y: tap.y } : { x: 0.5, y: 0.5 });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onTap || e.altKey || e.ctrlKey || e.metaKey) return;
    const r = box.current!.getBoundingClientRect();
    const ratio = r.height / r.width;
    const from = marker ?? start();
    if (e.key === "Enter") {
      e.preventDefault();
      setMarker(from);
      onTap({ src, ...from, ratio });
      return;
    }
    const to = stepMarker(from, e.key, ratio);
    if (!to) return;
    e.preventDefault();
    setMarker(to);
    // Zoomed in, the film follows the marker so it never leaves the frame.
    const f = frame.current!.getBoundingClientRect();
    const inside = (at: number, lo: number, hi: number) => Math.min(hi - 24, Math.max(lo + 24, at)) - at;
    const dx = inside(r.left + to.x * r.width, f.left, f.right);
    const dy = inside(r.top + to.y * r.height, f.top, f.bottom);
    if (zoomed && (dx || dy)) {
      zoom.grab();
      zoom.move(dx, dy, 1, { x: 0, y: 0 });
      zoom.release({ x: 0, y: 0 });
    }
  };

  const mark = tap ?? null;
  const here = showPins && mark?.src === src ? mark : null;
  const gradedPin = showPins && grade ? annotations?.[grade.pinIndex] : undefined;

  // No filter at the defaults: it would cost the GPU a pass on every frame of a zoom.
  const adjusted = brightness !== 100 || contrast !== 100;

  const btn =
    "press min-h-11 min-w-11 rounded-control border border-line bg-surface px-3 text-sm text-ink active:bg-raised";

  return (
    <figure className="flex flex-col gap-2">
      <div
        ref={frame}
        data-zoomed={zoomed || undefined}
        className="film-frame relative flex select-none justify-center overflow-hidden rounded-control bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        {...(onTap && {
          tabIndex: 0,
          // Without it a screen reader keeps the arrow keys for itself.
          role: "application",
          "aria-label": "Film. Arrow keys move the marker, Enter places it.",
          onKeyDown,
          onFocus: (e: FocusEvent<HTMLDivElement>) => e.currentTarget.matches(":focus-visible") && setMarker(start()),
          onBlur: () => setMarker(null),
        })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          ref={box}
          className="relative inline-block origin-center"
          // The film's final size before it has loaded, so nothing below it jumps.
          style={size && { width: `min(100%, ${size.w}px, calc(var(--film-h) * ${size.w / size.h}))` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local licensed files; next/image adds nothing for SVG placeholders and complicates the zoom box */}
          <img
            src={src}
            alt={alt}
            width={size?.w}
            height={size?.h}
            // Off the main thread the first time; at once when it is already decoded, so a film seen before never blinks.
            decoding={isDecoded(src) ? "sync" : "async"}
            onLoad={() => markDecoded(src)}
            draggable={false}
            className={size ? "block h-auto w-full" : "block h-auto w-auto max-w-full max-h-(--film-h)"}
            style={adjusted ? { filter: `brightness(${brightness}%) contrast(${contrast}%)` } : undefined}
          />
          {gradedPin && grade && (
            <span
              aria-hidden
              data-tolerance
              className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-accent"
              style={{ left: `${gradedPin.x * 100}%`, top: `${gradedPin.y * 100}%`, width: `${grade.tolerance * 2}%` }}
            />
          )}
          {gradedPin && here && (
            <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full text-ink">
              <line x1={here.x} y1={here.y} x2={gradedPin.x} y2={gradedPin.y} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {here && (
            <span
              role="img"
              aria-label="Your tap"
              data-tap
              className="pointer-events-none absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink ring-2 ring-canvas"
              style={{ left: `${here.x * 100}%`, top: `${here.y * 100}%`, scale: "calc(1 / var(--film-scale, 1))" }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-ink ring-1 ring-canvas" />
            </span>
          )}
          {marker && (
            <span
              aria-hidden
              data-marker
              className="pointer-events-none absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-ink"
              style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%`, scale: "calc(1 / var(--film-scale, 1))" }}
            >
              <span className="absolute h-full w-0.5 bg-current ring-1 ring-canvas" />
              <span className="absolute h-0.5 w-full bg-current ring-1 ring-canvas" />
            </span>
          )}
          {showPins &&
            annotations?.map((a, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Annotation ${i + 1}: ${a.label}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setActivePin(activePin === i ? null : i)}
                className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, scale: "calc(1 / var(--film-scale, 1))" }}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas bg-accent text-xs font-bold text-canvas shadow">
                  {i + 1}
                </span>
              </button>
            ))}
        </div>
      </div>

      {onTap && (
        <p role="status" className="sr-only">
          {here && `Mark placed, ${Math.round(here.x * 100)}% across and ${Math.round(here.y * 100)}% down. Choose how sure you are.`}
        </p>
      )}
      {marker && <p aria-hidden className="text-sm text-muted">Arrow keys move the marker. Enter places it.</p>}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => zoom.zoomBy(1.5)} aria-label="Zoom in">
          <Icon name="plus" className="mx-auto h-4 w-4" />
        </button>
        <button type="button" className={btn} onClick={() => zoom.zoomBy(1 / 1.5)} aria-label="Zoom out">
          <Icon name="minus" className="mx-auto h-4 w-4" />
        </button>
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
        {/* Last, so the others do not move when it comes and goes. */}
        {zoomed && (
          <button type="button" className={btn} onClick={zoom.reset}>
            Reset
          </button>
        )}
      </div>

      {showAdjust && (
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-control border border-line p-3 text-sm">
          <label htmlFor="brightness">Brightness</label>
          <input
            id="brightness"
            type="range"
            min={50}
            max={200}
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="h-11"
          />
          <label htmlFor="contrast">Contrast</label>
          <input
            id="contrast"
            type="range"
            min={50}
            max={250}
            value={contrast}
            onChange={(e) => setContrast(Number(e.target.value))}
            className="h-11"
          />
        </div>
      )}

      {showPins && annotations && annotations.length > 0 && (
        <ol className="flex flex-col gap-1 text-sm">
          {annotations.map((a, i) => (
            <li key={i} className={`flex gap-2 ${activePin === null || activePin === i ? "" : "opacity-50"}`}>
              <span className="font-bold text-accent">{i + 1}</span>
              <span>{a.label}</span>
            </li>
          ))}
        </ol>
      )}

      {credit && <figcaption className="text-xs leading-snug text-muted [overflow-wrap:anywhere]"><Credit text={credit} /></figcaption>}
    </figure>
  );
}
