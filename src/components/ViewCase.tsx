"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { SlideUp } from "@/components/Motion";
import type { Film } from "@/lib/films";

interface Props {
  history: string;
  films: Film[];
}

/** Reopens the case over a question. The question stays mounted underneath, so its answers and the film's zoom are kept. */
export function ViewCase({ history, films }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        // Taller than the progress bar beside it: the negative margin takes the extra from the gaps around the row.
        className="-my-4 min-h-11 shrink-0 text-sm text-muted underline underline-offset-2"
      >
        View case
      </button>
      {open && <CaseSheet history={history} films={films} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The history word for word, with no key words marked: that would give the answer away. */
function CaseSheet({ history, films, onClose }: Props & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="case-sheet-title"
      onClose={onClose}
      // The panel fills the dialog, so only a tap on the backdrop lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="mx-auto mt-auto mb-0 max-h-[85svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-sheet bg-transparent text-ink backdrop:bg-canvas/80"
    >
      <SlideUp>
        <div className="bg-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <header className="sticky top-0 flex items-center justify-between bg-surface pt-3 pb-1">
            <h2 id="case-sheet-title" className="text-lg font-semibold">
              Case
            </h2>
            <button type="button" aria-label="Close case" onClick={() => ref.current?.close()} className="press -mr-2 grid h-11 w-11 place-items-center rounded-full text-muted">
              <Icon name="x" />
            </button>
          </header>
          <p className="leading-relaxed">{history}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {films.map((f) =>
              f.noFilm ? (
                <p key="no-film" className="text-sm text-muted">
                  <span className="font-medium text-ink">{f.noFilm.label}</span> {f.noFilm.detail}
                </p>
              ) : f.pending ? null : (
                // eslint-disable-next-line @next/next/no-img-element -- the film already loaded behind the sheet, same file (see FilmViewer)
                <img key={f.src} src={f.src} alt={f.alt} width={f.size?.w} height={f.size?.h} className="h-28 w-auto rounded-control" />
              ),
            )}
          </div>
        </div>
      </SlideUp>
    </dialog>
  );
}
