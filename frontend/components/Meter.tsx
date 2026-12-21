// The "Safety" / "Deal" bar on the Game screen. value: 0-100.
export default function Meter({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const barColor =
    clamped >= 60 ? "bg-primary" : clamped >= 30 ? "bg-accent-fill" : "bg-danger-fill";
  const textColor =
    clamped >= 60 ? "text-primary" : clamped >= 30 ? "text-accent" : "text-danger";

  return (
    <div className="rounded-xl border border-line bg-surface-muted/60 p-3.5">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide">
        <span className="text-ink-subtle">{label}</span>
        <span className={`font-mono text-sm font-bold tabular-nums ${textColor}`}>{clamped}/100</span>
      </div>
      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
