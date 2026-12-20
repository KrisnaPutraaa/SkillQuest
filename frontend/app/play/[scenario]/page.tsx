import { Suspense } from "react";
import GameView from "./GameView";

// Screen 3: Game (mission | chat | playbook)
export default function Page() {
  return (
    <Suspense fallback={<p className="text-gray-400">Loading…</p>}>
      <GameView />
    </Suspense>
  );
}
