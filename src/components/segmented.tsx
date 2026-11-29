"use client";

/** Pill-style single-choice control (min 36px touch height). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-border bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`min-h-9 rounded-full px-3 text-xs font-medium transition-colors ${
            o.value === value ? "bg-foreground text-background" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
