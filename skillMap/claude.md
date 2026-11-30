# CLAUDE.md — Project Constitution & Engineering Guidelines for SkillMap

## 1. Mandatory Context & File References
Before writing any code, planning features, or creating UI components, you **MUST** read and strictly adhere to the following files in the repository root:
1. **`prd.md`**: The single source of truth for all product requirements, core features, competitive features, and Supabase database schema.
2. **`Design.md`**: The single source of truth for our visual identity, color tokens, typography, spacing, and aesthetic rules.
3. **`reference/` folder**: Inspect this directory for brand assets (such as the official **SkillMap logo**), visual inspirations, and mockups. Always use the official assets from `reference/` (placed properly in `public/`) instead of generating placeholder SVGs or generic logos.

---

## 2. Tech Stack & Architecture Rules
* **Framework:** Next.js (App Router) with strict TypeScript (`strict: true`).
* **Styling & Motion:** Tailwind CSS + Lucide Icons + Framer Motion (for subtle, meaningful micro-interactions).
* **Backend & Auth:** Supabase (`@supabase/ssr` for Next.js App Router authentication, PostgreSQL, and Real-time).
* **Data Visualization:** React Flow or D3.js for the Interactive Talent Map view.
* **Code Quality:** Keep components modular, clean, and single-responsibility. Never dump entire pages into one giant file.

---

## 3. Strict UI/UX & Anti-Slop Guardrails (CRITICAL)
You are strictly forbidden from producing generic "AI-template" interfaces. Follow these rules religiously:

### A. Zero Generic Templates ("No AI Slop")
* **Do NOT** use cliché generic SaaS layouts, overused purple/blue gradients, or uninspired Bootstrap-like cards.
* **Follow `Design.md` strictly**: Every border radius, shadow, color palette, and font choice must match `Design.md` and harmonize with the logo in `reference/`.
* **Innovative Micro-Spaces (Bento Style)**: Team spaces (`Design`, `Dev`, `Plan`) must look sleek, tactile, minimal, and visually distinct—never cluttered with noisy borders or redundant labels.

### B. Zero Duplicate Navigation / Redundant Links (DRY UI)
* **Strict Rule:** Never place two different buttons, links, or navigation items on the same screen/viewport that navigate to the exact same route or trigger the exact same action.
  * *Example of what NOT to do:* Having "Create Profile" in the top navbar AND another "Create Profile" button right below it in the hero section, or having both a sidebar and a top header with identical links.
* Every navigation item and CTA on a single view must have a **unique, clear purpose**.

### C. Bilingual / RTL & LTR Readiness
* Support Arabic (`dir="rtl"`) and English (`dir="ltr"`) cleanly using Tailwind logical properties (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`) instead of hardcoded `ml-` or `mr-`.

---

## 4. Implementation Discipline & Workflow
1. **Plan First, Code Second:** Before implementing a major feature (e.g., Complementary Matchmaking, Peer Endorsements, Bento Micro-Spaces, or Interactive Talent Map), briefly outline the component structure and Supabase queries to ensure alignment with `prd.md`.
2. **Real Data & Proper States:** Always handle `loading` (sleek skeletons matching our design), `empty` (thoughtful empty states with a single clear CTA), and `error` states gracefully. Never leave broken mock data in production components.
3. **Database & Security:** Respect the exact table names and relationships defined in `prd.md` (`profiles`, `skills`, `user_skills`, `endorsements`, `teams`, `team_spaces`, `team_members`). Ensure all mutations validate user authentication and Row Level Security (RLS) rules.
4. **Performance:** Optimize images with `next/image`, keep client-side filtering instantaneous, and avoid unnecessary re-renders.

---

## 5. Pre-Flight Checklist (Verify Before Finishing Any Task)
- [ ] Did I follow `Design.md` and use the real logo/assets from `reference/`?
- [ ] Is the UI completely free of generic AI-template clichés?
- [ ] Are there **zero duplicate links/buttons** leading to the same page on the same screen?
- [ ] Does the feature match the exact specifications in `prd.md`?
- [ ] Are RTL/LTR and Mobile/Desktop responsiveness verified?
-