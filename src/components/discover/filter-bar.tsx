"use client";

import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { StatusDot } from "@/components/profile/indicators";
import { inputClass } from "@/components/ui/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Filters } from "@/lib/discover/types";
import { LEVELS, STATUSES, type Level, type Status } from "@/lib/profile/types";

type Option = { value: string; label: string };

type Props = {
  filters: Filters;
  onChange: (next: Partial<Filters>) => void;
  onClear: (() => void) | null;
  specialties: Option[];
  categories: string[];
  counter: string;
  t: Dictionary["discover"];
  tp: Dictionary["profile"];
};

export function FilterBar({ filters, onChange, onClear, specialties, categories, counter, t, tp }: Props) {
  const toggleStatus = (status: Status) =>
    onChange({
      statuses: filters.statuses.includes(status)
        ? filters.statuses.filter((item) => item !== status)
        : [...filters.statuses, status],
    });

  return (
    <div className="grid gap-3">
      <label className="relative block">
        <span className="sr-only">{t.searchLabel}</span>
        <Search aria-hidden size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-ink-muted" />
        <input
          type="search"
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
          onKeyDown={(event) => event.key === "Escape" && onChange({ query: "" })}
          placeholder={t.search}
          autoComplete="off"
          enterKeyHint="search"
          data-mascot-step="2"
          data-mascot-hint={t.mascot.search}
          className={`${inputClass} h-11 ps-9`}
        />
      </label>

      <div
        role="group"
        aria-label={t.filters}
        data-mascot-step="3"
        data-mascot-hint={t.mascot.filters}
        className="flex flex-wrap items-center gap-2"
      >
        <Select
          label={t.specialty}
          value={filters.role}
          onChange={(role) => onChange({ role })}
          placeholder={t.anySpecialty}
          options={specialties}
        />
        <Select
          label={t.category}
          value={filters.category}
          onChange={(category) => onChange({ category })}
          placeholder={t.anyCategory}
          options={categories.map((value) => ({ value, label: value }))}
        />
        <Select
          label={t.level}
          value={filters.level}
          onChange={(level) => onChange({ level: level as Level | "" })}
          placeholder={t.anyLevel}
          options={LEVELS.map((value) => ({ value, label: tp.levels[value] }))}
        />

        <div role="group" aria-label={t.availability} className="flex flex-wrap gap-1">
          {STATUSES.map((status) => {
            const on = filters.statuses.includes(status);
            return (
              <button
                key={status}
                type="button"
                aria-pressed={on}
                onClick={() => toggleStatus(status)}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-caption transition-colors ${
                  on ? "bg-ink text-canvas" : "text-ink-body shadow-ring hover:text-ink"
                }`}
              >
                <StatusDot status={status} />
                {tp.status[status]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-9 items-center justify-between gap-3">
        <p aria-live="polite" className="font-mono text-eyebrow uppercase text-ink">
          {counter}
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-button px-2 text-caption text-ink-body hover:text-ink"
          >
            <X aria-hidden size={14} />
            {t.clear}
          </button>
        )}
      </div>
    </div>
  );
}

type SelectProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: Option[];
};

function Select({ label, value, onChange, placeholder, options }: SelectProps): ReactNode {
  return (
    <label className="min-w-0 flex-1 basis-40 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${inputClass} h-9 cursor-pointer pe-8 ${value ? "text-ink" : "text-ink-body"}`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
