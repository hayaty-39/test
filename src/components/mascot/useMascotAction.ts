"use client";

import { useEffect, useRef } from "react";
import { MASCOT_ACTION_EVENT } from "./mascot.types";

/** Fires a 1-click mascot action; any page listening via useMascotAction handles it. */
export function dispatchMascotAction(action: string) {
  window.dispatchEvent(new CustomEvent<string>(MASCOT_ACTION_EVENT, { detail: action }));
}

/**
 * Binds a host-page callback to a mascot action name, e.g.
 * `useMascotAction("clear-filters", clear)`. VOIDY never touches page state itself.
 */
export function useMascotAction(action: string, callback: () => void) {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });

  useEffect(() => {
    const onAction = (event: Event) => {
      if ((event as CustomEvent<unknown>).detail === action) latest.current();
    };
    window.addEventListener(MASCOT_ACTION_EVENT, onAction);
    return () => window.removeEventListener(MASCOT_ACTION_EVENT, onAction);
  }, [action]);
}
