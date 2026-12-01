"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type PointerEvent } from "react";
import {
  AURA_BY_STATE,
  GAZE_RADIUS,
  SPOT_GEOMETRY_EVENT,
  type Box,
  type MascotPosition,
  type SpotGeometry,
} from "./mascot.types";
import { useMascot } from "./MascotProvider";

export const AVATAR_ID = "voidy-avatar";
export const HUD_ID = "voidy-hud";
/** Fired whenever VOIDY moves, so anchored UI (the speech bubble) can follow. */
export const AVATAR_MOVED_EVENT = "voidy:moved";

/** The sprite's own pixel grid: the SVG face layer is drawn in these units. */
const SPRITE = { w: 174, h: 300 };
const EYES = [
  { x: 51.5, y: 76 },
  { x: 100.9, y: 76.8 },
];
const HEART = { x: 67.6, y: 157 };

const EDGE = 16;
const TOP_SAFE = 72; // below the sticky navbar
const GAP = 10;
const DRAG_THRESHOLD = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

const CONTROLS =
  "input:not([type='hidden']), textarea, select, button, a[href], [role='button'], [contenteditable='true'], label, h1, h2, h3, p";

/**
 * Nearest spot along either side edge that covers no visible control and not
 * the focused field: VOIDY steps aside instead of sitting on the next input.
 */
function freeSpot(
  w: number,
  h: number,
  from: MascotPosition,
  field: DOMRect | null,
  sameSide = false,
): MascotPosition | null {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const blockers = [...document.querySelectorAll(CONTROLS)]
    .filter((el) => !el.closest(".voidy, #voidy-hud, .voidy-bubble, .voidy-spotlight"))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh);
  if (field) blockers.push(field);
  const xs = sameSide ? [from.x] : [from.x, from.x + w / 2 < vw / 2 ? vw - w - EDGE : EDGE];
  const ys: number[] = [];
  for (let y = TOP_SAFE; y <= vh - h - EDGE; y += 8) ys.push(y);
  ys.sort((a, b) => Math.abs(a - from.y) - Math.abs(b - from.y));
  for (const y of ys) {
    for (const x of xs) {
      const box = { left: x, top: y, right: x + w, bottom: y + h };
      if (!blockers.some((b) => overlaps(box, b, 6))) return { x, y };
    }
  }
  return null;
}
const overlaps = (a: Box, b: Box, pad = 0) =>
  a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;

/**
 * VOIDY, drawn from the reference render with a live SVG face on top.
 *
 * Placement rules: it docks to the nearest side edge so it never parks on
 * content, walks over to stand beside an open hint or tour card and leans
 * toward the target, and steps aside when it would cover the field in focus.
 * Position and gaze are written straight to the DOM: no React re-renders.
 */
