"use client";

import type { ExplainItem } from "./mascot.types";
import { useMascotExplain } from "./MascotProvider";

/** For server-rendered pages: hands their (already localized) explanation to VOIDY. */
export function MascotExplain({ items }: { items: ExplainItem[] }) {
  useMascotExplain(items);
  return null;
}
