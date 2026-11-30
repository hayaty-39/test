"use client";

import { Moon, Sun } from "lucide-react";
import { parseTheme, savePreference, THEME_COOKIE } from "@/lib/preferences";

function toggleTheme() {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const next = (parseTheme(root.dataset.theme) ?? system) === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  savePreference(THEME_COOKIE, next);
}

export function ThemeToggle({ label }: { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className="grid size-9 cursor-pointer place-items-center rounded-button text-ink-body shadow-ring transition-colors hover:text-ink"
    >
      <Moon aria-hidden size={16} className="dark:hidden" />
      <Sun aria-hidden size={16} className="hidden dark:block" />
    </button>
  );
}
