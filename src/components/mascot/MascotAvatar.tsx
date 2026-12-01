"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import { AURA_BY_STATE, GAZE_RADIUS, type MascotPosition } from "./mascot.types";
import { useMascot } from "./MascotProvider";

export const AVATAR_ID = "voidy-avatar";
export const HUD_ID = "voidy-hud";

const EDGE = 12;
const DRAG_THRESHOLD = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * VOIDY: a fluffy mint companion holding a glowing heart.
 * Position and gaze are written straight to the DOM, so moving the pointer
 * or dragging never re-renders React.
 */
export function MascotAvatar() {
  const { t, state, mode, hudOpen, setHudOpen, initialPosition, savePosition, comfortMode } = useMascot();
  const wrapRef = useRef<HTMLDivElement>(null);
  const pos = useRef<MascotPosition>({ x: 0, y: 0 });
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const silent = mode === "silencieux";

  const apply = useCallback(() => {
    const el = wrapRef.current;
    if (el) el.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
  }, []);

  const clampToViewport = useCallback((next: MascotPosition): MascotPosition => {
    const el = wrapRef.current;
    const width = el?.offsetWidth ?? 0;
    const height = el?.offsetHeight ?? 0;
    return {
      x: clamp(next.x, EDGE, window.innerWidth - width - EDGE),
      y: clamp(next.y, EDGE, window.innerHeight - height - EDGE),
    };
  }, []);

  // Place once on mount (saved spot or the bottom end corner), then keep inside the viewport.
  const placed = useRef(false);
  const size = useRef({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const prev = size.current;
    size.current = { width: el.offsetWidth, height: el.offsetHeight };
    if (placed.current && (prev.width !== size.current.width || prev.height !== size.current.height)) {
      // Silent orb ↔ full avatar: keep the feet where they were (bottom centre).
      pos.current = {
        x: pos.current.x + (prev.width - size.current.width) / 2,
        y: pos.current.y + (prev.height - size.current.height),
      };
    }
    if (!placed.current) {
      placed.current = true;
      const rtl = getComputedStyle(el).direction === "rtl";
      const corner = {
        x: rtl ? EDGE * 2 : window.innerWidth - el.offsetWidth - EDGE * 2,
        y: window.innerHeight - el.offsetHeight - EDGE * 2,
      };
      pos.current = clampToViewport(initialPosition ?? corner);
    } else {
      const resized = prev.width !== size.current.width || prev.height !== size.current.height;
      pos.current = clampToViewport(pos.current);
      // The saved spot always describes the current shape, so a reload lands in the same place.
      if (resized) savePosition(pos.current);
    }
    apply();
    el.style.visibility = "visible";
  }, [silent, initialPosition, apply, clampToViewport, savePosition]);

  useEffect(() => {
    const onResize = () => {
      pos.current = clampToViewport(pos.current);
      apply();
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [apply, clampToViewport]);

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
      // Eyes sit about 30% down the body.
      const cx = pos.current.x + width / 2;
      const cy = pos.current.y + el.offsetHeight * 0.3;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy) || 1;
      // Full radius beyond ~120px away, easing in closer so the eyes don't jitter.
      const reach = Math.min(GAZE_RADIUS, (dist / 120) * GAZE_RADIUS);
      // The face is drawn in a 100-unit viewBox; convert screen px into those units.
      const scale = 100 / width;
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
      x: pos.current.x,
      y: pos.current.y,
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
    savePosition(pos.current);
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
    pos.current = clampToViewport({ x: d.x + dx, y: d.y + dy });
    apply();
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

function Character() {
  return (
    <span className="voidy-figure" aria-hidden>
      <span className="voidy-aura" />
      <span className="voidy-float">
        <svg className="voidy-layer" viewBox="0 0 100 130">
          <defs>
            <radialGradient id="voidy-fur" cx="42%" cy="28%" r="78%">
              <stop offset="0" stopColor="#f6fffc" />
              <stop offset="0.45" stopColor="#c9f4e6" />
              <stop offset="0.85" stopColor="#93dccb" />
              <stop offset="1" stopColor="#7fcfc4" />
            </radialGradient>
            <linearGradient id="voidy-tint" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.55" stopColor="#b8c6ff" stopOpacity="0" />
              <stop offset="1" stopColor="#b8c6ff" stopOpacity="0.35" />
            </linearGradient>
            <radialGradient id="voidy-arm" cx="50%" cy="30%" r="80%">
              <stop offset="0" stopColor="#eafffa" />
              <stop offset="1" stopColor="#a7e5d6" />
            </radialGradient>
            {/* Displaced edges read as fur without any bitmap. */}
            <filter id="voidy-fuzz" filterUnits="userSpaceOnUse" x="-6" y="-6" width="112" height="142">
              <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="2.6" />
            </filter>
            <filter id="voidy-glow" filterUnits="userSpaceOnUse" x="20" y="46" width="60" height="60">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          <g filter="url(#voidy-fuzz)">
            <path
              d="M50 8C76 8 88 30 89 56c1 22 3 44-1 58-2 7-9 9-16 8l-12-1c-3 0-5-3-10-3s-7 3-10 3l-12 1c-7 1-14-1-16-8-4-14-2-36-1-58C12 30 24 8 50 8Z"
              fill="url(#voidy-fur)"
            />
            <path
              d="M50 8C76 8 88 30 89 56c1 22 3 44-1 58-2 7-9 9-16 8l-12-1c-3 0-5-3-10-3s-7 3-10 3l-12 1c-7 1-14-1-16-8-4-14-2-36-1-58C12 30 24 8 50 8Z"
              fill="url(#voidy-tint)"
            />
            <ellipse cx="29" cy="120" rx="11" ry="4" fill="#e3fbf4" />
            <ellipse cx="71" cy="120" rx="11" ry="4" fill="#e3fbf4" />
          </g>

          {/* The heart's halo sits under the arms, like light between cupped hands. */}
          <circle className="voidy-halo" cx="50" cy="76" r="15" filter="url(#voidy-glow)" />

          <g filter="url(#voidy-fuzz)">
            {/* Short plush arms reaching in from the sides to cup the heart. */}
            <ellipse cx="29" cy="69" rx="17" ry="8.5" transform="rotate(32 29 69)" fill="url(#voidy-arm)" />
            <g className="voidy-arm-right">
              <ellipse cx="71" cy="69" rx="17" ry="8.5" transform="rotate(-32 71 69)" fill="url(#voidy-arm)" />
            </g>
          </g>

          <path
            className="voidy-heart"
            d="M50 85c-9-6-12-12-10-15.5 1.7-3 6.5-3 10 1.2 3.5-4.2 8.3-4.2 10-1.2 2 3.5-1 9.5-10 15.5Z"
          />
        </svg>

        <svg className="voidy-layer" viewBox="0 0 100 130">
          <ellipse cx="31" cy="46" rx="6.5" ry="3.6" fill="#f6a5b5" opacity="0.45" />
          <ellipse cx="69" cy="46" rx="6.5" ry="3.6" fill="#f6a5b5" opacity="0.45" />

          <g className="voidy-eyes-open">
            <g className="voidy-gaze">
              <circle cx="38" cy="39" r="2.7" fill="#262b45" />
              <circle cx="62" cy="39" r="2.7" fill="#3a2333" />
              <circle cx="38.9" cy="38.1" r="0.8" fill="#fff" />
              <circle cx="62.9" cy="38.1" r="0.8" fill="#fff" />
            </g>
          </g>
          <g className="voidy-eyes-closed" stroke="#3a3a55" strokeWidth="1.6" strokeLinecap="round" fill="none">
            <path d="M34.5 39.5q3.5 2.6 7 0" />
            <path d="M58.5 39.5q3.5 2.6 7 0" />
          </g>
          <g className="voidy-eyes-happy" stroke="#3a3a55" strokeWidth="1.6" strokeLinecap="round" fill="none">
            <path d="M34.5 40.5q3.5-3.4 7 0" />
            <path d="M58.5 40.5q3.5-3.4 7 0" />
          </g>

          <path className="voidy-mouth" d="M46 48q4 2.6 8 0" stroke="#e0707a" strokeWidth="1.4" strokeLinecap="round" fill="none" />

          <g className="voidy-thought" fill="#7d8bb5">
            <circle cx="80" cy="16" r="2" />
            <circle cx="87" cy="10" r="2.6" />
            <circle cx="95" cy="3.5" r="3.2" />
          </g>
          <g className="voidy-zzz" fill="#7d8bb5" fontFamily="ui-sans-serif, system-ui" fontWeight="600">
            <text x="78" y="20" fontSize="10">z</text>
            <text x="86" y="10" fontSize="7">z</text>
          </g>
        </svg>
      </span>
    </span>
  );
}

/** Silent mode: a 40px sleeping orb, no motion. */
function SleepingOrb() {
  return (
    <svg className="voidy-orb" viewBox="0 0 40 40" aria-hidden>
      <defs>
        <radialGradient id="voidy-orb-fur" cx="40%" cy="32%" r="75%">
          <stop offset="0" stopColor="#f6fffc" />
          <stop offset="0.6" stopColor="#bfeee0" />
          <stop offset="1" stopColor="#8ad6c6" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="url(#voidy-orb-fur)" />
      <g stroke="#3a3a55" strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M11.5 19q2.6 2 5.2 0" />
        <path d="M23.3 19q2.6 2 5.2 0" />
      </g>
      <ellipse cx="11" cy="24" rx="3" ry="1.6" fill="#f6a5b5" opacity="0.45" />
      <ellipse cx="29" cy="24" rx="3" ry="1.6" fill="#f6a5b5" opacity="0.45" />
    </svg>
  );
}
