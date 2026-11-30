import type { LinkKey } from "@/lib/profile/types";

/** Brand names are not translated; the portfolio label comes from the dictionary. */
export const LINK_LABELS: Partial<Record<LinkKey, string>> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
};
