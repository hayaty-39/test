# Product Requirements Document (PRD) — SkillMap

## 1. Product Overview
* **Project Name:** SkillMap (Team Talent Map)
* **Context:** 2025 Cohort Challenge.
* **Vision:** Build an interactive, fast, and visually captivating web platform that enables team members and cohort participants to discover each other’s talents, form balanced teams, and organize their workspaces with simplicity and elegance.
* **Problem:** Difficulty uncovering hidden skills among participants, forming well-rounded teams, or quickly identifying who can help with a specific challenge.
* **Solution:** A smart visual talent directory combining modern profile cards and an interactive relationship map, powered by complementary matchmaking, peer endorsements, and sleek micro-spaces for teams.

---

## 2. Tech Stack
* **Framework (Frontend & Backend):** Next.js (App Router) + TypeScript.
* **Styling & Animations:** Tailwind CSS + Lucide Icons + Framer Motion (for smooth, delightful micro-interactions on cards and spaces).
* **Database & Auth:** Supabase (PostgreSQL, Supabase Auth, Real-time Subscriptions).
* **Visualizations:** React Flow or D3.js (for the interactive visual talent & relationship map).
* **Deployment:** Vercel.

---

## 3. Core Features

### 3.1 Smart Talent Profile
* **Full CRUD:** Create, edit, and delete personal profiles effortlessly.
* **Card Details:** Full name, avatar, role/specialty, short bio, and social/portfolio links (GitHub, LinkedIn, X, Portfolio).
* **Skills & Proficiency Levels:** Add skills with self-assessed proficiency tags (*Beginner, Intermediate, Expert*).
* **Interests:** Add interest tags (e.g., AI, Product Design, Entrepreneurship) to ensure passion alignment alongside technical skills.
* **Availability Status:** A visual badge indicating current availability:
  * 🟢 *Available to join a team*
  * 🟡 *Open for quick help & mentorship*
  * 🔴 *Currently busy*

### 3.2 Discovery, Search & Filtering
* **Dual View Mode:**
  1. **Cards Grid View:** Clean, scannable, and modern talent cards.
  2. **Interactive Talent Map View:** A visual node/constellation graph connecting members through shared skills and interests for a panoramic overview of the community.
* **Instant Search:** Real-time search by name, specialty, skill, or interest.
* **Advanced Filtering:** Filter participants by specialty, skill category, proficiency level, or availability status.
* **Live Participant Counter:** Displays total registered members and real-time filtered results count.

---

## 4. Approved Competitive Edge Features (The 4 Killer Features)

### 4.1 Complementary Matchmaking
* Users specify **"Skills I Offer"** and **"Skills I Need"** in their profiles.
* Clicking **"Suggest Complementary Partners"** automatically calculates a **Match Score (%)** and ranks available members who possess the exact skills the user is missing.

### 4.2 Peer Endorsements & Verified Badges
* An interactive endorsement button (✨) next to each skill on a member's card allows peers to endorse that skill with one click (limited to one endorsement per user per skill to prevent spam).
* Once a skill reaches **5 endorsements**, it automatically upgrades to a **"Verified Skill"** with a distinct gold badge.

### 4.3 Live Team Pulse Dashboard
* A sleek, collapsible top analytics bar showing real-time community insights:
  * Top 5 most abundant skills in the cohort/team.
  * Rare skills (held by only 1–2 members).
  * Percentage of members currently available for collaboration.

### 4.4 Instant Shareable Talent Card
* A **"Share My Card"** button offering two options: copying a direct modal link to the profile, or **downloading the card as a high-resolution PNG** featuring SkillMap branding and a QR code linking to their profile.

---

## 5. Team Formation & Visual Micro-Spaces

### 5.1 Team Creation & Member Discovery
* Any user can create a new team (Team Name, Project Idea, and Needed Skills).
* **Two ways to add members:** Direct search by name among registered users to send an invite, or one-click invites from the system's smart skill-gap suggestions.

### 5.2 Innovative Visual Micro-Spaces (Bento Style)
* Inside each team page, collaboration is visually organized into **sleek, minimalist micro-spaces (Bento Grid / Visual Pods)** such as:
  * 🎨 **Design Space**
  * 💻 **Dev Space**
  * 📋 **Plan Space**
  * *(With the ability to create custom spaces as needed)*.
* **Space Design & UX:** Each space renders as an interactive, color-coded card with a distinct icon, displaying only:
  1. Avatars of the team members assigned to that space.
  2. Key shared workspace links (e.g., Figma link in Design, GitHub repo in Dev).
  3. A clean visual status indicator showing whether the space is fully staffed or needs support.

### 5.3 Leadership & Cohort Command Center
* A dedicated dashboard for team leads and cohort organizers providing:
  * **Team Balance Monitor:** Visual health status for every team (🟢 *Balanced*, 🟡 *Missing a key role*, 🔴 *Unassigned members*).
  * **One-Click Smart Assignment:** Suggests unassigned participants to fill skill gaps in incomplete teams.
  * **Data Export & Reports:** One-click export of talent maps and team rosters in **CSV/Excel** and **PDF** formats (plus **JSON** import/export support for data portability).

---

## 6. UI/UX Guidelines
* **Clean & Delightful UI:** Modern interface featuring comfortable contrast, rounded cards, and subtle micro-interactions without visual clutter.
* **Bilingual / RTL & LTR Ready:** Seamless support for Arabic (RTL) and English (LTR) technical terms.
* **Dark / Light Mode:** Smooth theme switching persisted per user.
* **Mobile-First Responsive:** Flawless experience across smartphones, tablets, and desktops.

---

## 7. Supabase Database Schema
1. **`profiles`**: `id (uuid)`, `full_name`, `avatar_url`, `role`, `bio`, `availability_status`, `interests (text[])`, `social_links (jsonb)`, `is_organizer (boolean)`, `created_at`.
2. **`skills`**: `id`, `name`, `category` (Dev, Design, Management, Marketing, etc.).
3. **`user_skills`**: `id`, `user_id`, `skill_id`, `skill_type` ('offered' | 'needed'), `proficiency` ('beginner' | 'intermediate' | 'expert').
4. **`endorsements`**: `id`, `endorser_id`, `target_user_id`, `skill_id`, `created_at` *(with a Unique constraint on `(endorser_id, target_user_id, skill_id)`)*.
5. **`teams`**: `id`, `name`, `description`, `owner_id`, `created_at`.
6. **`team_spaces`**: `id`, `team_id`, `title` (Design, Dev, Plan, etc.), `color_theme`, `icon`, `links (jsonb)`.
7. **`team_members`**: `id`, `team_id`, `space_id`, `user_id`, `status` ('invited' | 'accepted').

---

