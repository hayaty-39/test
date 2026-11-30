export type Locale = "ar" | "en";

const en = {
  description: "Discover each other’s talents and build balanced teams.",
  home: "SkillMap home",
  switchLanguage: "العربية",
  toggleTheme: "Toggle dark mode",
  eyebrow: "Team talent map",
  headline: "See what your team can do.",
  lead: "Discover each other’s skills, find who can help, and form balanced teams.",
};

export type Dictionary = typeof en;

const ar: Dictionary = {
  description: "اكتشفوا مواهب بعضكم وكوّنوا فرقًا متوازنة.",
  home: "الصفحة الرئيسية لـ SkillMap",
  switchLanguage: "English",
  toggleTheme: "تبديل الوضع الداكن",
  eyebrow: "خريطة مواهب الفريق",
  headline: "اكتشف ما يستطيع فريقك فعله.",
  lead: "تعرّفوا على مهارات بعضكم، واعثروا على من يساعدكم، وكوّنوا فرقًا متوازنة.",
};

export const dictionaries: Record<Locale, Dictionary> = { ar, en };
