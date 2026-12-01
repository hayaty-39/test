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
import { closestHint, hintIdOf, hostModalOpen, isVisible, resolveTarget, stepFrom, summarizePage } from "./contextScanner";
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
  type Aura,
  type ExplainItem,
  type FrictionKind,
  type Gesture,
  type InterventionLevel,
  type MascotPosition,
  type MascotState,
  type MascotStorage,
  type MascotTelemetry,
  type SpotStep,
  type Spotlight,
} from "./mascot.types";
import { MascotAvatar } from "./MascotAvatar";
import { MascotHUD } from "./MascotHUD";
import { SpatialSpotlight } from "./SpatialSpotlight";
import { useBehavioralRadar } from "./useBehavioralRadar";
import { dispatchMascotAction } from "./useMascotAction";

type Pending = { step: SpotStep; hintId: string };
type Explainer = () => ExplainItem[];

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
  /** Panel view: settings and actions, or the page explanation. */
  view: "home" | "explain";
  explainItems: ExplainItem[];
  openExplain: () => void;
  closeExplain: () => void;
  /** Highlights one explained element (only ever on the user's request). */
  showItem: (item: ExplainItem) => void;
  /** The state drawn: silent mode and snooze both mean sleeping. */
  state: MascotState;
  aura: Aura;
  gesture: Gesture;
  /** A tip noticed by the radar, waiting until the user opens it. */
  pendingHint: Pending | null;
  showPendingTip: () => void;
  dismissPendingTip: () => void;
  telemetry: MascotTelemetry;
  inFlow: boolean;
  initialPosition: MascotPosition | null;
  savePosition: (position: MascotPosition) => void;
  spotlight: Spotlight | null;
  closeSpotlight: (seen?: boolean) => void;
  runStepAction: (step: SpotStep) => void;
  dismissedCount: number;
  resetHints: () => void;
  /** Lime antenna light and a cheer, e.g. after a successful Supabase save. */
  triggerMascotCelebrate: () => void;
  registerExplain: (explain: Explainer) => () => void;
};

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

/**
 * Lets a page tell VOIDY what is on it right now, in its own words and with
 * live data. The latest mounted page wins; VOIDY falls back to reading the
 * page's headings, fields and actions when nothing is registered.
 */
