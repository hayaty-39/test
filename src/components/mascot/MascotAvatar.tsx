"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type PointerEvent } from "react";
import {
  GAZE_RADIUS,
  SPOT_GEOMETRY_EVENT,
  type Box,
  type MascotPosition,
  type SpotGeometry,
} from "./mascot.types";
import { useMascot } from "./MascotProvider";

export const AVATAR_ID = "voidy-avatar";
export const HUD_ID = "voidy-hud";

/** VOIDY's drawing grid: the SVG character lives in these units. */
const VIEW = { w: 120, h: 140 };
const EYES = [
  { x: 46, y: 63 },
  { x: 74, y: 63 },
];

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
    .filter((el) => !el.closest(".voidy, #voidy-hud, .voidy-spotlight"))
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
  const { t, state, aura, gesture, pendingHint, mode, hudOpen, setHudOpen, initialPosition, savePosition, comfortMode } =
    useMascot();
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
        // Nowhere free nearby (small screens): stay home rather than cover anything,
        // but still point toward the target.
        if (away.current === "spot") goHome();
        const toLeft = (hole.left + hole.right) / 2 < shown.current.x + w / 2;
        el.dataset.point = toLeft ? "left" : "right";
        return;
      }
      const targetX = (hole.left + hole.right) / 2;
      const toLeft = targetX < spot.x + w / 2;
      el.style.setProperty("--lean", toLeft ? "-5deg" : "5deg");
      // The arm on the target's side does the pointing.
      el.dataset.point = toLeft ? "left" : "right";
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
      const eyeX = shown.current.x + width * ((EYES[0].x + EYES[1].x) / 2 / VIEW.w);
      const eyeY = shown.current.y + el.offsetHeight * (EYES[0].y / VIEW.h);
      const dx = px - eyeX;
      const dy = py - eyeY;
      const dist = Math.hypot(dx, dy) || 1;
      // ±4px at most, kept proportional on small avatars so the eyes stay in their sockets.
      const radius = Math.min(GAZE_RADIUS, width * 0.05);
      const reach = Math.min(radius, (dist / 140) * radius);
      const scale = VIEW.w / width;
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
      data-aura={aura}
      data-gesture={gesture}
      data-pending={pendingHint ? "" : undefined}
      data-mode={mode}
      style={{ visibility: "hidden" }}
    >
      <button
        id={AVATAR_ID}
        type="button"
        aria-label={`${hudOpen ? t.close : t.open} (Alt+M)${pendingHint ? ` · ${t.tipWaiting}` : ""}`}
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
        {silent ? <VoidyHead asleep className="voidy-orb" /> : <Character />}
        {pendingHint && <span aria-hidden className="voidy-badge" />}
      </button>
    </div>
  );
}

const eyeArc = (x: number, y: number, up: boolean) => `M${x - 5} ${y + (up ? 1.5 : -0.5)}q5 ${up ? -5 : 4} 10 0`;

/**
 * An original, soft character drawn for SkillMap: a rounded body in the
 * logo's teal → blue → violet, and an antenna whose bead is the status light.
 * Arms sit behind the body and rotate from the shoulder, so they can wave,
 * point and cheer without any bitmap.
 */
