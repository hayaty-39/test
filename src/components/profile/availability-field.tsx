import { FieldGroup } from "@/components/ui/field";
import type { Dictionary } from "@/i18n/dictionaries";
import { STATUSES, type Status } from "@/lib/profile/types";
import { StatusDot } from "./indicators";

type Props = { value: Status; onChange: (status: Status) => void; t: Dictionary["profile"] };

export function AvailabilityField({ value, onChange, t }: Props) {
  return (
    <FieldGroup label={t.availability}>
      <div data-mascot-availability className="grid gap-2 sm:grid-cols-3">
        {STATUSES.map((status) => (
          <label
            key={status}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-button px-3 py-2 text-sm text-ink-body shadow-ring has-checked:bg-surface has-checked:text-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name="availability"
              value={status}
              checked={value === status}
              onChange={() => onChange(status)}
              className="sr-only"
            />
            <StatusDot status={status} />
            {t.status[status]}
          </label>
        ))}
      </div>
    </FieldGroup>
  );
}
