"use client";

import { ArrowRight, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { SPOT_GEOMETRY_EVENT, type Box, type SpotGeometry } from "./mascot.types";
import { useMascot } from "./MascotProvider";

const PAD = 6;
const GAP = 10;
const EDGE = 8;
const CARD_MAX = 320;

const emit = (geometry: SpotGeometry) =>
  window.dispatchEvent(new CustomEvent<SpotGeometry>(SPOT_GEOMETRY_EVENT, { detail: geometry }));

/**
 * Dims the viewport (z-index 9990) around one element and pins a 1-line card
 * next to it. Geometry is written straight to the DOM on scroll, resize and
 * target resize, so the cutout stays locked on while the page moves.
 * The dim layer never takes pointer events: the page stays fully usable.
 */
export function SpatialSpotlight() {
  const { spotlight, nextStep, closeSpotlight, runStepAction, t } = useMascot();
  const holeRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const step = spotlight ? spotlight.steps[spotlight.index] : null;
  const last = spotlight ? spotlight.index === spotlight.steps.length - 1 : false;

  useLayoutEffect(() => {
    if (!step) return;
    const target = step.target;
    const hole = holeRef.current;
    const card = cardRef.current;
    if (!hole || !card) return;

    let frame = 0;
    const place = () => {
      frame = 0;
      if (!target.isConnected) {
        closeSpotlight(false);
        return;
      }
      const r = target.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      hole.style.transform = `translate3d(${r.left - PAD}px, ${r.top - PAD}px, 0)`;
      hole.style.width = `${r.width + PAD * 2}px`;
      hole.style.height = `${r.height + PAD * 2}px`;

      const width = Math.min(CARD_MAX, vw - EDGE * 2);
      card.style.width = `${width}px`;
      const height = card.offsetHeight;
      const below = r.bottom + PAD + GAP;
      const above = r.top - PAD - GAP - height;
      // Prefer below; go above when it does not fit; otherwise pin inside the viewport.
      const top = below + height <= vh - EDGE ? below : above >= EDGE ? above : Math.min(Math.max(below, EDGE), vh - height - EDGE);
      const rtl = document.documentElement.dir === "rtl";
      const anchor = rtl ? r.right - width : r.left;
      const left = Math.min(Math.max(anchor, EDGE), vw - width - EDGE);
      card.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      const holeBox: Box = { left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD };
      const cardBox: Box = { left, top, right: left + width, bottom: top + height };
      emit({ hole: holeBox, card: cardBox });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };

    // Bring the target into view first, then track it.
    const r = target.getBoundingClientRect();
    if (r.top < 64 || r.bottom > window.innerHeight - 24) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    }
    place();

    const observer = new ResizeObserver(schedule);
    observer.observe(target);
    observer.observe(document.documentElement);
    // Layout can move the target without resizing anything (content inserted above,
    // a class toggled): watch DOM changes too, ignoring VOIDY's own style writes.
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => !(record.target instanceof Element && record.target.closest(".voidy-spotlight, .voidy, #voidy-hud")))) {
        schedule();
      }
    });
    mutations.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "open"],
    });
    // A hint has done its job once the user acts on its target.
    const acted = () => closeSpotlight(true);
    if (spotlight?.kind === "hint") {
      target.addEventListener("input", acted);
      target.addEventListener("change", acted);
    }

    // Capture catches scrolling inside any nested scroller, not just the page.
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      emit(null);
      observer.disconnect();
      mutations.disconnect();
      target.removeEventListener("input", acted);
      target.removeEventListener("change", acted);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [step, spotlight?.kind, closeSpotlight]);

  // The SOS tour is user-initiated, so it may take focus; proactive hints never steal it.
  useEffect(() => {
    if (spotlight?.kind === "tour") primaryRef.current?.focus({ preventScroll: true });
  }, [spotlight?.kind, spotlight?.index]);

  if (!spotlight || !step) return null;
  const tour = spotlight.kind === "tour";

  return (
    <div className="voidy-spotlight" data-kind={spotlight.kind}>
      <div ref={holeRef} className="voidy-spotlight-hole" aria-hidden />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-label={t.name}
        className="voidy-spotlight-card fixed top-0 left-0 grid gap-3 rounded-card bg-surface p-3 text-ink shadow-card"
      >
        <div className="flex items-start gap-2">
          <span aria-hidden className="voidy-spotlight-dot mt-1.5 size-2 shrink-0 rounded-full" />
          <p aria-live="polite" dir="auto" className="flex-1 text-sm leading-snug">
            {step.text}
          </p>
          {/* On the tour's last step "Got it" already closes it: no second close button. */}
          {!(tour && last) && (
          <button
            type="button"
            onClick={() => closeSpotlight(true)}
            aria-label={t.dismiss}
            title={`${t.dismiss} (Esc)`}
            className="-m-1 grid size-7 shrink-0 cursor-pointer place-items-center rounded-button text-ink-muted hover:text-ink"
          >
            <X aria-hidden size={14} />
          </button>
          )}
        </div>

        {(tour || step.action) && (
          <div className="flex items-center justify-between gap-2">
            {/* Numbers read left to right in both languages ("1 / 3", never "3 / 1"). */}
            <span dir="ltr" className="font-mono text-eyebrow text-ink-muted">
              {tour ? t.stepOf(spotlight.index + 1, spotlight.steps.length) : ""}
            </span>
            <div className="flex gap-2">
              {step.action && (
                <button
                  ref={tour ? undefined : primaryRef}
                  type="button"
                  onClick={() => runStepAction(step)}
                  className="inline-flex h-8 cursor-pointer items-center rounded-button bg-ink px-3 text-caption text-canvas hover:opacity-85"
                >
                  {step.actionLabel ?? t.doIt}
                </button>
              )}
              {tour && (
                <button
                  ref={primaryRef}
                  type="button"
                  onClick={last ? () => closeSpotlight(false) : nextStep}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-button px-3 text-caption ${
                    step.action ? "text-ink-body shadow-ring hover:text-ink" : "bg-ink text-canvas hover:opacity-85"
                  }`}
                >
                  {last ? t.done : t.next}
                  {!last && <ArrowRight aria-hidden size={12} className="rtl:-scale-x-100" />}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