function Character() {
  const id = useId().replace(/:/g, "");
  return (
    <span className="voidy-figure" aria-hidden>
      <span className="voidy-aura" />
      <span className="voidy-shadow" />
      <span className="voidy-lean">
        <span className="voidy-float">
          <svg className="voidy-layer" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}>
            <defs>
              <linearGradient id={`${id}-body`} x1="0.1" y1="0" x2="0.9" y2="1">
                <stop offset="0" stopColor="#3fd8cc" />
                <stop offset="0.55" stopColor="#4f97f2" />
                <stop offset="1" stopColor="#8b74ef" />
              </linearGradient>
              <linearGradient id={`${id}-limb`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#47b8e6" />
                <stop offset="1" stopColor="#7a7cf0" />
              </linearGradient>
              <radialGradient id={`${id}-shine`} cx="0.34" cy="0.24" r="0.62">
                <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}-shade`} cx="0.5" cy="0.38" r="0.7">
                <stop offset="0.62" stopColor="#2a2370" stopOpacity="0" />
                <stop offset="1" stopColor="#2a2370" stopOpacity="0.28" />
              </radialGradient>
              <filter id={`${id}-glow`} filterUnits="userSpaceOnUse" x="50" y="-12" width="34" height="34">
                <feGaussianBlur stdDeviation="3.2" />
              </filter>
            </defs>

            {/* Arms first: the body covers the shoulders, so a rotation reads as a real joint. */}
            <g className="voidy-arm voidy-arm-l">
              <path d="M25 74L14 97" stroke={`url(#${id}-limb)`} strokeWidth="11" strokeLinecap="round" />
              <circle cx="13.6" cy="98" r="6.3" fill="#8fdcf0" />
            </g>
            <g className="voidy-arm voidy-arm-r">
              <path d="M95 74L106 97" stroke={`url(#${id}-limb)`} strokeWidth="11" strokeLinecap="round" />
              <circle cx="106.4" cy="98" r="6.3" fill="#8fdcf0" />
            </g>

            <ellipse cx="45" cy="123" rx="11.5" ry="6" fill="#6b61df" />
            <ellipse cx="75" cy="123" rx="11.5" ry="6" fill="#6b61df" />

            <path d="M60 22C86 22 101 42 101 70C101 101 84 122 60 122C36 122 19 101 19 70C19 42 34 22 60 22Z" fill={`url(#${id}-body)`} />
            <path d="M60 22C86 22 101 42 101 70C101 101 84 122 60 122C36 122 19 101 19 70C19 42 34 22 60 22Z" fill={`url(#${id}-shade)`} />
            <path d="M60 22C86 22 101 42 101 70C101 101 84 122 60 122C36 122 19 101 19 70C19 42 34 22 60 22Z" fill={`url(#${id}-shine)`} />
            <ellipse cx="60" cy="97" rx="22" ry="16" fill="#fff" opacity="0.16" />

            {/* Antenna: its bead is VOIDY's status light. */}
            <path d="M60 24C60 16 62.5 11 66 7.5" stroke="#5a52d6" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <circle className="voidy-bead-glow" cx="67" cy="6.5" r="8" filter={`url(#${id}-glow)`} />
            <circle className="voidy-bead" cx="67" cy="6.5" r="4.6" />

            <ellipse cx="37" cy="75" rx="6.5" ry="3.6" fill="#ffa3c7" opacity="0.7" />
            <ellipse cx="83" cy="75" rx="6.5" ry="3.6" fill="#ffa3c7" opacity="0.7" />

            <g className="voidy-eyes-open">
              <g className="voidy-gaze">
                {EYES.map((eye) => (
                  <g key={eye.x} className="voidy-eye">
                    <ellipse cx={eye.x} cy={eye.y} rx="4.6" ry="5.8" fill="#1c1a3a" />
                    <circle cx={eye.x + 1.6} cy={eye.y - 2} r="1.7" fill="#fff" />
                    <circle cx={eye.x - 1.3} cy={eye.y + 2} r="0.8" fill="#fff" opacity="0.8" />
                  </g>
                ))}
              </g>
            </g>
            <g className="voidy-eyes-closed" stroke="#1c1a3a" strokeWidth="2.2" strokeLinecap="round" fill="none">
              {EYES.map((eye) => (
                <path key={eye.x} d={eyeArc(eye.x, eye.y, false)} />
              ))}
            </g>
            <g className="voidy-eyes-happy" stroke="#1c1a3a" strokeWidth="2.2" strokeLinecap="round" fill="none">
              {EYES.map((eye) => (
                <path key={eye.x} d={eyeArc(eye.x, eye.y, true)} />
              ))}
            </g>

            <path className="voidy-mouth" d="M54.5 77q5.5 4.6 11 0" stroke="#1c1a3a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path className="voidy-mouth-open" d="M53.5 76.5q6.5 10 13 0z" fill="#1c1a3a" />

            <g className="voidy-thought" fill="#aab3ee">
              <circle cx="94" cy="26" r="3" />
              <circle cx="102" cy="17" r="4" />
              <circle cx="112" cy="7" r="5" />
            </g>
            <g className="voidy-zzz" fill="#aab3ee" fontFamily="ui-sans-serif, system-ui" fontWeight="700">
              <text x="86" y="30" fontSize="13">z</text>
              <text x="97" y="17" fontSize="9">z</text>
            </g>
            {/* Celebration confetti in the logo's own colours. */}
            <g className="voidy-sparkles">
              <path fill="#fee504" d="M14 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
              <path fill="#a3cd09" d="M108 44l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
              <path fill="#ed1024" d="M104 108l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" />
            </g>
          </svg>
        </span>
      </span>
    </span>
  );
}

/** VOIDY's face in a circle: the silent-mode orb and the panel header. */
export function VoidyHead({ asleep, className }: { asleep: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 80 80" aria-hidden>
      <defs>
        <linearGradient id={`${id}-g`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#3fd8cc" />
          <stop offset="0.55" stopColor="#4f97f2" />
          <stop offset="1" stopColor="#8b74ef" />
        </linearGradient>
        <radialGradient id={`${id}-s`} cx="0.34" cy="0.26" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="38" fill={`url(#${id}-g)`} />
      <circle cx="40" cy="40" r="38" fill={`url(#${id}-s)`} />
      <ellipse cx="25" cy="49" rx="5.5" ry="3" fill="#ff8fb3" opacity="0.55" />
      <ellipse cx="55" cy="49" rx="5.5" ry="3" fill="#ff8fb3" opacity="0.55" />
      {asleep ? (
        <g stroke="#1c1a3a" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M26 40q5 4 10 0" />
          <path d="M44 40q5 4 10 0" />
        </g>
      ) : (
        <g fill="#1c1a3a">
          <ellipse cx="31" cy="40" rx="4.4" ry="5.4" />
          <ellipse cx="49" cy="40" rx="4.4" ry="5.4" />
          <circle cx="32.6" cy="38" r="1.6" fill="#fff" />
          <circle cx="50.6" cy="38" r="1.6" fill="#fff" />
        </g>
      )}
      <path d="M35 52q5 4 10 0" stroke="#1c1a3a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
