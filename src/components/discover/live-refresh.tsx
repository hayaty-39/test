"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const WATCHED = ["profiles", "user_skills"] as const;

/**
 * Re-fetches the server data when anyone's profile or skills change, so the
 * counter and the pulse stay live. Needs supabase/realtime.sql applied once;
 * without it the page still works and simply updates on the next visit.
 */
export function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A profile save rewrites several skill rows: refresh once per burst.
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 400);
    };

    const channel = supabase.channel("discover-live");
    for (const table of WATCHED) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
    }
    channel.subscribe();

    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
