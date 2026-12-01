"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { closestHint, hintIdOf, hostModalOpen, isVisible, scanTour, stepFrom } from "./contextScanner";
import { RADAR } from "./mascot.config";
import { MASCOT_STRINGS, type MascotStrings } from "./mascot.strings";
import {
  ATTR,
  DEFAULT_STORAGE,
  EMPTY_TELEMETRY,
  MASCOT_CELEBRATE_EVENT,
  MAX_DISMISSED_HINTS,
  SNOOZE_MS,
  STORAGE_KEY,
  parseStorage,
  type FrictionKind,
  type InterventionLevel,
  type MascotPosition,
  type MascotState,
  type MascotStorage,
  type MascotTelemetry,
  type SpotStep,
  type Spotlight,
} from "./mascot.types";
import { MascotAvatar } from "./MascotAvatar";
import { MascotBubble } from "./MascotBubble";
import { MascotHUD } from "./MascotHUD";
import { SpatialSpotlight } from "./SpatialSpotlight";
import { useBehavioralRadar } from "./useBehavioralRadar";
import { dispatchMascotAction } from "./useMascotAction";

type Pending = { step: SpotStep; hintId: string };

type MascotContextValue = {
  t: MascotStrings;
  mode: InterventionLevel;
  setMode: (mode: InterventionLevel) => void;
  snoozeUntil: number | null;
  isSnoozed: boolean;
  snooze: () => void;
  wake: () => void;
  comfortMode: boolean;
  setComfortMode: (on: boolean) => void;
  hudOpen: boolean;
  setHudOpen: (open: boolean) => void;
  /** The state actually drawn: silent mode and snooze both mean sleeping. */
  state: MascotState;
  /** Shows a state for a while (0 = until changed), then returns to idle. */
  express: (state: MascotState, durationMs?: number) => void;
  hasSeenHint: (id: string) => boolean;
  dismissHint: (id: string) => void;
  telemetry: MascotTelemetry;
  recordFriction: (kind: FrictionKind) => void;
  inFlow: boolean;
  initialPosition: MascotPosition | null;
  savePosition: (position: MascotPosition) => void;
  spotlight: Spotlight | null;
  nextStep: () => void;
  /** `seen` marks a hint as viewed so it never comes back. */
  closeSpotlight: (seen?: boolean) => void;
  runStepAction: (step: SpotStep) => void;
  tourAvailable: boolean;
  refreshTour: () => void;
  startTour: () => void;
  /** Discreet mode keeps a tip here until the user asks for it. */
  pendingHint: Pending | null;
  revealPendingHint: () => void;
  /** Green aura and micro-jump, e.g. after a successful Supabase save. */
  triggerMascotCelebrate: () => void;
  /** Speech bubble next to VOIDY: the one-time hello, or a short reaction. */
  bubble: Bubble | null;
  closeBubble: () => void;
  /** Lets already-seen tips show again (handy before a demo). */
  dismissedCount: number;
  resetHints: () => void;
};

export type Bubble = { kind: "greet" } | { kind: "toast"; text: string };

const MascotContext = createContext<MascotContextValue | null>(null);

export function useMascot() {
  const value = useContext(MascotContext);
  if (!value) throw new Error("useMascot must be used inside <MascotProvider>");
  return value;
}

/** Celebrates from anywhere, including code outside React (e.g. after an insert). */
export function triggerMascotCelebrate() {
  window.dispatchEvent(new Event(MASCOT_CELEBRATE_EVENT));
}

function writeStorage(value: MascotStorage) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private mode or blocked storage: preferences last for this visit only.
  }
}

type Props = { locale: "ar" | "en"; children: ReactNode };

