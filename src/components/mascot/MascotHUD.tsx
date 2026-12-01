"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BellOff, Eye, LifeBuoy, Sun } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { AVATAR_ID, HUD_ID } from "./MascotAvatar";
import { INTERVENTION_LEVELS } from "./mascot.types";
import { useMascot } from "./MascotProvider";

const WIDTH = 272;
const GAP = 10;
const EDGE = 8;

/** Compact popover next to VOIDY: modes, snooze, comfort reading and SOS. */
export function MascotHUD() {
  const {
    t, mode, setMode, hudOpen, setHudOpen, isSnoozed, snoozeUntil, snooze, wake, comfortMode, setComfortMode,
    tourAvailable, refreshTour, startTour, pendingHint, revealPendingHint, telemetry, inFlow,
  } = useMascot();

  // The view may have changed since the last scan (content streamed in, filters applied).
  useEffect(() => {
    if (hudOpen) refreshTour();
  }, [hudOpen, refreshTour]);
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; below: boolean } | null>(null);

  // Opens above VOIDY when there is room, otherwise below; always inside the viewport.
  useLayoutEffect(() => {
    if (!hudOpen) return;
    const anchor = document.getElementById(AVATAR_ID)?.getBoundingClientRect();
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const height = panel.offsetHeight;
    const below = anchor.top - GAP - height < EDGE;
    const left = Math.min(
      Math.max(anchor.left + anchor.width / 2 - WIDTH / 2, EDGE),
      window.innerWidth - WIDTH - EDGE,
    );
    const top = below
      ? Math.min(anchor.bottom + GAP, window.innerHeight - height - EDGE)
      : anchor.top - GAP - height;
    setPlace({ left, top: Math.max(top, EDGE), below });
  }, [hudOpen]);

  // Focus moves into the menu on open and back to VOIDY on close; it is never trapped.
  const wasOpen = useRef(false);
  const placed = place !== null;
  useEffect(() => {
    if (hudOpen) {
      // Wait until the panel is placed: a visibility:hidden element cannot take focus.
      if (!placed || wasOpen.current) return;
      wasOpen.current = true;
      panelRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
      return;
    }
    setPlace(null);
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // Only reclaim focus if it was inside the menu (or dropped to the page), never from a field the user clicked.
    if (panelRef.current?.contains(document.activeElement) || document.activeElement === document.body) {
      document.getElementById(AVATAR_ID)?.focus({ preventScroll: true });
    }
  }, [hudOpen, placed]);

  // A press anywhere else closes the menu.
  useEffect(() => {
    if (!hudOpen) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || document.getElementById(AVATAR_ID)?.contains(target)) return;
      setHudOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [hudOpen, setHudOpen]);

  // Arrow keys move between modes, as in any radio group.
  const onModesKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 };
    let step = keys[event.key];
    if (!step) return;
    event.preventDefault();
    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (horizontal && getComputedStyle(event.currentTarget).direction === "rtl") step = -step;
    const index = INTERVENTION_LEVELS.indexOf(mode);
    const next = INTERVENTION_LEVELS[(index + step + INTERVENTION_LEVELS.length) % INTERVENTION_LEVELS.length];
    setMode(next);
    requestAnimationFrame(() =>
      panelRef.current?.querySelector<HTMLElement>(`[data-mode-option="${next}"]`)?.focus(),
    );
  };

  const wakeTime = snoozeUntil
    ? new Date(snoozeUntil).toLocaleTimeString(document.documentElement.lang || undefined, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <AnimatePresence>
      {hudOpen && (
        <motion.div
          ref={panelRef}
          id={HUD_ID}
          role="group"
          aria-label={t.name}
          className="voidy-hud fixed z-[9999] grid gap-4 rounded-card bg-surface p-4 text-ink shadow-card"
          style={{
            width: WIDTH,
            left: place?.left ?? 0,
            top: place?.top ?? 0,
            visibility: place ? "visible" : "hidden",
          }}
          initial={reduced ? false : { opacity: 0, y: place?.below ? -6 : 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
        >
          <header className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-eyebrow uppercase text-ink">{t.name}</p>
            <p className="font-mono text-[10px] text-ink-muted">{t.shortcuts}</p>
          </header>

          {pendingHint && (
            <div className="flex items-center gap-3 rounded-button px-3 py-2 shadow-ring">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-status-help" />
              <span className="flex-1 text-sm">{t.pending}</span>
              <button
                type="button"
                onClick={revealPendingHint}
                className="inline-flex h-8 cursor-pointer items-center rounded-button bg-ink px-3 text-caption text-canvas hover:opacity-85"
              >
                {t.showTip}
              </button>
            </div>
          )}

          <section className="grid gap-2">
            <p id="voidy-modes-label" className="font-mono text-eyebrow uppercase text-ink-body">
              {t.modes}
            </p>
            <div
              role="radiogroup"
              aria-labelledby="voidy-modes-label"
              onKeyDown={onModesKey}
              className="grid grid-cols-3 gap-1 rounded-button p-1 shadow-ring"
            >
              {INTERVENTION_LEVELS.map((level) => {
                const on = level === mode;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    data-mode-option={level}
                    onClick={() => setMode(level)}
                    className={`h-8 cursor-pointer rounded-[4px] text-caption transition-colors ${
                      on ? "bg-ink text-canvas" : "text-ink-body hover:text-ink"
                    }`}
                  >
                    {t.mode[level]}
                  </button>
                );
              })}
            </div>
            <p className="text-caption text-ink-muted">{t.modeHint[mode]}</p>
          </section>

          <div className="grid gap-1">
            <button
              type="button"
              onClick={isSnoozed ? wake : snooze}
              className="flex h-10 cursor-pointer items-center gap-3 rounded-button px-3 text-sm text-ink hover:bg-canvas"
            >
              {isSnoozed ? <Sun aria-hidden size={16} /> : <BellOff aria-hidden size={16} />}
              <span className="flex-1 text-start">{isSnoozed ? t.wake : t.snooze}</span>
              {isSnoozed && <span className="font-mono text-eyebrow text-ink-muted">{t.snoozedUntil(wakeTime)}</span>}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={comfortMode}
              onClick={() => setComfortMode(!comfortMode)}
              className="flex min-h-10 cursor-pointer items-center gap-3 rounded-button px-3 py-2 text-sm text-ink hover:bg-canvas"
            >
              <Eye aria-hidden size={16} className="shrink-0" />
              <span className="grid flex-1 text-start">
                <span>{t.comfort}</span>
                <span className="text-caption text-ink-muted">{t.comfortHint}</span>
              </span>
              <span
                aria-hidden
                className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${comfortMode ? "bg-ink" : "bg-line"}`}
              >
                <span
                  className={`absolute top-0.5 size-4 rounded-full bg-surface shadow-ring transition-[inset-inline-start] ${
                    comfortMode ? "start-[18px]" : "start-0.5"
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={startTour}
              disabled={!tourAvailable}
              className="flex h-10 cursor-pointer items-center gap-3 rounded-button px-3 text-sm text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:text-ink-muted disabled:hover:bg-transparent"
            >
              <LifeBuoy aria-hidden size={16} />
              <span className="flex-1 text-start">{t.sos}</span>
              {!tourAvailable && <span className="sr-only">{t.sosEmpty}</span>}
            </button>
          </div>

          {/* Live proof that the radar runs locally: counts only, nothing leaves the tab. */}
          <footer className="grid gap-1 border-t border-line pt-3">
            <p className="font-mono text-eyebrow uppercase text-ink-body">{t.session}</p>
            <p aria-live="polite" className="font-mono text-[11px] text-ink-muted tabular-nums">
              {t.telemetry(telemetry.hesitations, telemetry.rageClicks, telemetry.zeroResults)}
            </p>
            {inFlow && <p className="font-mono text-[11px] text-success">{t.flow}</p>}
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
