import type { InterventionLevel } from "./mascot.types";

/** VOIDY carries its own copy so it stays a drop-in module. */
const en = {
  name: "VOIDY",
  open: "Open VOIDY menu",
  close: "Close VOIDY menu",
  drag: "Drag to move",
  modes: "Interventions",
  mode: {
    guided: "Guided",
    discret: "Discreet",
    silencieux: "Silent",
  } satisfies Record<InterventionLevel, string>,
  modeHint: {
    guided: "Spots friction and offers gentle tips.",
    discret: "Only glows; tips wait until you ask.",
    silencieux: "Sleeps in a corner. No movement, no tips.",
  } satisfies Record<InterventionLevel, string>,
  snooze: "Snooze 15 min",
  wake: "Wake up",
  snoozedUntil: (time: string) => `Sleeping until ${time}`,
  comfort: "Comfort reading",
  comfortHint: "Stronger contrast, clear focus, no motion.",
  sos: "SOS: Explain this view",
  soon: "Coming soon",
  shortcuts: "Alt + M opens · Esc closes",
  announce: {
    mode: (label: string) => `VOIDY mode: ${label}`,
    snoozed: "VOIDY is sleeping for 15 minutes",
    awake: "VOIDY is awake",
    comfortOn: "Comfort reading on",
    comfortOff: "Comfort reading off",
  },
};

export type MascotStrings = typeof en;

const ar: MascotStrings = {
  name: "VOIDY",
  open: "فتح قائمة VOIDY",
  close: "إغلاق قائمة VOIDY",
  drag: "اسحب للتحريك",
  modes: "مستوى التدخّل",
  mode: { guided: "موجِّه", discret: "متحفّظ", silencieux: "صامت" },
  modeHint: {
    guided: "يلاحظ مواضع التعثّر ويقترح نصائح لطيفة.",
    discret: "يتوهّج فقط، والنصائح تنتظر طلبك.",
    silencieux: "ينام في الزاوية. لا حركة ولا نصائح.",
  },
  snooze: "غفوة 15 دقيقة",
  wake: "أيقظه",
  snoozedUntil: (time: string) => `نائم حتى ${time}`,
  comfort: "القراءة المريحة",
  comfortHint: "تباين أقوى، تركيز واضح، بلا حركة.",
  sos: "النجدة: اشرح هذه الصفحة",
  soon: "قريبًا",
  shortcuts: "للفتح ⁦Alt + M⁩ · للإغلاق ⁦Esc⁩",
  announce: {
    mode: (label: string) => `وضع VOIDY: ${label}`,
    snoozed: "VOIDY نائم لمدة 15 دقيقة",
    awake: "VOIDY مستيقظ",
    comfortOn: "تم تفعيل القراءة المريحة",
    comfortOff: "تم إيقاف القراءة المريحة",
  },
};

export const MASCOT_STRINGS: Record<"ar" | "en", MascotStrings> = { ar, en };
