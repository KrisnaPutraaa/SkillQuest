import { Suspense } from "react";
import DomainView from "./DomainView";

// Screen 2: Domain detail (shows all categories inside a domain)
export default function Page() {
  return (
    <Suspense fallback={<p className="wrap py-10 text-ink-muted">Loading domain…</p>}>
      <DomainView />
    </Suspense>
  );
}
