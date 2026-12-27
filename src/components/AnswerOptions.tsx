"use client";

import { useRef } from "react";
import { Icon } from "@/components/Icon";
import { Badge } from "@/components/Motion";
import { useAnswerFeedback } from "@/lib/motion";
import { DURATION } from "@/lib/motionTokens";

interface Props {
  /** In display order; id is the authored index. */
  options: { id: number; text: string }[];
  selected: number | null;
  /** Authored index of the key. Null = not graded here (Rounds) or not yet (Classify): the tap is only marked, never judged. */
  correct: number | null;
  /** tappedAt: the click's event.timeStamp, on the same clock as performance.now(). */
  onAnswer: (id: number, tappedAt: number) => void;
  /** The pick can still change (Classify, before the confidence tap). */
  changeable?: boolean;
  label?: string;
}

/** Answer buttons for every mode. Selecting locks them, unless `changeable`. The badge sits on the corner so the text never reflows. */
export function AnswerOptions({ options, selected, correct, onAnswer, changeable = false, label = "Answer options" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useAnswerFeedback(ref, selected, correct);
  const answered = selected !== null;
  const graded = answered && correct !== null;
  return (
    <div ref={ref} className="flex flex-col gap-2" role="group" aria-label={label}>
      {options.map(({ id, text }, i) => {
        const chosen = id === selected;
        const isKey = graded && id === correct;
        const isMiss = graded && chosen && !isKey;
        let style = "border-line bg-surface active:bg-raised";
        if (isKey) style = "border-correct bg-correct/15 text-ink";
        else if (isMiss) style = "border-danger bg-danger/15 text-ink";
        else if (graded) style = "border-line bg-surface text-muted";
        // Ungraded: neither mint nor red, which would read as a verdict.
        else if (chosen) style = "border-ink bg-raised text-ink";
        return (
          <button
            key={id}
            type="button"
            data-option={id}
            disabled={answered && !changeable}
            aria-pressed={chosen}
            onClick={(e) => onAnswer(id, e.timeStamp)}
            className={`press relative min-h-14 scroll-mb-40 rounded-control lg:flex lg:items-center lg:gap-3 border px-4 py-3 text-left text-base leading-snug ${style}`}
          >
            <kbd aria-hidden className="hidden font-sans text-sm text-muted lg:inline">
              {i + 1}
            </kbd>
            {text}
            {isKey && <span className="sr-only"> (correct answer)</span>}
            {isMiss && <span className="sr-only"> (your answer, incorrect)</span>}
            {isKey && <span data-ring aria-hidden className="pointer-events-none absolute inset-0 rounded-control border-2 border-correct opacity-0" />}
            {(isKey || isMiss) && (
              <Badge
                delay={isKey && !chosen ? DURATION.keyDelay : 0}
                className={`absolute -right-1.5 -top-2 flex h-6 w-6 items-center justify-center rounded-full text-on-primary ${isKey ? "bg-correct" : "bg-danger"}`}
              >
                <Icon name={isKey ? "check" : "x"} className="h-4 w-4 stroke-3" />
              </Badge>
            )}
          </button>
        );
      })}
      {!answered && <p aria-hidden className="hidden text-sm text-muted lg:block">Press 1 to {options.length} to answer, Enter to move on.</p>}
    </div>
  );
}
