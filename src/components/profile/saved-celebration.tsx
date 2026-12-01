"use client";

import { useEffect } from "react";
import { triggerMascotCelebrate } from "@/components/mascot/MascotProvider";

/** Runs once after a confirmed Supabase save, then drops the flag so a reload stays quiet. */
export function SavedCelebration() {
  useEffect(() => {
    // Next tick: on a full page load, VOIDY's listener (a parent effect) attaches after this one.
    const timer = setTimeout(triggerMascotCelebrate, 0);
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
