"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useState, type ReactNode } from "react";
import { StatusDot } from "@/components/profile/indicators";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Pulse } from "@/lib/discover/pulse";
import { STATUSES, type Status } from "@/lib/profile/types";

const STORAGE_KEY = "skillmap-pulse-open";

const BAR: Record<Status, string> = {
  available: "bg-status-available",
  open_to_help: "bg-status-help",
  busy: "bg-status-busy",
};

type Props = {
  pulse: Pulse;
  onPickSkill: (name: string) => void;
  t: Dictionary["discover"]["pulse"];
  tp: Dictionary["profile"];
};

export function PulseBar({ pulse, onPickSkill, t, tp }: Props) {
  const [open, setOpen] = useState(true);
  const reduced = useReducedMotion();
  const panelId = useId();

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "0") setOpen(false);
    } catch {
      // Storage can be blocked; the bar simply starts open.
    }
  }, []);

  const toggle = () => {
    setOpen((value) => {
      try {
        localStorage.setItem(STORAGE_KEY, value ? "0" : "1");
      } catch {}
      return !value;
    });
  };

  const maxCount = pulse.topSkills[0]?.count ?? 1;

  return (
    <section className="rounded-card bg-surface shadow-card">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          className="flex w-full cursor-pointer items-center gap-3 rounded-card px-4 py-3 text-start"
        >
          <span className="font-mono text-eyebrow uppercase text-ink">{t.title}</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-eyebrow uppercase text-ink-muted">
            <span className="relative flex size-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
              <span className="relative size-1.5 rounded-full bg-success" />
            </span>
            {t.live}
          </span>
          {!open && (
            <span className="ms-auto hidden font-mono text-eyebrow text-ink-body sm:inline">
              {pulse.availablePercent}% · {t.ready}
            </span>
          )}
          <span className={open ? "ms-auto" : "ms-auto sm:ms-0"}>
            <span className="sr-only">{open ? t.hide : t.show}</span>
            <motion.span
              aria-hidden
              animate={{ rotate: open ? 0 : 180 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 24 }}
              className="block text-[10px] leading-none text-ink"
            >
              ▲
            </motion.span>
          </span>
        </button>
      </h2>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-px overflow-hidden rounded-b-card border-t border-line bg-line md:grid-cols-[1.3fr_1fr_0.9fr]">
              <Tile label={t.top}>
                {pulse.topSkills.length === 0 ? (
                  <p className="text-caption text-ink-muted">{t.noSkills}</p>
                ) : (
                  <ol className="grid gap-2">
                    {pulse.topSkills.map((skill) => (
                      <li key={skill.skill_id}>
                        <button
                          type="button"
                          onClick={() => onPickSkill(skill.name)}
                          title={t.filterBy(skill.name)}
                          className="group grid w-full cursor-pointer grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3 text-start"
                        >
                          <bdi className="truncate text-sm text-ink group-hover:underline">{skill.name}</bdi>
                          <span className="h-1.5 overflow-hidden rounded-full bg-line">
                            <motion.span
                              className="block h-full rounded-full bg-ink"
                              initial={false}
                              animate={{ width: `${(skill.count / maxCount) * 100}%` }}
                              transition={reduced ? { duration: 0 } : { duration: 0.4 }}
                            />
                          </span>
                          <span className="font-mono text-eyebrow text-ink-muted tabular-nums">{skill.count}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </Tile>

              <Tile label={t.rare} hint={t.rareHint}>
                {pulse.rareSkills.length === 0 ? (
                  <p className="text-caption text-ink-muted">{t.noRare}</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {pulse.rareSkills.slice(0, 10).map((skill) => (
                      <li key={skill.skill_id}>
                        <button
                          type="button"
                          onClick={() => onPickSkill(skill.name)}
                          title={`${t.filterBy(skill.name)} · ${t.people(skill.count)}`}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption text-ink-body shadow-ring hover:text-ink"
                        >
                          <bdi>{skill.name}</bdi>
                          <span className="font-mono text-eyebrow text-ink-muted">{skill.count}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Tile>

              <Tile label={t.ready} hint={t.readyHint}>
                <p className="text-heading font-w450 text-ink tabular-nums">{pulse.availablePercent}%</p>
                <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-line">
                  {STATUSES.map((status) =>
                    pulse.statusCounts[status] ? (
                      <motion.span
                        key={status}
                        className={BAR[status]}
                        initial={false}
                        animate={{ width: `${(pulse.statusCounts[status] / pulse.total) * 100}%` }}
                        transition={reduced ? { duration: 0 } : { duration: 0.4 }}
                      />
                    ) : null,
                  )}
                </div>
                <ul className="mt-3 grid gap-1">
                  {STATUSES.map((status) => (
                    <li key={status} className="flex items-center gap-2 text-caption text-ink-body">
                      <StatusDot status={status} />
                      <span className="flex-1 truncate">{tp.status[status]}</span>
                      <span className="font-mono text-eyebrow text-ink-muted tabular-nums">
                        {pulse.statusCounts[status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </Tile>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Tile({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="bg-surface p-4">
      <h3 className="font-mono text-eyebrow uppercase text-ink-body">{label}</h3>
      {hint && <p className="text-caption text-ink-muted">{hint}</p>}
      <div className="mt-3">{children}</div>
    </div>
  );
}
