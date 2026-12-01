"use client";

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
import { MASCOT_STRINGS, type MascotStrings } from "./mascot.strings";
import {
  DEFAULT_STORAGE,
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
} from "./mascot.types";
import { MascotAvatar } from "./MascotAvatar";
import { MascotHUD } from "./MascotHUD";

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
  /** Shows a state for a while, then returns to idle (used by Phase 2 triggers). */
  express: (state: MascotState, durationMs?: number) => void;
  hasSeenHint: (id: string) => boolean;
  dismissHint: (id: string) => void;
  telemetry: MascotTelemetry;
  recordFriction: (kind: FrictionKind) => void;
  initialPosition: MascotPosition | null;
  savePosition: (position: MascotPosition) => void;
};

const MascotContext = createContext<MascotContextValue | null>(null);

export function useMascot() {
  const value = useContext(MascotContext);
  if (!value) throw new Error("useMascot must be used inside <MascotProvider>");
  return value;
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
  const [stored, setStored] = useState<MascotStorage>(DEFAULT_STORAGE);
  const [loaded, setLoaded] = useState(false);
  const [hudOpen, setHudOpen] = useState(false);
  const [expression, setExpression] = useState<MascotState>("idle");
  const [telemetry, setTelemetry] = useState<MascotTelemetry>({ hesitations: 0, rageClicks: 0 });
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("");
  const expressionTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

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

  const setMode = useCallback(
    (mode: InterventionLevel) => {
      update({ mode });
      setAnnouncement(t.announce.mode(t.mode[mode]));
    },
    [update, t],
  );

  const snooze = useCallback(() => {
    const until = Date.now() + SNOOZE_MS;
    setNow(Date.now());
    update({ snoozeUntil: until });
    setAnnouncement(t.announce.snoozed);
  }, [update, t]);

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

  const express = useCallback((state: MascotState, durationMs = 2400) => {
    clearTimeout(expressionTimer.current);
    setExpression(state);
    if (state !== "idle") expressionTimer.current = setTimeout(() => setExpression("idle"), durationMs);
  }, []);
  useEffect(() => () => clearTimeout(expressionTimer.current), []);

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

  // Keyboard ergonomics: Alt+M toggles the HUD anywhere; Escape only acts when VOIDY has something open.
  const hudOpenRef = useRef(hudOpen);
  hudOpenRef.current = hudOpen;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // event.code is layout-independent, so Alt+M works on Arabic and AZERTY keyboards too.
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === "KeyM") {
        event.preventDefault();
        setHudOpen((open) => !open);
      } else if (event.key === "Escape" && hudOpenRef.current) {
        setHudOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
      initialPosition: stored.position,
      savePosition,
    }),
    [
      t, stored, setMode, isSnoozed, snooze, wake, setComfortMode, hudOpen, state, express,
      hasSeenHint, dismissHint, telemetry, recordFriction, savePosition,
    ],
  );

  return (
    <MascotContext.Provider value={value}>
      {children}
      {loaded && (
        <div role="region" aria-label={t.name} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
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
