# Implementation Plan — SkillMap (7-Phase Engineering Roadmap)

> **Execution Directive for Claude Code:**
> Execute this project strictly across **7 sequential phases**. You are **forbidden from advancing to the next phase** until all **Acceptance Criteria** are met and all **Verification Tests** for the current phase pass, while strictly adhering to `CLAUDE.md` and `Design.md`.

---

## Phase 1: Foundation, Brand Identity & Database Setup
### Objectives & Deliverables
* Initialize **Next.js (App Router + TypeScript)** and install exact approved dependencies:
  * **UI & Motion:** `tailwindcss`, `lucide-react`, `framer-motion`
  * **Backend & Auth:** `@supabase/ssr`, `@supabase/supabase-js`
  * **Interactive Map:** `@xyflow/react`
  * **Card Sharing & QR:** `html-to-image`, `qrcode.react`
  * **Exports (Full Arabic Support):** `@react-pdf/renderer` (with embedded Arabic font) + `papaparse` (for CSV with UTF-8 BOM).
* Copy official brand assets and logo from `reference/` to `public/` and configure color tokens and typography from `Design.md` with full `RTL` / `LTR` and Dark/Light mode support.
* Set up the **Supabase** database (`schema.sql`):
  * Create the 7 core tables (`profiles`, `skills`, `user_skills`, `endorsements`, `teams`, `team_spaces`, `team_members`), including:
    * `role` column in `team_members` (`'leader' | 'member'`).
    * `is_verified` (boolean, default `false`) column in `user_skills`.
  * Create a public **`avatars` Storage Bucket** with proper RLS policies for uploading and viewing profile avatars.
  * Create a **PostgreSQL Trigger** on `endorsements` that automatically sets `is_verified = true` in `user_skills` once a skill reaches 5 or more endorsements.
  * Handle **Team Leader Account Deletion** safely via database constraints/triggers (`ON DELETE SET NULL` on `teams.owner_id` + automatic promotion of the earliest joined `member` to `leader` so no team is orphaned).
* Create **`seed.sql`** containing realistic dummy data (10 diverse participants with offered/needed skills and interests, categorized skills, and 2 sample teams) for immediate testing across all phases.

### Acceptance Criteria
1. `npm run build` succeeds with zero TypeScript or dependency errors.
2. The official logo from `reference/` renders crisply in the Navbar, with **zero duplicate links/buttons** leading to the same route on the same screen.
3. The `avatars` bucket, verification trigger, and `seed.sql` execute cleanly in Supabase without errors.

### Verification & Testing
* Run `seed.sql` in Supabase SQL Editor and verify all 10 sample profiles and teams populate correctly.
* Insert 5 test endorsements via SQL and verify that `is_verified` automatically flips to `true` via the database trigger.

---

## Phase 2: Authentication & Smart Talent Profile (Full CRUD)
### Objectives & Deliverables
* Implement user registration and login via **Supabase Auth** (Email/Password and OAuth) with protected routes.
* Build the **Smart Talent Profile** management system (Create, Read, Update, Delete):
  * Avatar upload directly to the Supabase `avatars` storage bucket.
  * Fields for full name, specialty/role, short bio, and social/portfolio links.
  * Dual skill tagging: **"Skills I Offer"** and **"Skills I Need"**, each with proficiency levels (*Beginner, Intermediate, Expert*).
  * **Interests** tagging and **Availability Status** selector (🟢 *Available for a team*, 🟡 *Open for quick help*, 🔴 *Busy*).

### Acceptance Criteria
1. Users can register, upload an avatar, and create, edit, or delete their profile seamlessly.
2. Row Level Security (RLS) strictly prevents any user from modifying or deleting another user's profile.
3. Profile cards render cleanly matching `Design.md` tokens, displaying availability badges and skill proficiency indicators.

### Verification & Testing
* Register Account A, upload an avatar, add offered/needed skills, then log in as Account B and attempt to mutate Account A's profile to confirm RLS blocks unauthorized edits.

---

## Phase 3: Discovery, Instant Search & Live Team Pulse
### Objectives & Deliverables
* Build the main talent discovery page in **Cards Grid View** with sleek `Loading Skeletons` and helpful `Empty States`.
* Implement **Instant Search** filtering in real time by name, specialty, skill, or interest.
* Implement **Multi-Filter** controls (by specialty, skill category, proficiency level, and availability status) paired with a **Live Participant Counter**.
* Build the collapsible **Live Team Pulse Dashboard** top bar displaying: Top 5 most abundant skills, rare skills, and the percentage of members currently available for collaboration.

### Acceptance Criteria
1. Search and multi-filtering execute instantaneously (<100ms client-side) without page reloads, updating the participant counter dynamically.
2. The Live Team Pulse bar accurately aggregates metrics from real Supabase data (`seed.sql` + live users).

### Verification & Testing
* Apply 3 simultaneous filters (e.g., Specialty + Proficiency + Available status) and verify the filtered cards and counter match the underlying database records.

