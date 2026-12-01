"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, BellOff, Eye, Lightbulb, RotateCcw, ScanSearch, Sun } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { resolveTarget } from "./contextScanner";
import { AVATAR_ID, HUD_ID, VoidyHead } from "./MascotAvatar";
import { INTERVENTION_LEVELS } from "./mascot.types";
import { useMascot } from "./MascotProvider";

const WIDTH = 300;
const GAP = 10;
const EDGE = 8;
const SHEET_QUERY = "(max-width: 639px)";

/** True on phones, where the panel becomes a bottom sheet. */
function useSheet() {
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(SHEET_QUERY);
    const sync = () => setSheet(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return sheet;
}

/**
 * VOIDY's panel. Home: an open tip (if any), "Explain this page", settings.
 * Explain: what is on the current page, each line with an optional "Show me".
 * A floating card next to VOIDY on desktop, a bottom sheet on phones.
 */
export function MascotHUD() {
  const {
    t, mode, setMode, hudOpen, setHudOpen, isSnoozed, snoozeUntil, snooze, wake, comfortMode, setComfortMode,
    view, explainItems, openExplain, closeExplain, showItem, pendingHint, showPendingTip, dismissPendingTip,
    telemetry, inFlow, dismissedCount, resetHints,
  } = useMascot();
  const reduced = useReducedMotion();
  const sheet = useSheet();
  const panelRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; below: boolean } | null>(null);

  // Desktop: above VOIDY when there is room, otherwise below; always inside the viewport.
  useLayoutEffect(() => {
    if (!hudOpen) return;
    if (sheet) {
      setPlace({ left: 0, top: 0, below: false });
      return;
    }
    const anchor = document.getElementById(AVATAR_ID)?.getBoundingClientRect();
    const panel = panelRef.current;
    if (!anchor || !panel) return;
    const height = panel.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clampX = (x: number) => Math.min(Math.max(x, EDGE), vw - WIDTH - EDGE);
    const clampY = (y: number) => Math.min(Math.max(y, EDGE), vh - height - EDGE);
    if (anchor.top - GAP - height >= EDGE) {
      // Above VOIDY.
      setPlace({ left: clampX(anchor.left + anchor.width / 2 - WIDTH / 2), top: anchor.top - GAP - height, below: false });
    } else if (anchor.bottom + GAP + height <= vh - EDGE) {
      // Below VOIDY.
      setPlace({ left: clampX(anchor.left + anchor.width / 2 - WIDTH / 2), top: anchor.bottom + GAP, below: true });
    } else {
      // Too tall for either: beside VOIDY, toward the page centre, so it never covers it.
      const toRight = anchor.left + anchor.width / 2 < vw / 2;
      setPlace({
        left: clampX(toRight ? anchor.right + GAP : anchor.left - GAP - WIDTH),
        top: clampY(anchor.bottom - height),
        below: false,
      });
    }
  }, [hudOpen, view, sheet, pendingHint]);

  // Focus moves into the panel on open and back to VOIDY on close; it is never trapped.
  const wasOpen = useRef(false);
  const placed = place !== null;
  useEffect(() => {
    if (hudOpen) {
      if (!placed) return;
      wasOpen.current = true;
      // Each view starts on its first control: "Explain this page", or "Back".
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
      return;
    }
    setPlace(null);
    if (!wasOpen.current) return;
    wasOpen.current = false;
    if (panelRef.current?.contains(document.activeElement) || document.activeElement === document.body) {
      document.getElementById(AVATAR_ID)?.focus({ preventScroll: true });
    }
  }, [hudOpen, placed, view]);

  // A press anywhere else closes the panel.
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

  // Arrow keys move between modes, as in any radio group (mirrored in RTL).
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
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>(`[data-mode-option="${next}"]`)?.focus());
  };

  const wakeTime = snoozeUntil
    ? new Date(snoozeUntil).toLocaleTimeString(document.documentElement.lang || undefined, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const row = "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-button px-2 py-2 text-start text-sm text-ink hover:bg-canvas";

  return (
    <AnimatePresence>
      {hudOpen && (
        <motion.div
          ref={panelRef}
          id={HUD_ID}
          role="dialog"
          aria-modal="false"
          aria-label={t.name}
          className={`voidy-hud fixed z-[9999] grid content-start gap-4 overflow-y-auto overscroll-contain rounded-card bg-surface p-4 text-ink shadow-card ${
            sheet ? "inset-x-2 bottom-2 max-h-[78dvh] pb-[max(1rem,env(safe-area-inset-bottom))]" : "max-h-[calc(100dvh-16px)]"
          }`}
          style={
            sheet
              ? { visibility: place ? "visible" : "hidden" }
              : { width: WIDTH, left: place?.left ?? 0, top: place?.top ?? 0, visibility: place ? "visible" : "hidden" }
          }
          initial={reduced ? false : { opacity: 0, y: sheet ? 24 : place?.below ? -6 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: sheet ? 24 : 0 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
        >
          {view === "explain" ? (
            <>
              <header className="flex items-center gap-2">
                <button
                  type="button"
                  data-autofocus
                  onClick={closeExplain}
                  aria-label={t.back}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-button text-ink-body shadow-ring hover:text-ink"
                >
                  <ArrowLeft aria-hidden size={16} className="rtl:-scale-x-100" />
                </button>
                <p className="text-sm font-medium">{t.explainTitle}</p>
              </header>
              {explainItems.length === 0 ? (
                <p className="text-sm text-ink-body">{t.explainEmpty}</p>
              ) : (
                <ol className="grid gap-2">
                  {explainItems.map((item, index) => {
                    const canShow = Boolean(resolveTarget(item.target));
                    return (
                      <li key={index} className="grid gap-2 rounded-button p-3 shadow-ring">
                        <p dir="auto" className="text-sm leading-relaxed text-ink">
                          {item.text}
                        </p>
                        {canShow && (
                          <button
                            type="button"
                            onClick={() => showItem(item)}
                            className="inline-flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-button px-2.5 text-caption text-ink-body shadow-ring hover:text-ink"
                          >
                            <ScanSearch aria-hidden size={14} />
                            {t.show}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          ) : (
            <>
              <header className="flex items-center gap-3">
                <VoidyHead asleep={mode === "silencieux" || isSnoozed} className="size-10 shrink-0" />
                <div className="grid min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="truncate text-caption text-ink-muted">
                    {isSnoozed ? t.snoozedUntil(wakeTime) : t.status[mode]}
                  </p>
                </div>
              </header>

              {pendingHint && (
                <section aria-label={t.tip} className="grid gap-2 rounded-button p-3 shadow-ring">
                  <p className="flex items-center gap-2 font-mono text-eyebrow uppercase text-ink-body">
                    <Lightbulb aria-hidden size={13} className="text-status-help" />
                    {t.tip}
                  </p>
                  <p dir="auto" className="text-sm leading-relaxed">
                    {pendingHint.step.text}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={showPendingTip}
                      className="inline-flex h-9 cursor-pointer items-center rounded-button bg-ink px-3 text-caption text-canvas hover:opacity-85"
                    >
                      {t.show}
                    </button>
                    <button
                      type="button"
                      onClick={dismissPendingTip}
                      className="inline-flex h-9 cursor-pointer items-center rounded-button px-3 text-caption text-ink-body shadow-ring hover:text-ink"
                    >
                      {t.dismiss}
                    </button>
                  </div>
                </section>
              )}

              <button
                type="button"
                data-autofocus
                onClick={openExplain}
                className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-button bg-ink px-4 text-sm text-canvas hover:opacity-85"
              >
                <ScanSearch aria-hidden size={16} />
                {t.explain}
              </button>

              <section className="grid gap-3 border-t border-line pt-3" aria-labelledby="voidy-settings">
                <p id="voidy-settings" className="font-mono text-eyebrow uppercase text-ink-body">
                  {t.settings}
                </p>
                <div className="grid gap-2">
                  <p id="voidy-modes-label" className="text-caption text-ink-body">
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
                          aria-describedby={on ? "voidy-mode-hint" : undefined}
                          tabIndex={on ? 0 : -1}
                          data-mode-option={level}
                          onClick={() => setMode(level)}
                          className={`h-9 cursor-pointer rounded-[4px] text-caption transition-colors ${
                            on ? "bg-ink text-canvas" : "text-ink-body hover:text-ink"
                          }`}
                        >
                          {t.mode[level]}
                        </button>
                      );
                    })}
                  </div>
                  <p id="voidy-mode-hint" className="text-caption text-ink-muted">
                    {t.modeHint[mode]}
                  </p>
                </div>

                <div className="-mx-1 grid">
                  <button type="button" onClick={isSnoozed ? wake : snooze} className={row}>
                    {isSnoozed ? <Sun aria-hidden size={16} className="shrink-0" /> : <BellOff aria-hidden size={16} className="shrink-0" />}
                    <span className="flex-1">{isSnoozed ? t.wake : t.snooze}</span>
                  </button>

                  <button type="button" role="switch" aria-checked={comfortMode} onClick={() => setComfortMode(!comfortMode)} className={row}>
                    <Eye aria-hidden size={16} className="shrink-0" />
                    <span className="grid flex-1">
                      <span>{t.comfort}</span>
                      <span className="text-caption text-ink-muted">{t.comfortHint}</span>
                    </span>
                    <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${comfortMode ? "bg-ink" : "bg-line"}`}>
                      <span
                        className={`absolute top-0.5 size-4 rounded-full bg-surface shadow-ring transition-[inset-inline-start] ${
                          comfortMode ? "start-[18px]" : "start-0.5"
                        }`}
                      />
                    </span>
                  </button>

                  {dismissedCount > 0 && (
                    <button type="button" onClick={resetHints} className={row}>
                      <RotateCcw aria-hidden size={16} className="shrink-0 rtl:-scale-x-100" />
                      <span className="flex-1">{t.resetTips}</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Local-only counters: proof the radar runs in the tab and sends nothing. */}
              <footer className="grid gap-1 border-t border-line pt-3 text-[11px] text-ink-muted">
                <p className="tabular-nums">{t.session(telemetry.hesitations, telemetry.rageClicks, telemetry.zeroResults)}</p>
                {inFlow && <p className="text-success">{t.flow}</p>}
                {!sheet && <p className="font-mono text-[10px]">{t.shortcuts}</p>}
              </footer>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
