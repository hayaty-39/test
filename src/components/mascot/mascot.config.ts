/**
 * Radar thresholds. Demo mode shortens the hesitation timer for live jury
 * demos: set NEXT_PUBLIC_VOIDY_DEMO=1, or open any page with ?voidy-demo=1
 * (?voidy-demo=0 turns it off again for this tab).
 */
const DEMO_KEY = "voidy:demo";

export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_VOIDY_DEMO === "1") return true;
  try {
    const flag = new URLSearchParams(window.location.search).get("voidy-demo");
    if (flag === "1") sessionStorage.setItem(DEMO_KEY, "1");
    if (flag === "0") sessionStorage.removeItem(DEMO_KEY);
    return sessionStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
}

export const RADAR = {
  /** Focus in a field with no keystroke for this long counts as hesitation. */
  hesitationMs: 8000,
  hesitationDemoMs: 3000,
  /** This many presses on a dead spot within the window count as rage. */
  rageClicks: 3,
  rageWindowMs: 1500,
  rageRadiusPx: 40,
  /** Consecutive empty result sets before VOIDY offers a reset. */
  zeroResultsLoop: 2,
  /** Interactions closer than this, with no friction between, build a flow streak. */
  flowGapMs: 4000,
  flowStreak: 3,
  /** How long a flow state keeps proactive tips paused. */
  flowHoldMs: 45_000,
  /** Quiet time after a proactive tip closes, so tips never stack up. */
  hintCooldownMs: 15_000,
} as const;

/** Tour length cap for "SOS: Explain this view". */
export const MAX_TOUR_STEPS = 3;
