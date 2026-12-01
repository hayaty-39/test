/** VOIDY's five expressive states. */
export const MASCOT_STATES = ["idle", "pointing", "thinking", "celebrating", "sleeping"] as const;
export type MascotState = (typeof MASCOT_STATES)[number];

/** How proactive VOIDY may be. */
export const INTERVENTION_LEVELS = ["guided", "discret", "silencieux"] as const;
export type InterventionLevel = (typeof INTERVENTION_LEVELS)[number];

/** Hand gestures layered on top of a state (arms are drawn separately). */
export type Gesture = "none" | "wave" | "raise";

/** Semantic colour of the antenna light and the soft aura behind VOIDY. */
export type Aura = "calm" | "active" | "nudge" | "success";


export type MascotPosition = { x: number; y: number };

/** Everything VOIDY remembers between visits, under one localStorage key. */
export type MascotStorage = {
  version: 1;
  mode: InterventionLevel;
  /** Epoch ms; VOIDY sleeps until then. */
  snoozeUntil: number | null;
  /** Hints the user has seen or dismissed: never shown again. */
  dismissedHints: string[];
  comfortMode: boolean;
  /** Top-left of the avatar in viewport px; null means the default corner. */
  position: MascotPosition | null;
  /** The one-time hello has been shown. */
  greeted: boolean;
};

/** Friction counted for this session only; never leaves the browser. */
export type MascotTelemetry = { hesitations: number; rageClicks: number; zeroResults: number };
export type FrictionKind = keyof MascotTelemetry;
export const EMPTY_TELEMETRY: MascotTelemetry = { hesitations: 0, rageClicks: 0, zeroResults: 0 };

/** One line of "Explain this page": live, page-specific text and what to highlight. */
export type ExplainItem = {
  text: string;
  /** What "Show me" highlights: a CSS selector, or the element itself. */
  target?: string | Element;
};

/** One highlighted element with its 1-line explanation and optional 1-click fix. */
export type SpotStep = {
  target: Element;
  text: string;
  action?: string;
  actionLabel?: string;
};

export type Spotlight = {
  /** "hint": proactive nudge (amber). "tour": SOS walk-through (blue). */
  kind: "hint" | "tour";
  steps: SpotStep[];
  index: number;
  /** Anti-repetition key for hints. */
  hintId?: string;
};

/** Declarative attributes host pages use to talk to VOIDY. */
export const ATTR = {
  step: "data-mascot-step",
  hint: "data-mascot-hint",
  hintId: "data-mascot-hint-id",
  action: "data-mascot-action",
  actionLabel: "data-mascot-action-label",
  /** Hint shown after repeated empty results; put it on the filters container. */
  zeroHint: "data-mascot-zero-hint",
} as const;

export const MASCOT_CELEBRATE_EVENT = "mascot-celebrate";

/** Internal: the spotlight's live geometry, so VOIDY can stand beside it. */
export type Box = { left: number; top: number; right: number; bottom: number };
export type SpotGeometry = { hole: Box; card: Box } | null;
export const SPOT_GEOMETRY_EVENT = "voidy:spot-geometry";
export const MASCOT_RESULTS_EVENT = "mascot-results";

export const STORAGE_KEY = "voidy:v1";
export const SNOOZE_MS = 15 * 60 * 1000;
export const MAX_DISMISSED_HINTS = 200;
/** Gaze radius in px. */
export const GAZE_RADIUS = 4;

/** Name of the browser event carrying 1-click mascot actions to host pages. */
export const MASCOT_ACTION_EVENT = "mascot-action";

export const DEFAULT_STORAGE: MascotStorage = {
  version: 1,
  mode: "guided",
  snoozeUntil: null,
  dismissedHints: [],
  comfortMode: false,
  position: null,
  greeted: false,
};

/** Accepts only well-formed stored values: anything else falls back to defaults. */
export function parseStorage(raw: string | null): MascotStorage {
  if (!raw) return DEFAULT_STORAGE;
  try {
    const data = JSON.parse(raw) as Partial<MascotStorage>;
    if (data?.version !== 1) return DEFAULT_STORAGE;
    const position =
      data.position && Number.isFinite(data.position.x) && Number.isFinite(data.position.y)
        ? { x: data.position.x, y: data.position.y }
        : null;
    return {
      version: 1,
      mode: INTERVENTION_LEVELS.includes(data.mode as InterventionLevel)
        ? (data.mode as InterventionLevel)
        : DEFAULT_STORAGE.mode,
      snoozeUntil: typeof data.snoozeUntil === "number" && data.snoozeUntil > Date.now() ? data.snoozeUntil : null,
      dismissedHints: Array.isArray(data.dismissedHints)
        ? data.dismissedHints.filter((id): id is string => typeof id === "string").slice(-MAX_DISMISSED_HINTS)
        : [],
      comfortMode: data.comfortMode === true,
      position,
      greeted: data.greeted === true,
    };
  } catch {
    return DEFAULT_STORAGE;
  }
}