export function MascotAvatar() {
  const { t, state, mode, hudOpen, setHudOpen, initialPosition, savePosition, comfortMode } = useMascot();
  const wrapRef = useRef<HTMLDivElement>(null);
  /** Where VOIDY lives (saved). */
  const home = useRef<MascotPosition>({ x: 0, y: 0 });
  /** Where VOIDY is right now (home, or visiting a spotlight / dodging). */
  const shown = useRef<MascotPosition>({ x: 0, y: 0 });
  const away = useRef<"spot" | "dodge" | null>(null);
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const silent = mode === "silencieux";

  const size = () => ({ w: wrapRef.current?.offsetWidth ?? 0, h: wrapRef.current?.offsetHeight ?? 0 });

  const place = useCallback((next: MascotPosition, travel: boolean) => {
    const el = wrapRef.current;
    if (!el) return;
    shown.current = next;
    el.toggleAttribute("data-traveling", travel);
    el.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    window.dispatchEvent(new Event(AVATAR_MOVED_EVENT));
  }, []);

  const clampToViewport = useCallback((next: MascotPosition): MascotPosition => {
    const { w, h } = size();
    return {
      x: clamp(next.x, EDGE, window.innerWidth - w - EDGE),
      y: clamp(next.y, TOP_SAFE, window.innerHeight - h - EDGE),
    };
  }, []);

  /** Snap to whichever side edge is nearer; keep the height the user chose. */
  const docked = useCallback(
    (next: MascotPosition): MascotPosition => {
      const { w } = size();
      const nearStart = next.x + w / 2 < window.innerWidth / 2;
      return clampToViewport({ x: nearStart ? EDGE : window.innerWidth - w - EDGE, y: next.y });
    },
    [clampToViewport],
  );

  const goHome = useCallback(
    (travel = true) => {
      away.current = null;
      wrapRef.current?.style.setProperty("--lean", "0deg");
      place(home.current, travel);
    },
    [place],
  );

  // First placement: the saved spot, or the bottom corner at the reading end.
  const placed = useRef(false);
  const lastSize = useRef({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const prev = lastSize.current;
    const now = size();
    lastSize.current = now;
    if (!placed.current) {
      placed.current = true;
      const rtl = getComputedStyle(el).direction === "rtl";
      const corner = { x: rtl ? EDGE : window.innerWidth, y: window.innerHeight - now.h - EDGE * 1.5 };
      home.current = docked(initialPosition ?? corner);
      place(home.current, false);
      el.style.visibility = "visible";
      return;
    }
    if (prev.w !== now.w || prev.h !== now.h) {
      // Silent orb ↔ full figure: keep the feet where they were.
      home.current = docked({ x: home.current.x + (prev.w - now.w) / 2, y: home.current.y + (prev.h - now.h) });
      savePosition(home.current);
      if (!away.current) place(home.current, false);
    }
  }, [silent, initialPosition, docked, place, savePosition]);

  useEffect(() => {
    const onResize = () => {
      home.current = docked(home.current);
      if (!away.current) place(home.current, false);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [docked, place]);

  // Visit the spotlight: stand beside its card, never on the card or the target.
  useEffect(() => {
    const onSpot = (event: Event) => {
      const geometry = (event as CustomEvent<SpotGeometry>).detail;
      const el = wrapRef.current;
      if (!el || drag.current?.moved) return;
      if (!geometry) {
        if (away.current === "spot") goHome();
        return;
      }
      const { w, h } = size();
      const { hole, card } = geometry;
      const candidates: MascotPosition[] = [
        { x: card.right + GAP, y: card.bottom - h },
        { x: card.left - w - GAP, y: card.bottom - h },
        { x: card.right - w, y: card.top - h - GAP },
        { x: card.right - w, y: card.bottom + GAP },
        { x: card.left, y: card.bottom + GAP },
      ];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const fits = (p: MascotPosition) => {
        const box = { left: p.x, top: p.y, right: p.x + w, bottom: p.y + h };
        return (
          p.x >= 4 && p.y >= 4 && p.x + w <= vw - 4 && p.y + h <= vh - 4 && !overlaps(box, hole, 4) && !overlaps(box, card, 2)
        );
      };
      const spot = candidates.find(fits);
      if (!spot) {
        // Nowhere free nearby (small screens): stay home rather than cover anything.
        if (away.current === "spot") goHome();
        return;
      }
      const targetX = (hole.left + hole.right) / 2;
      el.style.setProperty("--lean", targetX < spot.x + w / 2 ? "-7deg" : "7deg");
      away.current = "spot";
      place(spot, true);
    };
    window.addEventListener(SPOT_GEOMETRY_EVENT, onSpot);
    return () => window.removeEventListener(SPOT_GEOMETRY_EVENT, onSpot);
  }, [goHome, place]);

  // Step aside when sitting on the field the user is about to type in.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const field = event.target;
      if (!(field instanceof HTMLElement) || away.current === "spot") return;
      if (!field.matches("input, textarea, select, [contenteditable='true']") || field.closest(".voidy, #voidy-hud")) return;
      const r = field.getBoundingClientRect();
      const { w, h } = size();
      const me = { left: shown.current.x, top: shown.current.y, right: shown.current.x + w, bottom: shown.current.y + h };
      if (!overlaps(me, r, 8)) return;
      const spot = freeSpot(w, h, shown.current, r);
      if (!spot) return;
      away.current = "dodge";
      place(spot, true);
    };
    // Next tick: moving straight to another field re-checks instead of bouncing home and back.
    let pending: ReturnType<typeof setTimeout> | undefined;
    const onFocusOut = () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        const next = document.activeElement;
        const stillTyping = next instanceof HTMLElement && next.matches("input, textarea, select, [contenteditable='true']");
        if (away.current !== "dodge" || stillTyping) return;
        const { w, h } = size();
        const spot = freeSpot(w, h, home.current, null, true);
        if (spot) place(spot, true);
        else goHome();
      }, 0);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      clearTimeout(pending);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [clampToViewport, goHome, place]);

  // Each new view: if home covers content there, settle on the nearest free spot
  // on the same side for this page (home itself is never rewritten).
  const pathname = usePathname();
  useEffect(() => {
    const timer = setTimeout(() => {
      if (away.current === "spot" || drag.current) return;
      const { w, h } = size();
      const spot = freeSpot(w, h, home.current, null, true);
      const atHome = spot && Math.abs(spot.x - home.current.x) < 1 && Math.abs(spot.y - home.current.y) < 1;
      if (!spot || atHome) {
        if (away.current === "dodge") goHome();
        return;
      }
      away.current = "dodge";
      place(spot, true);
    }, 700);
    return () => clearTimeout(timer);
  }, [pathname, goHome, place]);

  // Gaze: one rAF per pointer move at most, writing CSS variables only.
  const gazeEnabled = !silent && state !== "sleeping" && !comfortMode;
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!gazeEnabled || reduced.matches) {
      el.style.setProperty("--eye-x", "0px");
      el.style.setProperty("--eye-y", "0px");
      return;
    }
    let frame = 0;
    let px = 0;
    let py = 0;
    const update = () => {
      frame = 0;
      const width = el.offsetWidth;
      const eyeX = shown.current.x + width * ((EYES[0].x + EYES[1].x) / 2 / SPRITE.w);
      const eyeY = shown.current.y + el.offsetHeight * (EYES[0].y / SPRITE.h);
      const dx = px - eyeX;
      const dy = py - eyeY;
      const dist = Math.hypot(dx, dy) || 1;
      // ±4px at most, kept proportional on small avatars so the eyes stay in their sockets.
      const radius = Math.min(GAZE_RADIUS, width * 0.05);
      const reach = Math.min(radius, (dist / 140) * radius);
      const scale = SPRITE.w / width;
      el.style.setProperty("--eye-x", `${((dx / dist) * reach * scale).toFixed(2)}px`);
      el.style.setProperty("--eye-y", `${((dy / dist) * reach * scale).toFixed(2)}px`);
    };
    const onMove = (event: globalThis.PointerEvent) => {
      px = event.clientX;
      py = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [gazeEnabled]);

  // Drag: Pointer Events cover mouse, pen and touch alike. Capture starts on
  // press so a fast flick, whose first move already lands off the button, still drags.
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    drag.current = {
      id: event.pointerId,
      px: event.clientX,
      py: event.clientY,
      x: shown.current.x,
      y: shown.current.y,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is already gone; moves on the button still work.
    }
  };

  const finish = (target: HTMLButtonElement, pointerId: number) => {
    const d = drag.current;
    drag.current = null;
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    if (!d?.moved) return;
    suppressClick.current = true;
    wrapRef.current?.removeAttribute("data-dragging");
    // Drop anywhere: VOIDY glides to the nearest side edge and makes that its home.
    home.current = docked(shown.current);
    savePosition(home.current);
    goHome(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    // A mouse with no button held means the release was missed (e.g. outside the window).
    if (event.pointerType === "mouse" && event.buttons === 0) {
      finish(event.currentTarget, event.pointerId);
      return;
    }
    const dx = event.clientX - d.px;
    const dy = event.clientY - d.py;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      d.moved = true;
      wrapRef.current?.setAttribute("data-dragging", "");
      setHudOpen(false);
    }
    place(clampToViewport({ x: d.x + dx, y: d.y + dy }), false);
  };

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.id === event.pointerId) finish(event.currentTarget, event.pointerId);
  };

  const onClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setHudOpen(!hudOpen);
  };

  return (
    <div
      ref={wrapRef}
      className="voidy"
      data-state={state}
      data-aura={AURA_BY_STATE[state]}
      data-mode={mode}
      style={{ visibility: "hidden" }}
      onTransitionEnd={() => window.dispatchEvent(new Event(AVATAR_MOVED_EVENT))}
    >
      <button
        id={AVATAR_ID}
        type="button"
        aria-label={`${hudOpen ? t.close : t.open} (Alt+M)`}
        title={`${t.name} · ${t.drag}`}
        aria-expanded={hudOpen}
        aria-controls={HUD_ID}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={onClick}
        className="voidy-button"
      >
        {silent ? <SleepingOrb /> : <Character />}
      </button>
    </div>
  );
}

