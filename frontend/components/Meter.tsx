// The "Safety" / "Deal" bar on the Game screen. value: 0-100.
export default function Meter({ label, value }: { label: string; value: number }) {
  const color = value >= 60 ? "bg-green-500" : value >= 30 ? "bg-yellow-400" : "bg-red-500";
  return (
    <div>
      <div className="flex justify-between text-sm font-semibold">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-1 h-3 w-full rounded-full bg-gray-200">
        <div className={`h-3 rounded-full transition-all ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
