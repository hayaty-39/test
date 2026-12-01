"use client";

import { Check } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { AVATAR_ID, AVATAR_MOVED_EVENT } from "./MascotAvatar";
import { useMascot } from "./MascotProvider";

const GAP = 10;
const EDGE = 8;
const MAX_W = 280;

/**
 * VOIDY's speech bubble: the one-time hello and short reactions ("Saved!").
 * It follows VOIDY wherever it docks, opening toward the page centre.
 */
export function MascotBubble() {
  const { t, bubble, closeBubble, startTour, tourAvailable, refreshTour } = useMascot();
  const ref = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (bubble?.kind === "greet") refreshTour();
  }, [bubble?.kind, refreshTour]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!bubble || !el) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const anchor = document.getElementById(AVATAR_ID)?.getBoundingClientRect();
      if (!anchor) return;
      const vw = window.innerWidth;
      const width = Math.min(MAX_W, vw - EDGE * 2);
      el.style.width = `${width}px`;
      const height = el.offsetHeight;
      const onEndSide = anchor.left + anchor.width / 2 > vw / 2;
      const left = Math.min(Math.max(onEndSide ? anchor.right - width : anchor.left, EDGE), vw - width - EDGE);
      const above = anchor.top - GAP - height >= EDGE;
      const top = above ? anchor.top - GAP - height : anchor.bottom + GAP;
      el.style.setProperty("--bx", `${left}px`);
      el.style.setProperty("--by", `${top}px`);
      el.dataset.side = above ? "above" : "below";
      // Tail points at VOIDY's middle.
      const tailX = Math.min(Math.max(anchor.left + anchor.width / 2 - left, 16), width - 16);
      tailRef.current?.style.setProperty("left", `${tailX - 6}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener(AVATAR_MOVED_EVENT, schedule);
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(AVATAR_MOVED_EVENT, schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [bubble]);

  if (!bubble) return null;

  return (
    <div
      ref={ref}
      className="voidy-bubble group rounded-card bg-surface p-3 text-ink shadow-card"
      role={bubble.kind === "greet" ? "dialog" : undefined}
      aria-modal={bubble.kind === "greet" ? false : undefined}
      aria-labelledby={bubble.kind === "greet" ? "voidy-greet-title" : undefined}
      aria-hidden={bubble.kind === "toast" ? true : undefined}
    >
      <span
        ref={tailRef}
        aria-hidden
        className="absolute size-3 rotate-45 bg-surface shadow-[1px_1px_0_0_var(--ring)] group-data-[side=above]:-bottom-1.5 group-data-[side=below]:-top-1.5 group-data-[side=below]:shadow-[-1px_-1px_0_0_var(--ring)]"
      />
      {bubble.kind === "toast" ? (
        <p className="relative flex items-center gap-2 text-sm">
          <span className="grid size-5 place-items-center rounded-full bg-success text-canvas">
            <Check aria-hidden size={12} strokeWidth={3} />
          </span>
          {bubble.text}
        </p>
      ) : (
        <div className="relative grid gap-3">
          <div className="grid gap-1">
            <p id="voidy-greet-title" className="text-sm font-medium">
              {t.greetTitle}
            </p>
            <p className="text-caption text-ink-body">{t.greetBody}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={closeBubble}
              className="inline-flex h-8 cursor-pointer items-center rounded-button px-3 text-caption whitespace-nowrap text-ink-body shadow-ring hover:text-ink"
            >
              {t.greetLater}
            </button>
            {tourAvailable && (
              <button
                type="button"
                onClick={startTour}
                className="inline-flex h-8 cursor-pointer items-center rounded-button bg-ink px-3 text-caption whitespace-nowrap text-canvas hover:opacity-85"
              >
                {t.greetTour}
              </button>
            )}
          </div>
          <p className="font-mono text-[10px] text-ink-muted">{t.shortcuts}</p>
        </div>
      )}
    </div>
  );
}
