# Engineering Execution Plan — VOIDY UI Companion
**Reference:** `prd.md` (CESI Arras Challenge — Nuit de l'Info 2026)  
**Structure:** Sequential 2-Phase implementation to ensure a rock-solid core before layering contextual intelligence and host integration.  
**Target Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase  

---

## Phase 1: Core Foundation, Expressive Avatar & User Sovereignty
**Phase Goal:** Build the isolated overlay architecture, implement the lightweight 2.5D/SVG companion with `60fps` performance, and establish full user control (drag-and-drop, mute, snooze, and keyboard accessibility) with zero disruption to the host application.

### 1.1 Architecture & Type Definitions (`mascot.types.ts` & `useMascotAction.ts`)
- [ ] Create isolated feature directory: `src/components/mascot/`.
- [ ] Create `mascot.types.ts` defining:
  - Five expressive states: `'idle' | 'pointing' | 'thinking' | 'celebrating' | 'sleeping'`.
  - Three intervention levels: `'guided' | 'discret' | 'silencieux'`.
  - Persistent `localStorage` schema and local session telemetry counters (hesitations & rage clicks).
- [ ] Create `useMascotAction.ts`:
  - Implement a custom hook listening to global `window.addEventListener('mascot-action', ...)` events to cleanly bind 1-click mascot actions to host page callbacks.

### 1.2 Global State & Sovereignty Provider (`MascotProvider.tsx`)
- [ ] Build React Context managing **VOIDY**'s state across the entire Next.js App Router.
- [ ] Sync preferences with `localStorage`:
  - Selected intervention mode (`guided` / `discret` / `silencieux`).
  - Active snooze timer (`snoozeUntil` timestamp for 15-minute sleep).
  - Dismissed hint IDs list (anti-repetition memory).
- [ ] Register global keyboard ergonomics listeners:
  - `Alt + M` to toggle the quick HUD menu open/closed.
  - `Escape` to immediately dismiss any active hint or spotlight overlay.

### 1.3 High-Performance Interactive Character (`MascotAvatar.tsx`)
- [ ] Build the original lightweight 2.5D/SVG mascot supporting all 5 states and semantic status aura (green for success, blue for active, amber for nudge).
- [ ] Implement **Zero Re-render Gaze Tracking**:
  - Use `useRef` and `requestAnimationFrame` to update CSS custom properties (`--eye-x`, `--eye-y`) within a `±4px` radius without triggering React state re-renders.
- [ ] Implement **Universal Drag & Drop**:
  - Use the **Pointer Events API** (`onPointerDown`, `onPointerMove`, `onPointerUp`) to ensure smooth dragging across both desktop mice and mobile touchscreens, clamped within viewport boundaries.

### 1.4 Compact HUD & Accessibility Guardian (`MascotHUD.tsx`)
- [ ] Build the compact floating control popover (`z-index: 9999`) triggered on click, featuring:
  - Instant 1-click toggles for the 3 intervention modes (`Guided` / `Discret` / `Silent`).
  - **"Snooze 15m"** button.
  - **"Comfort Reading Mode"** toggle adding/removing `mascot-a11y-mode` on `document.body`.
  - **"SOS: Explain this view"** trigger (wired in Phase 2).
- [ ] Add scoped `.mascot-a11y-mode` CSS rules in `globals.css` (enhancing border contrast, highlighting `:focus-visible`, and enforcing `prefers-reduced-motion` without breaking host layout grids).

### 1.5 Phase 1 Checkpoint
- [ ] Inject `<MascotProvider />` into `src/app/layout.tsx`.
- [ ] Verify that VOIDY renders cleanly, tracks the cursor smoothly at `60fps`, drags smoothly on touch and desktop, and preserves silent/snooze preferences across page reloads (`F5`).

---

## Phase 2: Contextual Intelligence, Spatial Spotlight & Final Integration
**Phase Goal:** Activate the silent behavioral radar to detect user friction, build the scroll-aware Spatial Spotlight overlay, connect VOIDY to Supabase database events, and finalize the pitch-ready build.

### 2.1 Real-Time Spatial Spotlight (`SpatialSpotlight.tsx`)
- [ ] Build the viewport dimming backdrop (`rgba(0,0,0,0.45)` at `z-index: 9990`) with a crisp highlight cutout around the target DOM element.
- [ ] Implement **Live Coordinate Synchronization**:
  - Combine `getBoundingClientRect()` with `ResizeObserver` and `passive: true` `scroll` / `resize` listeners so the spotlight remains locked onto the target element even while scrolling.
- [ ] Render a 1-line contextual tooltip card adjacent to the highlighted element with a 1-click action trigger (`data-mascot-action`) and dismiss button.

### 2.2 Context Scanner & Instant SOS Tour (`Context Scanner & SOS Tour`)
- [ ] Implement the semantic DOM scanner triggered on route changes (`usePathname()`), querying visible elements tagged with `data-mascot-step` and `data-mascot-hint`.
- [ ] Wire the **"SOS: Explain this view"** button to launch a sequential 2–3 step micro-tour highlighting the screen's primary actions.

### 2.3 Behavioral Radar & Flow State Engine (`Behavioral Radar & Flow State`)
- [ ] Implement **Form Hesitation Timer**:
  - Detect `focusin` inside form inputs with zero keystrokes for `8 seconds` (include a `DEMO_MODE` flag shortening this to `3 seconds` for live jury demos).
- [ ] Implement **Rage Click Detector**:
  - Detect `>= 3` rapid clicks within `1.5 seconds` on non-interactive elements.
- [ ] Implement **Flow State Detection** & **Session Telemetry Counter**:
  - Automatically reduce intervention frequency after `3 consecutive` fast, error-free interactions.
  - Display a subtle session summary in `MascotHUD` (e.g., *"2 hesitations & 0 rage clicks detected"*) as live technical proof for the jury.

### 2.4 Supabase & Host Application Integration
- [ ] Expose `triggerMascotCelebrate()` from `MascotProvider` to trigger the silent green aura and micro-jump reward upon successful **Supabase** inserts/updates.
- [ ] Tag key UI elements in *La Carte des Talents* (search bar, skill filters, profile creation form) with `data-mascot-*` attributes and wire custom quick-fixes via `useMascotAction`.

### 2.5 Final QA & 60-Second Pitch Preparation
- [ ] Test mobile and desktop responsiveness and verify zero `z-index` collisions with existing modals or dropdowns.
- [ ] Audit RGAA/WCAG compliance (`ARIA labels`, `Alt + M`, `Escape`, zero auto-play audio).
- [ ] Rehearse the 60-second demo workflow: **User Hesitation → Surgical Spotlight & 1-Click Fix → Supabase Save Celebration → Instant Mute/Snooze**.
-