/** The single integration point: wrap the app once and VOIDY floats above it. */
export function MascotProvider({ locale, children }: Props) {
  const t = MASCOT_STRINGS[locale];
  const pathname = usePathname();
  const [stored, setStored] = useState<MascotStorage>(DEFAULT_STORAGE);
  const [loaded, setLoaded] = useState(false);
  const [hudOpen, setHudOpen] = useState(false);
  const [expression, setExpression] = useState<MascotState>("idle");
  const [telemetry, setTelemetry] = useState<MascotTelemetry>(EMPTY_TELEMETRY);
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("");
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null);
  const [pendingHint, setPendingHint] = useState<Pending | null>(null);
  const [inFlow, setInFlow] = useState(false);
  const [tourAvailable, setTourAvailable] = useState(false);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const expressionTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastHintClosed = useRef(0);

  // Storage is read after mount so server and client render the same markup.
  useEffect(() => {
    let value = DEFAULT_STORAGE;
    try {
      value = parseStorage(localStorage.getItem(STORAGE_KEY));
    } catch {}
    setStored(value);
    setLoaded(true);
  }, []);

  const update = useCallback((patch: Partial<MascotStorage>) => {
    setStored((prev) => {
      const next = { ...prev, ...patch };
      writeStorage(next);
      return next;
    });
  }, []);

  // Wake up on time, even if the tab stayed open the whole snooze.
  const isSnoozed = stored.snoozeUntil !== null && stored.snoozeUntil > now;
  useEffect(() => {
    if (stored.snoozeUntil === null) return;
    const remaining = stored.snoozeUntil - Date.now();
    if (remaining <= 0) {
      update({ snoozeUntil: null });
      return;
    }
    const timer = setTimeout(() => {
      setNow(Date.now());
      update({ snoozeUntil: null });
    }, remaining);
    return () => clearTimeout(timer);
  }, [stored.snoozeUntil, update]);

  // Comfort reading is scoped to one body class, removed on unmount.
  useEffect(() => {
    document.body.classList.toggle("mascot-a11y-mode", stored.comfortMode);
    return () => document.body.classList.remove("mascot-a11y-mode");
  }, [stored.comfortMode]);

  const express = useCallback((state: MascotState, durationMs = 2400) => {
    clearTimeout(expressionTimer.current);
    setExpression(state);
    if (state !== "idle" && durationMs > 0) {
      expressionTimer.current = setTimeout(() => setExpression("idle"), durationMs);
    }
  }, []);
  useEffect(() => () => clearTimeout(expressionTimer.current), []);

  const setMode = useCallback(
    (mode: InterventionLevel) => {
      update({ mode });
      setAnnouncement(t.announce.mode(t.mode[mode]));
      // Leaving discreet mode drops its waiting tip; silent mode drops everything.
      if (mode !== "discret") setPendingHint(null);
      if (mode === "silencieux") setSpotlight(null);
      express("idle");
    },
    [update, t, express],
  );

  const snooze = useCallback(() => {
    const until = Date.now() + SNOOZE_MS;
    setNow(Date.now());
    update({ snoozeUntil: until });
    setSpotlight(null);
    setPendingHint(null);
    express("idle");
    setAnnouncement(t.announce.snoozed);
  }, [update, t, express]);

  const wake = useCallback(() => {
    update({ snoozeUntil: null });
    setAnnouncement(t.announce.awake);
  }, [update, t]);

  const setComfortMode = useCallback(
    (on: boolean) => {
      update({ comfortMode: on });
      setAnnouncement(on ? t.announce.comfortOn : t.announce.comfortOff);
    },
    [update, t],
  );

  const dismissedSet = useMemo(() => new Set(stored.dismissedHints), [stored.dismissedHints]);
  const hasSeenHint = useCallback((id: string) => dismissedSet.has(id), [dismissedSet]);
  const dismissHint = useCallback(
    (id: string) =>
      setStored((prev) => {
        if (prev.dismissedHints.includes(id)) return prev;
        const next = { ...prev, dismissedHints: [...prev.dismissedHints, id].slice(-MAX_DISMISSED_HINTS) };
        writeStorage(next);
        return next;
      }),
    [],
  );

  const recordFriction = useCallback(
    (kind: FrictionKind) => setTelemetry((prev) => ({ ...prev, [kind]: prev[kind] + 1 })),
    [],
  );

  const savePosition = useCallback((position: MascotPosition) => update({ position }), [update]);

  // ───────────────────────── Speech bubble ─────────────────────────

  const showToast = useCallback((text: string) => {
    clearTimeout(toastTimer.current);
    setBubble({ kind: "toast", text });
    toastTimer.current = setTimeout(() => setBubble((b) => (b?.kind === "toast" ? null : b)), 2400);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const bubbleRef = useRef(bubble);
  bubbleRef.current = bubble;
  const closeBubble = useCallback(() => {
    if (bubbleRef.current?.kind === "greet") update({ greeted: true });
    setBubble(null);
  }, [update]);

  const resetHints = useCallback(() => {
    update({ dismissedHints: [] });
    lastHintClosed.current = 0;
    showToast(t.tipsReset);
  }, [update, showToast, t]);

  // ───────────────────────── Spotlight ─────────────────────────

  const spotlightRef = useRef(spotlight);
  spotlightRef.current = spotlight;
  const hudOpenRef = useRef(hudOpen);
  hudOpenRef.current = hudOpen;

  const closeSpotlight = useCallback(
    (seen = true) => {
      const current = spotlightRef.current;
      if (!current) return;
      if (current.kind === "hint") {
        lastHintClosed.current = Date.now();
        if (seen && current.hintId) dismissHint(current.hintId);
      }
      setSpotlight(null);
      express("idle");
    },
    [dismissHint, express],
  );

  const nextStep = useCallback(
    () => setSpotlight((s) => (s && s.index < s.steps.length - 1 ? { ...s, index: s.index + 1 } : s)),
    [],
  );

  const runStepAction = useCallback(
    (step: SpotStep) => {
      if (step.action) dispatchMascotAction(step.action);
      closeSpotlight(true);
    },
    [closeSpotlight],
  );

  const refreshTour = useCallback(() => setTourAvailable(scanTour(t).length > 0), [t]);

  const startTour = useCallback(() => {
    const steps = scanTour(t);
    setHudOpen(false);
    if (!steps.length) {
      setAnnouncement(t.sosEmpty);
      return;
    }
    setPendingHint(null);
    if (bubbleRef.current) closeBubble();
    setSpotlight({ kind: "tour", steps, index: 0 });
    express("thinking", 0);
  }, [t, express, closeBubble]);

  // ─────────────────────── Proactive hints ───────────────────────
  // Every gate lives here: mode, snooze, flow, cooldown, anti-repetition.

  const gate = useRef({ mode: stored.mode, isSnoozed, inFlow, hasSeenHint });
  gate.current = { mode: stored.mode, isSnoozed, inFlow, hasSeenHint };

  const offerHint = useCallback(
    (step: SpotStep | null, hintId: string) => {
      const g = gate.current;
      if (!step || g.hasSeenHint(hintId)) return;
      if (g.mode === "silencieux" || g.isSnoozed || g.inFlow) return;
      if (spotlightRef.current || Date.now() - lastHintClosed.current < RADAR.hintCooldownMs) return;
      if (hostModalOpen()) return;
      if (g.mode === "discret") {
        // Glow amber and wait to be asked.
        setPendingHint({ step, hintId });
        express("pointing", 0);
        return;
      }
      setHudOpen(false);
      setSpotlight({ kind: "hint", steps: [step], index: 0, hintId });
      express("pointing", 0);
    },
    [express],
  );

  const pendingRef = useRef(pendingHint);
  pendingRef.current = pendingHint;
  const revealPendingHint = useCallback(() => {
    const pending = pendingRef.current;
    setPendingHint(null);
    setHudOpen(false);
    if (pending?.step.target.isConnected) {
      setSpotlight({ kind: "hint", steps: [pending.step], index: 0, hintId: pending.hintId });
    } else {
      express("idle");
    }
  }, [express]);

  const offerFromElement = useCallback(
    (host: Element | null) => {
      if (!host) return false;
      const step = stepFrom(host);
      if (step) offerHint(step, hintIdOf(host, step.text));
      return Boolean(step);
    },
    [offerHint],
  );

  useBehavioralRadar({
    onHesitation: (field) => {
      recordFriction("hesitations");
      if (!offerFromElement(closestHint(field))) express("thinking", 1800);
    },
    onRageClick: (target, disabled) => {
      recordFriction("rageClicks");
      if (offerFromElement(closestHint(target))) return;
      const control = disabled ? target.closest(":disabled, [aria-disabled='true']") : null;
      if (control && isVisible(control)) {
        offerHint({ target: control, text: t.rageDisabled }, `${window.location.pathname}::disabled::${control.id || control.tagName}`);
      } else {
        express("thinking", 1600);
      }
    },
    onZeroResultsLoop: () => {
      recordFriction("zeroResults");
      const host = [...document.querySelectorAll(`[${ATTR.zeroHint}]`)].find(isVisible);
      if (!host) return;
      const step = stepFrom(host, host.getAttribute(ATTR.zeroHint) || t.zeroResults);
      if (step) offerHint(step, `${window.location.pathname}::zero-results`);
    },
    onFlow: setInFlow,
  });

  // ───────────────────── Celebration (Supabase saves) ─────────────────────

  const celebrate = useCallback(() => {
    setAnnouncement(t.announce.saved);
    const g = gate.current;
    // Silent and snoozed mean zero animation; the announcement is enough.
    if (g.mode === "silencieux" || g.isSnoozed || spotlightRef.current) return;
    express("celebrating", 1400);
    showToast(t.saved);
  }, [t, express, showToast]);

  useEffect(() => {
    window.addEventListener(MASCOT_CELEBRATE_EVENT, celebrate);
    return () => window.removeEventListener(MASCOT_CELEBRATE_EVENT, celebrate);
  }, [celebrate]);

  // ───────────────────── Context scanner (route changes) ─────────────────────

  useEffect(() => {
    // Targets from the previous view are gone; start clean and rescan once it renders.
    setSpotlight((s) => (s ? null : s));
    setPendingHint(null);
    setExpression((e) => (e === "pointing" || e === "thinking" ? "idle" : e));
    const timer = setTimeout(refreshTour, 600);
    return () => clearTimeout(timer);
  }, [pathname, refreshTour]);

  // One-time hello on the first visit, once the page has settled (guided mode only).
  useEffect(() => {
    if (!loaded || stored.greeted || stored.mode !== "guided" || isSnoozed) return;
    const timer = setTimeout(() => {
      if (spotlightRef.current || hudOpenRef.current || hostModalOpen()) return;
      setBubble({ kind: "greet" });
    }, 1400);
    return () => clearTimeout(timer);
  }, [loaded, stored.greeted, stored.mode, isSnoozed]);

  // The bubble steps back whenever something more important takes the stage.
  // Opening the menu also counts as having met VOIDY: its SOS replaces the hello's tour button.
  useEffect(() => {
    if (hudOpen || spotlight) closeBubble();
  }, [hudOpen, spotlight, closeBubble]);

  // Keyboard ergonomics: Alt+M toggles the HUD anywhere; Escape closes whatever VOIDY has open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // event.code is layout-independent, so Alt+M works on Arabic and AZERTY keyboards too.
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === "KeyM") {
        // Behind a host modal the menu would open unseen and unreachable.
        if (hostModalOpen()) return;
        event.preventDefault();
        setHudOpen((open) => !open);
      } else if (event.key === "Escape") {
        if (spotlightRef.current) closeSpotlight(true);
        else if (hudOpenRef.current) setHudOpen(false);
        else closeBubble();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeSpotlight, closeBubble]);

  const state: MascotState = stored.mode === "silencieux" || isSnoozed ? "sleeping" : expression;

  const value = useMemo<MascotContextValue>(
    () => ({
      t,
      mode: stored.mode,
      setMode,
      snoozeUntil: isSnoozed ? stored.snoozeUntil : null,
      isSnoozed,
      snooze,
      wake,
      comfortMode: stored.comfortMode,
      setComfortMode,
      hudOpen,
      setHudOpen,
      state,
      express,
      hasSeenHint,
      dismissHint,
      telemetry,
      recordFriction,
      inFlow,
      initialPosition: stored.position,
      savePosition,
      spotlight,
      nextStep,
      closeSpotlight,
      runStepAction,
      tourAvailable,
      refreshTour,
      startTour,
      pendingHint,
      revealPendingHint,
      triggerMascotCelebrate: celebrate,
      bubble,
      closeBubble,
      dismissedCount: stored.dismissedHints.length,
      resetHints,
    }),
    [
      t, stored, setMode, isSnoozed, snooze, wake, setComfortMode, hudOpen, state, express,
      hasSeenHint, dismissHint, telemetry, recordFriction, inFlow, savePosition, spotlight, nextStep,
      closeSpotlight, runStepAction, tourAvailable, refreshTour, startTour, pendingHint, revealPendingHint,
      celebrate, bubble, closeBubble, resetHints,
    ],
  );

  return (
    <MascotContext.Provider value={value}>
      {children}
      {loaded && (
        <div role="region" aria-label={t.name} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
          <SpatialSpotlight />
          <MascotAvatar />
          <MascotBubble />
          <MascotHUD />
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </div>
      )}
    </MascotContext.Provider>
  );
}
