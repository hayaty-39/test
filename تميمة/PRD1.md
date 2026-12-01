تفضل، تم تحديث القسم السادس (خارطة طريق التنفيذ) في ملف prd.md بالإنجليزية ليطابق تقسيم الـ 2 Phases المتسلسلة تماماً كما في ملف plan.md، مع تفاصيل صور التميمة الثلاث.
يمكنك نسخ الكود التالي بالكامل واستبدال محتوى ملف prd.md به:
markdown
# Product Requirements Document (PRD) — Validated Engineering Edition
## Feature: VOIDY — Contextual & Non-Intrusive UI Micro-Companion
**Target Challenge:** Faire revenir une mascotte d'antan (CESI Arras — Nuit de l'Info 2026)  
**Theme:** Web Ergonomics (Ergonomie du web), HCI (IHM) & Interaction Design  
**Integration Architecture:** Decoupled Plug-and-Play Feature Module (Next.js App Router + Supabase)  

---

## 1. Executive Summary & Strategic Vision
### 1.1 Context
This document defines the technical and functional specifications for integrating **VOIDY**, an original, context-aware, and non-intrusive UI companion, as a **modular add-on feature** into an existing **Next.js** web application. Initially developed and validated on *La Carte des Talents*, its architecture is engineered for instant portability to the official *Nuit de l'Info 2026* application on the night of December 3rd without disrupting the rest of the team's codebase.

### 1.2 Core Philosophy (Solving the "Clippy & Navi" Flaw)
Unlike legacy assistants that abruptly interrupt workflows or generic corner chatbots isolated from the page context, **VOIDY** operates on **Calm Technology** and **Spatial IHM** principles. It silently monitors local interaction patterns, intervenes visually with surgical precision only when genuine user friction occurs, and guarantees absolute user sovereignty.

### 1.3 Success Criteria (Judging Alignment — CESI Arras)
* **True Contextual Awareness:** Automatically adapts to the active route and visible DOM elements without hardcoded per-page scripts.
* **Concrete Ergonomic Utility:** Resolves actual UI friction (hesitation, complex forms, zero-result search loops) via spatial spotlighting and 1-click actions rather than walls of text.
* **Absolute User Sovereignty:** Instant mute/snooze controls, persistent cross-session memory, and consistent `60fps` performance.
* **Plug-and-Play Portability:** Injects into any Next.js project via a single `<MascotProvider />` wrapper and standard declarative HTML attributes (`data-mascot-*`).

---

## 2. System Architecture (Non-Invasive Integration)
To ensure zero conflicts with the host codebase or **Supabase** database operations, **VOIDY** operates as an **isolated floating overlay layer** with top-tier stacking priority (`z-index: 9990` for the spatial spotlight and `z-index: 9999` for the mascot).

```text
public/
└── mascot/
    ├── voidy-idle.png               # Default calm floating state (transparent)
    ├── voidy-pointing.png           # Active guidance / pointing state (transparent)
    └── voidy-sleeping.png           # Muted / snooze state (transparent)

src/
├── components/
│   └── mascot/
│       ├── MascotProvider.tsx       # Global state, local telemetry engine & storage sync
│       ├── MascotAvatar.tsx         # Lightweight 2.5D interactive character (states, core glow & gaze)
│       ├── MascotHUD.tsx            # Compact contextual popover, SOS button & session summary
│       ├── SpatialSpotlight.tsx     # Real-time viewport dimmer & target highlighter (Scroll/Resize aware)
│       ├── useMascotAction.ts       # Event-bus hook binding 1-click mascot actions to page logic
│       └── mascot.types.ts          # State definitions, timers & intervention levels
└── app/
    └── layout.tsx                   # Single integration hook (<MascotProvider />)
```

---

## 3. Core Functional & Technical Requirements (The 6 Hardened Pillars)