export function useMascotExplain(items: ExplainItem[]) {
  const { registerExplain } = useMascot();
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  });
  useEffect(() => registerExplain(() => latest.current), [registerExplain]);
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
  const [hudOpen, setHudOpenState] = useState(false);
  const [view, setView] = useState<"home" | "explain">("home");
  const [explainItems, setExplainItems] = useState<ExplainItem[]>([]);
  const [expression, setExpression] = useState<MascotState>("idle");
  const [wave, setWave] = useState(false);
  const [telemetry, setTelemetry] = useState<MascotTelemetry>(EMPTY_TELEMETRY);
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("");
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null);
  const [pendingHint, setPendingHint] = useState<Pending | null>(null);
  const [inFlow, setInFlow] = useState(false);
  const expressionTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const waveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const explainers = useRef(new Map<number, Explainer>());
  const explainerId = useRef(0);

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

  /** A short hello with the hand. CSS drops the motion under reduced-motion. */
  const waveHello = useCallback(() => {
    clearTimeout(waveTimer.current);
    setWave(true);
    waveTimer.current = setTimeout(() => setWave(false), 1900);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(expressionTimer.current);
      clearTimeout(waveTimer.current);
    },
    [],
  );

  const setMode = useCallback(
    (mode: InterventionLevel) => {
      update({ mode });
      setAnnouncement(t.announce.mode(t.mode[mode]));
      if (mode === "silencieux") {
        setPendingHint(null);
        setSpotlight(null);
      }
      express("idle");
    },
    [update, t, express],
  );

  const snooze = useCallback(() => {
    setNow(Date.now());
    update({ snoozeUntil: Date.now() + SNOOZE_MS });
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

  const resetHints = useCallback(() => {
    update({ dismissedHints: [] });
    setAnnouncement(t.announce.tipsReset);
  }, [update, t]);

  const recordFriction = useCallback(
    (kind: FrictionKind) => setTelemetry((prev) => ({ ...prev, [kind]: prev[kind] + 1 })),
    [],
  );

  const savePosition = useCallback((position: MascotPosition) => update({ position }), [update]);

  // ───────────────────────── Panel ─────────────────────────

  const setHudOpen = useCallback(
    (open: boolean) => {
      setHudOpenState(open);
      if (open) {
        waveHello();
      } else {
        setView("home");
        setExpression((e) => (e === "thinking" ? "idle" : e));
      }
    },
    [waveHello],
  );

  const registerExplain = useCallback((explain: Explainer) => {
    const id = ++explainerId.current;
    explainers.current.set(id, explain);
    return () => {
      explainers.current.delete(id);
    };
  }, []);

  const openExplain = useCallback(() => {
    const latest = [...explainers.current.entries()].sort((a, b) => b[0] - a[0])[0]?.[1];
    const items = (latest?.() ?? []).filter((item) => item.text.trim());
    setExplainItems(items.length ? items : summarizePage(t));
    setView("explain");
    express("thinking", 0);
  }, [t, express]);

  const closeExplain = useCallback(() => {
    setView("home");
    express("idle");
  }, [express]);

  // ───────────────────────── Spotlight ─────────────────────────

  const spotlightRef = useRef(spotlight);
  spotlightRef.current = spotlight;
  const hudOpenRef = useRef(hudOpen);
  hudOpenRef.current = hudOpen;

  const closeSpotlight = useCallback(
    (seen = true) => {
      const current = spotlightRef.current;
      if (!current) return;
      if (current.kind === "hint" && seen && current.hintId) dismissHint(current.hintId);
      setSpotlight(null);
      express("idle");
    },
    [dismissHint, express],
  );

  const runStepAction = useCallback(
    (step: SpotStep) => {
      if (step.action) dispatchMascotAction(step.action);
      closeSpotlight(true);
    },
    [closeSpotlight],
  );

  const showItem = useCallback(
    (item: ExplainItem) => {
      const target = resolveTarget(item.target);
      if (!target) return;
      setHudOpen(false);
      setSpotlight({ kind: "tour", steps: [{ target, text: item.text }], index: 0 });
      express("pointing", 0);
    },
    [setHudOpen, express],
  );

  // ─────────────────────── Tips (never pushed) ───────────────────────
  // The radar only prepares a tip. Guided mode raises a hand, discreet mode
  // shows a dot, silent mode shows nothing; the tip opens when the user asks.

  const gate = useRef({ mode: stored.mode, isSnoozed, inFlow, hasSeenHint });
  gate.current = { mode: stored.mode, isSnoozed, inFlow, hasSeenHint };

  const offerHint = useCallback(
    (step: SpotStep | null, hintId: string) => {
      const g = gate.current;
      if (!step || g.hasSeenHint(hintId)) return;
      if (g.mode === "silencieux" || g.isSnoozed || g.inFlow || hostModalOpen()) return;
      setPendingHint({ step, hintId });
      setAnnouncement(t.announce.tip);
    },
    [t],
  );

  const pendingRef = useRef(pendingHint);
  pendingRef.current = pendingHint;

  const showPendingTip = useCallback(() => {
    const pending = pendingRef.current;
    setPendingHint(null);
    setHudOpen(false);
    if (pending?.step.target.isConnected) {
      setSpotlight({ kind: "hint", steps: [pending.step], index: 0, hintId: pending.hintId });
      express("pointing", 0);
    }
  }, [setHudOpen, express]);

  const dismissPendingTip = useCallback(() => {
    const pending = pendingRef.current;
    if (pending) dismissHint(pending.hintId);
    setPendingHint(null);
  }, [dismissHint]);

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
      offerFromElement(closestHint(field));
    },
    onRageClick: (target, disabled) => {
      recordFriction("rageClicks");
      if (offerFromElement(closestHint(target))) return;
      const control = disabled ? target.closest(":disabled, [aria-disabled='true']") : null;
      if (control && isVisible(control)) {
        offerHint({ target: control, text: t.rageDisabled }, `${window.location.pathname}::disabled::${control.id || control.tagName}`);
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
    express("celebrating", 1600);
  }, [t, express]);

  useEffect(() => {
    window.addEventListener(MASCOT_CELEBRATE_EVENT, celebrate);
    return () => window.removeEventListener(MASCOT_CELEBRATE_EVENT, celebrate);
  }, [celebrate]);

  // ───────────────────── Route changes ─────────────────────

  useEffect(() => {
    // Tips and highlights belong to the page they were found on.
    setSpotlight((s) => (s ? null : s));
    setPendingHint(null);
    setView("home");
    setExpression((e) => (e === "pointing" || e === "thinking" ? "idle" : e));
  }, [pathname]);

  // First visit: one wave hello, no popup.
  useEffect(() => {
    if (!loaded || stored.greeted || stored.mode === "silencieux" || isSnoozed) return;
    const timer = setTimeout(() => {
      waveHello();
      update({ greeted: true });
    }, 1200);
    return () => clearTimeout(timer);
  }, [loaded, stored.greeted, stored.mode, isSnoozed, waveHello, update]);

  // Keyboard ergonomics: Alt+M toggles the panel anywhere; Escape closes whatever VOIDY has open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // event.code is layout-independent, so Alt+M works on Arabic and AZERTY keyboards too.
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === "KeyM") {
        // Behind a host modal the panel would open unseen and unreachable.
        if (hostModalOpen()) return;
        event.preventDefault();
        setHudOpen(!hudOpenRef.current);
      } else if (event.key === "Escape") {
        if (spotlightRef.current) closeSpotlight(true);
        else if (hudOpenRef.current) setHudOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeSpotlight, setHudOpen]);

  const asleep = stored.mode === "silencieux" || isSnoozed;
  const state: MascotState = asleep ? "sleeping" : spotlight ? "pointing" : expression;
  const aura: Aura = asleep
    ? "calm"
    : state === "celebrating"
      ? "success"
      : spotlight?.kind === "hint" || (pendingHint && stored.mode === "guided")
        ? "nudge"
        : state === "thinking" || state === "pointing"
          ? "active"
          : "calm";
  const gesture: Gesture = asleep
    ? "none"
    : wave && state === "idle"
      ? "wave"
      : pendingHint && stored.mode === "guided" && state === "idle"
        ? "raise"
        : "none";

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
      view,
      explainItems,
      openExplain,
      closeExplain,
      showItem,
      state,
      aura,
      gesture,
      pendingHint,
      showPendingTip,
      dismissPendingTip,
      telemetry,
      inFlow,
      initialPosition: stored.position,
      savePosition,
      spotlight,
      closeSpotlight,
      runStepAction,
      dismissedCount: stored.dismissedHints.length,
      resetHints,
      triggerMascotCelebrate: celebrate,
      registerExplain,
    }),
    [
      t, stored, setMode, isSnoozed, snooze, wake, setComfortMode, hudOpen, setHudOpen, view, explainItems,
      openExplain, closeExplain, showItem, state, aura, gesture, pendingHint, showPendingTip, dismissPendingTip,
      telemetry, inFlow, savePosition, spotlight, closeSpotlight, runStepAction, resetHints, celebrate,
      registerExplain,
    ],
  );

  return (
    <MascotContext.Provider value={value}>
      {children}
      {loaded && (
        <div role="region" aria-label={t.name} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
          <SpatialSpotlight />
          <MascotAvatar />
          <MascotHUD />
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </div>
      )}
    </MascotContext.Provider>
  );
}
