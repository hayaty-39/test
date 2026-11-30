const button =
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button px-4 text-sm transition-opacity disabled:cursor-default disabled:opacity-50";

export const buttonClass = {
  primary: `${button} bg-ink text-canvas hover:opacity-85`,
  ghost: `${button} text-ink-body shadow-ring hover:text-ink`,
  danger: `${button} text-danger shadow-ring hover:opacity-80`,
};

export const inputClass =
  "h-10 w-full rounded-button bg-surface px-3 text-sm text-ink shadow-ring placeholder:text-ink-muted";

export const textareaClass = `${inputClass} h-auto min-h-28 py-2 leading-normal`;
