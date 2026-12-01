import { MAX_TOUR_STEPS } from "./mascot.config";
import type { MascotStrings } from "./mascot.strings";
import { ATTR, type SpotStep } from "./mascot.types";

/** Elements VOIDY itself renders never become tour or hint targets. */
const OWN = ".voidy, #voidy-hud, .voidy-spotlight";

/** Rendered, not hidden from assistive tech, and not part of VOIDY. */
export function isVisible(el: Element): boolean {
  if (el.closest(OWN) || el.closest("[aria-hidden='true'], [hidden], [inert]")) return false;
  if (el.getClientRects().length === 0) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.opacity !== "0";
}

/** Reads a target's declarative hint into a spotlight step. */
export function stepFrom(el: Element, text = el.getAttribute(ATTR.hint) ?? ""): SpotStep | null {
  const clean = text.trim();
  if (!clean) return null;
  return {
    target: el,
    text: clean,
    action: el.getAttribute(ATTR.action) ?? undefined,
    actionLabel: el.getAttribute(ATTR.actionLabel) ?? undefined,
  };
}

/** Stable id for anti-repetition: explicit id, else the page plus the hint text. */
export function hintIdOf(el: Element, text: string): string {
  return el.getAttribute(ATTR.hintId) ?? `${window.location.pathname}::${text}`;
}

/**
 * The view's key actions for "SOS: Explain this view": tagged steps first
 * (data-mascot-step order), otherwise the page's semantic landmarks.
 */
export function scanTour(t: MascotStrings): SpotStep[] {
  const tagged = [...document.querySelectorAll(`[${ATTR.step}]`)]
    .filter(isVisible)
    .map((el) => ({ el, order: Number(el.getAttribute(ATTR.step)) || 0 }))
    .sort((a, b) => a.order - b.order)
    .flatMap(({ el }) => stepFrom(el) ?? []);
  if (tagged.length) return tagged.slice(0, MAX_TOUR_STEPS);

  // No tags: explain what any page has in common.
  const steps: SpotStep[] = [];
  const search = [...document.querySelectorAll("input[type='search'], [role='search']")].find(isVisible);
  if (search) steps.push({ target: search, text: t.fallback.search });
  const form = [...document.querySelectorAll("main form")].find(isVisible);
  if (form) {
    const field = [...form.querySelectorAll("input:not([type='hidden']), textarea, select")].find(isVisible);
    if (field) steps.push({ target: field, text: t.fallback.field });
    const submit = [...form.querySelectorAll("button[type='submit'], button:not([type])")].find(isVisible);
    if (submit) steps.push({ target: submit, text: t.fallback.submit });
  }
  if (!steps.length) {
    const heading = [...document.querySelectorAll("main h1")].find(isVisible);
    if (heading) steps.push({ target: heading, text: t.fallback.heading });
  }
  return steps.slice(0, MAX_TOUR_STEPS);
}

/** Nearest hint for an element: its own, or one on an ancestor. */
export function closestHint(el: Element): Element | null {
  const host = el.closest(`[${ATTR.hint}]`);
  return host && isVisible(host) ? host : null;
}

/** A host modal (<dialog> opened with showModal) owns the screen: VOIDY stays out of its way. */
export function hostModalOpen(): boolean {
  try {
    return document.querySelector("dialog:modal") !== null;
  } catch {
    return document.querySelector("dialog[open]") !== null;
  }
}
