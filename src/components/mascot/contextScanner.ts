import type { MascotStrings } from "./mascot.strings";
import { ATTR, type ExplainItem, type SpotStep } from "./mascot.types";

/** Elements VOIDY itself renders never become tour or hint targets. */
const OWN = ".voidy, #voidy-hud, .voidy-spotlight, .voidy-sheet";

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

const clean = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/** The human name of a form field: its label, aria-label or placeholder. */
function fieldName(el: Element): string {
  const labelled = el.getAttribute("aria-label") || (el as HTMLInputElement).placeholder;
  const label = el.closest("label") ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null);
  const fromLabel = label ? clean([...label.childNodes].filter((n) => n !== el && !(n instanceof HTMLInputElement)).map((n) => n.textContent).join(" ")) : "";
  return clean(fromLabel || labelled).slice(0, 40);
}

const list = (items: string[]) => [...new Set(items.filter(Boolean))].slice(0, 4).join(document.documentElement.lang === "ar" ? "، " : ", ");

/**
 * "Explain this page" for pages that did not register their own explanation:
 * built from what is actually on screen (title, sections, fields, actions),
 * never from canned text.
 */
export function summarizePage(t: MascotStrings): ExplainItem[] {
  const main = document.querySelector("main") ?? document.body;
  const items: ExplainItem[] = [];
  const h1 = [...main.querySelectorAll("h1")].find(isVisible);
  if (h1 && clean(h1.textContent)) items.push({ text: t.summary.heading(clean(h1.textContent)), target: h1 });

  const sections = [...main.querySelectorAll("h2, h3")].filter(isVisible);
  if (sections.length) items.push({ text: t.summary.sections(list(sections.map((h) => clean(h.textContent)))), target: sections[0] });

  const fields = [...main.querySelectorAll("input:not([type='hidden']), textarea, select")].filter(isVisible);
  const names = fields.map(fieldName).filter(Boolean);
  if (names.length) items.push({ text: t.summary.fields(list(names)), target: fields[0] });

  const actions = [...main.querySelectorAll("button[type='submit'], form button:not([type='button']), main > div a[href]")]
    .filter(isVisible)
    .map((el) => ({ el, label: clean(el.getAttribute("aria-label") || el.textContent) }))
    .filter(({ label }) => label && label.length <= 40);
  if (actions.length) items.push({ text: t.summary.actions(list(actions.map((a) => a.label))), target: actions[0].el });
  return items;
}

/** Resolves an explain target to a visible element, if it is on screen now. */
export function resolveTarget(target: ExplainItem["target"]): Element | null {
  if (!target) return null;
  const el = typeof target === "string" ? document.querySelector(target) : target;
  return el && el.isConnected && isVisible(el) ? el : null;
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