const eyeArc = (x: number, y: number, up: boolean) => `M${x - 4.6} ${y + (up ? 1.6 : 0)}q4.6 ${up ? -4.4 : 3.4} 9.2 0`;

function Character() {
  return (
    <span className="voidy-figure" aria-hidden>
      <span className="voidy-aura" />
      <span className="voidy-shadow" />
      <span className="voidy-lean">
        <span className="voidy-float">
          <Image
            src="/mascot/voidy.webp"
            alt=""
            width={SPRITE.w}
            height={SPRITE.h}
            unoptimized
            draggable={false}
            className="voidy-layer voidy-sprite"
          />
          <svg className="voidy-layer" viewBox={`0 0 ${SPRITE.w} ${SPRITE.h}`}>
            <defs>
              <filter id="voidy-glow" filterUnits="userSpaceOnUse" x="30" y="120" width="76" height="76">
                <feGaussianBlur stdDeviation="7" />
              </filter>
            </defs>

            {/* The glowing heart cupped in its hands: VOIDY's status light. */}
            <circle className="voidy-halo" cx={HEART.x} cy={HEART.y} r="17" filter="url(#voidy-glow)" />
            <path
              className="voidy-heart"
              transform={`translate(${HEART.x} ${HEART.y}) scale(1.35)`}
              d="M0 7C-7 2-8.2-2.8-5.2-5C-3-6.6-1-5.6 0-3.6C1-5.6 3-6.6 5.2-5C8.2-2.8 7 2 0 7Z"
            />

            <g className="voidy-eyes-open">
              <g className="voidy-gaze">
                {EYES.map((eye) => (
                  <g key={eye.x} className="voidy-eye">
                    <circle cx={eye.x} cy={eye.y} r="3.7" fill="#1d2133" />
                    <circle cx={eye.x + 1.2} cy={eye.y - 1.2} r="1.15" fill="#fff" />
                  </g>
                ))}
              </g>
            </g>
            <g className="voidy-eyes-closed" stroke="#2c3047" strokeWidth="2.2" strokeLinecap="round" fill="none">
              {EYES.map((eye) => (
                <path key={eye.x} d={eyeArc(eye.x, eye.y, false)} />
              ))}
            </g>
            <g className="voidy-eyes-happy" stroke="#2c3047" strokeWidth="2.2" strokeLinecap="round" fill="none">
              {EYES.map((eye) => (
                <path key={eye.x} d={eyeArc(eye.x, eye.y, true)} />
              ))}
            </g>

            <g className="voidy-thought" fill="#8a96c2">
              <circle cx="134" cy="34" r="4" />
              <circle cx="148" cy="21" r="5.2" />
              <circle cx="163" cy="8" r="6.4" />
            </g>
            <g className="voidy-zzz" fill="#8a96c2" fontFamily="ui-sans-serif, system-ui" fontWeight="700">
              <text x="128" y="40" fontSize="20">z</text>
              <text x="146" y="20" fontSize="14">z</text>
            </g>
            <g className="voidy-sparkles" fill="#2ec46e">
              <path d="M18 64l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z" />
              <path d="M156 58l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8z" />
              <path d="M150 150l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
            </g>
          </svg>
        </span>
      </span>
    </span>
  );
}

/** VOIDY's face in a circle: the silent-mode orb and the menu's header. */
export function VoidyHead({ asleep, className }: { asleep: boolean; className?: string }) {
  const clip = `voidy-head-${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} viewBox="17 6 140 140" aria-hidden>
      <defs>
        <clipPath id={clip}>
          <circle cx="87" cy="76" r="70" />
        </clipPath>
      </defs>
      <circle cx="87" cy="76" r="70" fill="#9fe3d6" />
      <image href="/mascot/voidy.webp" x="0" y="0" width={SPRITE.w} height={SPRITE.h} clipPath={`url(#${clip})`} />
      {asleep ? (
        <g stroke="#2c3047" strokeWidth="4.5" strokeLinecap="round" fill="none">
          {EYES.map((eye) => (
            <path key={eye.x} d={`M${eye.x - 6} ${eye.y}q6 4.4 12 0`} />
          ))}
        </g>
      ) : (
        EYES.map((eye) => <circle key={eye.x} cx={eye.x} cy={eye.y} r="4.6" fill="#1d2133" />)
      )}
    </svg>
  );
}

/** Silent mode: a 40px orb showing VOIDY's sleeping face. No motion. */
function SleepingOrb() {
  return <VoidyHead asleep className="voidy-orb" />;
}