### Feature 1: Behavioral Radar & Real-Time Spatial Spotlight
* **Silent Local Telemetry Engine:** Listens locally to frontend DOM events (`pointermove`, `click`, `focusin`, `scroll`, route transitions) with zero external tracking.
* **Configurable Friction Triggers (+ Live Demo Mode):**
  * *Form Hesitation:* User focuses inside an input or form container (e.g., adding a skill in *La Carte des Talents*) for `> 8–10 seconds` without typing (includes a **Demo Mode** flag reducing this threshold to `3 seconds` for live jury demonstrations).
  * *Rage Clicks:* `>= 3` rapid clicks within `1.5 seconds` on a non-interactive element or disabled control.
  * *Zero-Result Filter Loop:* User applies search filters returning `0` items twice consecutively.
* **Real-Time Spatial Spotlight:**
  * When activating the viewport backdrop (`rgba(0,0,0,0.45)`) to highlight a target element, the component combines `getBoundingClientRect()` with a `ResizeObserver` and `passive: true` `scroll` / `resize` listeners so the spotlight remains locked onto the target element even while scrolling or resizing.
* **Session Friction Telemetry Summary (Jury Proof):**
  * Maintains a lightweight local counter of detected friction events during the session (e.g., *"2 hesitations & 0 rage clicks detected"*), viewable inside **VOIDY**'s HUD as live technical proof for the jury.

### Feature 2: Dynamic Context Scanner, Instant "SOS" Mode & Event Bus
* **Semantic DOM Scanner:** On every route change (`usePathname()`), **VOIDY** scans the viewport for elements tagged with `data-mascot-hint` or primary semantic landmarks (`<form>`, `input[type="search"]`).
* **Instant SOS Mode:** Clicking **VOIDY** opens a compact HUD featuring an **"SOS: Explain this view"** button, launching a sequential 2–3 step visual micro-tour highlighting the screen's top priority actions.
* **Custom Action Execution (`Event Bus & Hook`):**
  * To trigger host page business logic without tight coupling, quick-fix buttons dispatch a standard browser event: `window.dispatchEvent(new CustomEvent('mascot-action', { detail: actionName }))`.
  * Exposes a ready-to-use `useMascotAction('clear-filters', callback)` hook so any host page can cleanly execute its own state reset or helper function upon user confirmation.

### Feature 3: User Sovereignty Protocol & Intervention Levels
* **Three Instant Intervention Modes (1-Click Toggle):**
  1. **Active Mode (`guided`):** Proactive friction detection enabled + gentle contextual nudges.
  2. **Discret Mode (`discret`):** Proactive popups disabled; communicates silently via subtle glowing heart/aura shifts until clicked.
  3. **Silent Mode (`silencieux`):** Minimizes into a peaceful sleeping orb (`40x40px`) in the screen corner. Zero animations, zero interruptions.
* **Smart Snooze:** A dedicated **"Snooze 15m"** button puts **VOIDY** to sleep temporarily.
* **Universal Drag & Drop (Touch & Mouse):** Built using the **Pointer Events API** (`onPointerDown`, `onPointerMove`, `onPointerUp`) to ensure smooth repositioning across both desktop mice and mobile touchscreens without external libraries, clamped within viewport bounds.

