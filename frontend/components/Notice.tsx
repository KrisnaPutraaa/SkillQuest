// Plain error line used on every screen.
export default function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="border-2 border-ink bg-paper px-4 py-3 text-ink">
      {children}
    </p>
  );
}
