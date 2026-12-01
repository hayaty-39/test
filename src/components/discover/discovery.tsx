"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { reportMascotResults } from "@/components/mascot/useBehavioralRadar";
import { useMascotExplain } from "@/components/mascot/MascotProvider";
import { useMascotAction } from "@/components/mascot/useMascotAction";
import { buttonClass } from "@/components/ui/styles";
import { dictionaries, type Locale } from "@/i18n/dictionaries";
import { applyFilters, indexMembers, isFiltering, specialties } from "@/lib/discover/filter";
import { computePulse } from "@/lib/discover/pulse";
import { EMPTY_FILTERS, type Filters, type Member } from "@/lib/discover/types";
import { FilterBar } from "./filter-bar";
import { LiveRefresh } from "./live-refresh";
import { MemberCard } from "./member-card";
import { PulseBar } from "./pulse-bar";

type Props = {
  members: Member[];
  categories: string[];
  selfId: string;
  hasProfile: boolean;
  locale: Locale;
};

/** Everything after the first load runs in memory: no request per keystroke or filter. */
export function Discovery({ members, categories, selfId, hasProfile, locale }: Props) {
  // Dictionaries hold formatter functions, which cannot cross from server to client props.
  const { discover: t, profile: tp } = dictionaries[locale];
  const reduced = useReducedMotion();
  const [chosen, setFilters] = useState<Filters>(EMPTY_FILTERS);

  const index = useMemo(() => indexMembers(members), [members]);
  const roles = useMemo(() => specialties(members), [members]);
  const pulse = useMemo(() => computePulse(members), [members]);

  // A live refresh can remove the last holder of the chosen specialty; ignore it then.
  const roleExists = !chosen.role || roles.some((role) => role.value === chosen.role);
  const filters = roleExists ? chosen : { ...chosen, role: "" };
  const shown = useMemo(() => applyFilters(index, filters), [index, filters]);

  const update = useCallback((next: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...next })), []);
  const clear = useCallback(() => setFilters(EMPTY_FILTERS), []);
  const filtering = isFiltering(filters);

  // VOIDY's "Explain this page", from what is on screen right now.
  const te = t.explain;
  const separator = locale === "ar" ? "، " : ", ";
  const activeFilters = [
    filters.query.trim() && te.query(filters.query.trim()),
    filters.role && roles.find((role) => role.value === filters.role)?.label,
    filters.category,
    filters.level && tp.levels[filters.level],
    ...filters.statuses.map((status) => tp.status[status]),
  ].filter(Boolean) as string[];
  const self = members.find((member) => member.id === selfId);
  const top = pulse.topSkills[0];
  useMascotExplain(
    members.length === 0
      ? []
      : [
          filtering
            ? { text: te.filtered(shown.length, members.length, activeFilters.join(separator)), target: '[data-mascot-step="3"]' }
            : { text: te.overview(members.length), target: 'main p[aria-live="polite"]' },
          top
            ? { text: te.pulse(top.name, top.count, pulse.rareSkills.length, pulse.availablePercent), target: '[data-mascot-step="1"]' }
            : { text: te.pulseEmpty, target: '[data-mascot-step="1"]' },
          { text: te.search, target: 'input[type="search"]' },
          self
            ? { text: te.you(self.skills.filter((skill) => skill.skill_type === "offered").length) }
            : { text: te.notYou, target: 'header a[href="/profile"]' },
        ],
  );

  // VOIDY: one-click reset, and result counts for its zero-result loop detector.
  useMascotAction("clear-filters", clear);
  useEffect(() => {
    if (!filtering) return;
    // Settled searches only, so each keystroke of a word does not count as a new attempt.
    const timer = setTimeout(() => reportMascotResults(shown.length), 700);
    return () => clearTimeout(timer);
  }, [chosen, filtering, shown.length]);

  return (
    <main className="mx-auto grid max-w-[1280px] gap-6 px-4 py-8 sm:px-6 md:py-12 lg:px-12">
      <LiveRefresh />
      <header>
        <p className="mb-3 font-mono text-eyebrow uppercase text-ink">{t.eyebrow}</p>
        <h1 className="text-heading font-w450 text-ink">{t.title}</h1>
      </header>

      {members.length === 0 ? (
        <EmptyState title={t.emptyTitle} body={t.emptyBody}>
          {!hasProfile && (
            <Link href="/profile/edit" className={buttonClass.primary}>
              {t.emptyCta}
            </Link>
          )}
        </EmptyState>
      ) : (
        <>
          <div data-mascot-step="1" data-mascot-hint={t.mascot.pulse}>
            <PulseBar pulse={pulse} onPickSkill={(query) => update({ query })} t={t.pulse} tp={tp} />
          </div>

          <div
            data-mascot-zero-hint={t.mascot.zero}
            data-mascot-action="clear-filters"
            data-mascot-action-label={t.mascot.reset}
          >
            <FilterBar
              filters={filters}
              onChange={update}
              onClear={filtering ? clear : null}
              specialties={roles}
              categories={categories}
              counter={t.count(shown.length, members.length)}
              t={t}
              tp={tp}
            />
          </div>

          {shown.length === 0 ? (
            <EmptyState title={t.noMatchTitle} body={t.noMatchBody}>
              <button type="button" onClick={clear} className={buttonClass.ghost}>
                {t.clear}
              </button>
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((member) => (
                  <motion.li
                    key={member.id}
                    layout={!reduced}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={reduced ? { duration: 0 } : { duration: 0.16, ease: [0.2, 0, 0, 1] }}
                  >
                    <MemberCard member={member} isSelf={member.id === selfId} t={t} tp={tp} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}
    </main>
  );
}

function EmptyState({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-card px-6 py-16 text-center shadow-ring">
      <span aria-hidden className="mb-2 text-sm text-ink-muted">
        ▲
      </span>
      <p className="text-base text-ink">{title}</p>
      <p className="max-w-sm text-sm text-ink-body">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
