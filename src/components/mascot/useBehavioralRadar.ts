"use client";

import { useEffect, useRef } from "react";
import { isDemoMode, RADAR } from "./mascot.config";
import { MASCOT_RESULTS_EVENT } from "./mascot.types";

export type RadarHandlers = {
  /** Focus sat in a field with no keystroke past the threshold. */
  onHesitation: (field: Element) => void;
  /** Repeated presses on a dead spot or a disabled control. */
  onRageClick: (target: Element, disabled: boolean) => void;
  /** Empty results, several times in a row. */
  onZeroResultsLoop: () => void;
  /** Flow starts (true) or ends (false). */
  onFlow: (inFlow: boolean) => void;
};

const FIELD =
  "input:not([type='hidden']):not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']):not([type='reset']):not([type='file']):not([type='range']), textarea, select";

const INTERACTIVE =
  "a[href], button, input, select, textarea, label, summary, option, [role='button'], [role='link'], [role='switch'], [role='radio'], [role='checkbox'], [role='tab'], [role='option'], [role='menuitem'], [contenteditable='true'], [tabindex]:not([tabindex='-1'])";

/** VOIDY's own UI never counts as friction. */
const OWN = ".voidy, #voidy-hud, .voidy-spotlight";

/** Tells VOIDY how many results a search or filter produced (zero-result loop detection). */
export function reportMascotResults(count: number) {
  window.dispatchEvent(new CustomEvent<number>(MASCOT_RESULTS_EVENT, { detail: count }));
}

/**
 * Silent local telemetry: listens to DOM events only, keeps nothing beyond
 * this tab, sends nothing anywhere. Handlers decide whether to speak up.
 */
export function useBehavioralRadar(handlers: RadarHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const hesitationMs = isDemoMode() ? RADAR.hesitationDemoMs : RADAR.hesitationMs;

    // ── Flow: quick consecutive interactions with no friction in between.
    let streak = 0;
    let lastAction = 0;
    let flowUntil = 0;
    let flowTimer: ReturnType<typeof setTimeout> | undefined;
    const endFlow = () => {
      clearTimeout(flowTimer);
      if (flowUntil) latest.current.onFlow(false);
      flowUntil = 0;
    };
    const breakFlow = () => {
      streak = 0;
      endFlow();
    };
    const interacted = () => {
      const now = Date.now();
      streak = now - lastAction <= RADAR.flowGapMs ? streak + 1 : 1;
      lastAction = now;
      if (streak < RADAR.flowStreak) return;
      if (!flowUntil) latest.current.onFlow(true);
      flowUntil = now + RADAR.flowHoldMs;
      clearTimeout(flowTimer);
      flowTimer = setTimeout(endFlow, RADAR.flowHoldMs);
    };

    // ── Form hesitation: focus with zero keystrokes.
    let hesitationTimer: ReturnType<typeof setTimeout> | undefined;
    let watched: Element | null = null;
    const stopWatching = () => {
      clearTimeout(hesitationTimer);
      watched = null;
    };
    const onFocusIn = (event: FocusEvent) => {
      const field = event.target instanceof Element ? event.target.closest(FIELD) : null;
      stopWatching();
      if (!field || field.closest(OWN)) return;
      watched = field;
      hesitationTimer = setTimeout(() => {
        if (watched !== field || document.activeElement !== field) return;
        stopWatching();
        breakFlow();
        latest.current.onHesitation(field);
      }, hesitationMs);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.target === watched) stopWatching();
    };
    const onActivity = (event: Event) => {
      if (watched && event.target instanceof Node && watched.contains(event.target)) stopWatching();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      onActivity(event);
      if (event.key === "Enter") interacted();
    };

    // ── Rage clicks: several presses on the same dead spot.
    let presses: { t: number; x: number; y: number }[] = [];
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const target = event.target;
      if (target.closest(OWN)) return;
      onActivity(event);
      const disabled = Boolean(target.closest(":disabled, [aria-disabled='true']"));
      if (!disabled && target.closest(INTERACTIVE)) {
        presses = [];
        interacted();
        return;
      }
      const now = Date.now();
      presses = presses.filter(
        (p) => now - p.t <= RADAR.rageWindowMs && Math.hypot(p.x - event.clientX, p.y - event.clientY) <= RADAR.rageRadiusPx,
      );
      presses.push({ t: now, x: event.clientX, y: event.clientY });
      if (presses.length < RADAR.rageClicks) return;
      presses = [];
      // A triple-click that selects text is a deliberate gesture, not frustration.
      if (!disabled && (window.getSelection()?.toString().trim() ?? "")) return;
      breakFlow();
      latest.current.onRageClick(target, disabled);
    };
    const onChange = (event: Event) => {
      if (event.target instanceof Element && !event.target.closest(OWN)) interacted();
    };

    // ── Zero-result loop: hosts report counts with reportMascotResults().
    let zeroStreak = 0;
    const onResults = (event: Event) => {
      const count = (event as CustomEvent<unknown>).detail;
      if (typeof count !== "number") return;
      if (count > 0) {
        zeroStreak = 0;
        return;
      }
      zeroStreak += 1;
      if (zeroStreak < RADAR.zeroResultsLoop) return;
      zeroStreak = 0;
      breakFlow();
      latest.current.onZeroResultsLoop();
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("input", onActivity, true);
    document.addEventListener("change", onChange, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener(MASCOT_RESULTS_EVENT, onResults);
    return () => {
      stopWatching();
      clearTimeout(flowTimer);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("input", onActivity, true);
      document.removeEventListener("change", onChange, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener(MASCOT_RESULTS_EVENT, onResults);
    };
  }, []);
}
