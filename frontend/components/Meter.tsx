// The "Safety" / "Deal" bar on the Game screen. value: 0-100. Sits on the category colour.
export default function Meter({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="flex items-baseline justify-between font-bold">
        <span>{label}</span>
        <span className="tabular-nums">{clamped}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-3 bg-black/30"
      >
        <div className="h-full bg-brand transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
