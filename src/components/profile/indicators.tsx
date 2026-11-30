import { LEVELS, type Level, type Status } from "@/lib/profile/types";

// Full class names so Tailwind can see them.
const DOT: Record<Status, string> = {
  available: "bg-status-available",
  open_to_help: "bg-status-help",
  busy: "bg-status-busy",
};

export function StatusDot({ status }: { status: Status }) {
  return <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT[status]}`} />;
}

export function AvailabilityBadge({ status, label }: { status: Status; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-eyebrow text-ink-body shadow-ring">
      <StatusDot status={status} />
      {label}
    </span>
  );
}

export function LevelBars({ level, label }: { level: Level; label: string }) {
  const filled = LEVELS.indexOf(level) + 1;
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex items-end gap-0.5">
      {LEVELS.map((name, index) => (
        <span
          key={name}
          style={{ height: 4 + index * 3 }}
          className={`w-1 ${index < filled ? "bg-ink" : "bg-line"}`}
        />
      ))}
    </span>
  );
}