### Feature 4: Progress Memory & Adaptive Flow State
* **Anti-Repetition Memory:** Seen or dismissed hint IDs are persisted in `localStorage` (with optional sync to the user's **Supabase** profile metadata). **VOIDY** never repeats a tip the user has already viewed or dismissed.
* **Flow State Detection:** If the user completes `>= 3` consecutive interactions rapidly without hesitation, **VOIDY** recognizes high user concentration and automatically throttles its intervention frequency.

### Feature 5: Non-Verbal Emotional Intelligence & Accessibility Guardian
* **High-Performance Gaze Tracking (`60fps Zero Re-render`):**
  * To avoid expensive React re-renders on pointer movement, eye tracking (`±4px` radius) updates via `useRef` and `requestAnimationFrame` by mutating CSS custom properties directly (`el.style.setProperty('--eye-x', ...)`).
* **Diegetic Glowing Heart & Expressive States:**
  * Uses transparent character sprites (`voidy-idle.png`, `voidy-pointing.png`, `voidy-sleeping.png`) enhanced with CSS diegetic core-glow filters (warm white for idle, emerald green pulse + silent micro-jump on **Supabase** save success, amber glow for nudges, soft blue for SOS analysis).
* **Scoped Comfort Reading Mode (`mascot-a11y-mode`):**
  * Toggling **"Comfort Reading Mode"** applies `document.body.classList.add('mascot-a11y-mode')`, activating tested, non-destructive CSS rules (enhanced border contrast, prominent `:focus-visible` outlines, and `prefers-reduced-motion` enforcement) without breaking existing card grids or layouts.

### Feature 6: Plug-and-Play Portability Layer
* Host pages communicate with **VOIDY** exclusively via declarative HTML attributes:
  * `data-mascot-step="1"` (Defines SOS tour sequence)
  * `data-mascot-hint="Filter team members by technical skill"` (Defines contextual tooltip text)
  * `data-mascot-action="clear-filters"` (Binds the action identifier dispatched to `useMascotAction`)

---

## 4. Visual & Performance Specifications
* **Character Identity:** 100% original, copyright-free fluffy pastel mint-and-white 2.5D companion holding a glowing core heart.
* **Asset & Rendering Optimization:** Hardware-accelerated CSS transforms (`transform: translate3d`) and compressed transparent assets (`< 35KB` per state) ensuring `60fps` smoothness and zero degradation to Next.js Core Web Vitals (LCP/CLS).
* **Zero Auto-Play Audio:** Strictly silent to comply with modern web ergonomics and accessibility standards.

---

## 5. Keyboard Ergonomics & Accessibility Compliance (RGAA / WCAG)
* `Alt + M`: Toggle **VOIDY**'s quick HUD open/closed from anywhere in the application.
* `Escape`: Immediately dismiss any active spotlight overlay or contextual popover.
* **Screen Reader Support:** Full `role="region"`, `aria-label`, and `aria-live="polite"` announcements without trapping keyboard focus.

---

## 6. Sequential 2-Phase Execution Roadmap
* **Phase 1 — Core Foundation, Expressive Avatar & User Sovereignty:**
يُرجى استخدام الرمز البرمجي بحذر.
Build the isolated overlay architecture (mascot.types.ts, useMascotAction.ts, MascotProvider.tsx), implement MascotAvatar.tsx (3 transparent sprites + CSS variable zero-rerender gaze tracking + diegetic glowing heart), add universal Pointer Events drag-and-drop, build MascotHUD.tsx (3 intervention modes, 15m snooze, scoped mascot-a11y-mode toggle), and wire localStorage persistence + keyboard shortcuts (Alt+M, Escape) inside app/layout.tsx.
• Phase 2 — Contextual Intelligence, Spatial Spotlight & Final Integration:
Implement scroll/resize-aware SpatialSpotlight.tsx, build the data-mascot-* DOM context scanner and sequential SOS micro-tour, activate the silent Behavioral Radar (configurable form hesitation timer + Demo Mode, rage-click detector, Flow State throttling, and session friction counter), connect triggerMascotCelebrate() to Supabase save events, tag host app elements, and complete responsive/z-index QA + 60-second jury demo capture.

<FollowUp>
أصبح ملف **`prd.md`** مطابقاً تماماً لملف **`plan.md`** بنظام المرحلتين وجاهزاً للنسخ. هل ننتقل الآن لكتابة كود **Phase 1** خطوة بخطوة؟
* البدء بملفات النواة: **`mascot.types.ts` و `useMascotAction.ts` و `MascotProvider.tsx`**
* أم البدء بملفات الواجهة البصرية: **`MascotAvatar.tsx` و `MascotHUD.tsx`**
</FollowUp>