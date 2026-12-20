import { Suspense } from "react";
import ResultView from "./ResultView";

// Screen 4: Result (score, used vs missed, tips, Retry / Next level)
export default function Page() {
  return (
    <Suspense fallback={<p className="text-gray-400">Loading…</p>}>
      <ResultView />
    </Suspense>
  );
}