---

## Phase 4: Peer Endorsements, Complementary Matchmaking & Shareable Cards
### Objectives & Deliverables
* Build the **Peer Endorsements** UI: interactive endorsement button (✨) next to each skill with a live counter, highlighting verified skills (`is_verified = true`) with a distinct gold badge.
* Implement **Complementary Matchmaking** using the deterministic scoring formula:
  * `Match Score (%) = min(100, round(((Matched Needed Skills + 0.5 * Shared Interests) / Total Needed Skills) * 100))` (prioritizing members with 🟢 or 🟡 availability).
  * Add a **"Suggest Complementary Partners"** button that sorts members from highest to lowest Match Score.
* Build **Instant Shareable Talent Cards**: copy a direct URL opening the profile modal, and download the card as a **high-resolution PNG** via `html-to-image` featuring SkillMap branding and a profile QR code via `qrcode.react`.

### Acceptance Criteria
1. Users cannot endorse their own skills or submit duplicate endorsements; verified gold badges appear automatically at 5 endorsements.
2. Match Scores calculate accurately according to the formula and sort partners properly.
3. Downloaded PNG cards render cleanly at high resolution with intact Arabic/English typography and a scannable QR code.

### Verification & Testing
* Test the matchmaking formula between two seeded users with complementary skills and verify the exact percentage output.
* Download a card PNG and scan its QR code with a mobile device to confirm it opens the direct profile view.

---

## Phase 5: Team Formation & Visual Micro-Spaces (Bento Style)
### Objectives & Deliverables
* Build **Team Creation & Member Discovery**: create a team and invite members via **Direct Name Search** or **Smart Skill-Gap Suggestions**.
* Design and build **Visual Micro-Spaces (Bento Grid / Visual Pods)** inside the team workspace (`Design`, `Dev`, `Plan` + custom spaces) with a clean, tactile, minimalist layout displaying: assigned member avatars, shared workspace links (Figma, GitHub, Docs), and a visual staffing/completion indicator.
* Verify **Leader Deletion Continuity** (automatic leadership transfer to the next senior member if the leader deletes their account).

### Acceptance Criteria
1. Micro-spaces follow a sleek Bento Grid design with zero visual clutter or redundant borders.
2. Team leaders can invite members, assign accepted members to specific spaces, and manage shared links effortlessly.
3. Deleting a team leader's account preserves the team and promotes the next member to `leader`.

### Verification & Testing
* Create a team, invite two users, accept invitations, assign them to `Design` and `Dev` spaces with links, then test leader account deletion to verify seamless leadership handover.

---

## Phase 6: Interactive Visual Talent Map
### Objectives & Deliverables
* Build the secondary discovery view: **Interactive Visual Talent Map** powered by `@xyflow/react`.
* Render participants as sleek **Custom Nodes** (avatar, name, availability badge) connected by interactive edges representing **Shared Skills** or **Shared Interests**, with toggleable edge filters (Skills only / Interests only / All).
* Clicking any member node opens their full profile card in a quick-view Drawer/Modal.

### Acceptance Criteria
1. Instant, smooth toggling between "Cards Grid View" and "Interactive Talent Map View".
2. Fluid pan, zoom, and node interaction on both desktop and mobile viewports with proper RTL/LTR text rendering inside nodes.

### Verification & Testing
* Switch to the Talent Map view with `seed.sql` data (10+ nodes), test pan/zoom, toggle relationship edge filters, and click a node to verify the profile modal opens.

---

## Phase 7: Leadership Command Center & Final Polish
### Objectives & Deliverables
* Build the **Leadership & Cohort Command Center** for organizers and team leads:
  * **Team Balance Monitor:** Visual health status per team (🟢 *Balanced*, 🟡 *Missing key role*, 🔴 *Unassigned members*).
  * **One-Click Smart Assignment:** Suggests unassigned participants to fill missing roles in incomplete teams.
  * **Data Export & Import:** One-click export of talent maps and team rosters in **CSV/Excel** (`papaparse` with UTF-8 BOM for Arabic) and **PDF** (`@react-pdf/renderer` with embedded Arabic font to prevent disconnected glyphs), plus **JSON** import/export support.
* Conduct a full audit of performance, mobile responsiveness, and every item in the `CLAUDE.md` Pre-Flight Checklist.

### Acceptance Criteria
1. Exported CSV, PDF, and JSON files render Arabic and English text cleanly without corrupted characters or disconnected Arabic letters.
2. Team balance indicators and one-click smart assignment work accurately across all teams.
3. All `CLAUDE.md` checklist items pass and final `npm run build` completes with zero errors.

### Verification & Testing
* Export PDF, CSV, and JSON files and inspect them externally to confirm flawless Arabic typography and table formatting.
* Perform an end-to-end walkthrough across mobile and desktop viewports to confirm zero broken links, duplicate buttons, or console errors.
*