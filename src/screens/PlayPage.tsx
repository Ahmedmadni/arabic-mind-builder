import { Suspense } from "react";
import { Navigate, useParams } from "@tanstack/react-router";

import { getExercise } from "../lib/exercises";
import { GAME_COMPONENTS } from "../lib/gameRegistry";

function GameLoading() {
  return (
    <div className="min-h-dvh bg-paper">
      <main className="page-x page-bottom-safe mx-auto flex min-h-dvh max-w-md items-center justify-center">
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-32 w-full flex-col items-center justify-center gap-3 rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center shadow-card"
        >
          <span
            aria-hidden="true"
            className="size-9 rounded-full border-2 border-teal-500/20 border-t-teal-500 motion-safe:animate-spin"
          />
          <p className="text-sm font-semibold text-ink-soft">جاري تجهيز التمرين…</p>
        </div>
      </main>
    </div>
  );
}

export function PlayPage() {
  const { id } = useParams({ from: "/play/$id" });
  const exercise = getExercise(id);

  if (!exercise) return <Navigate to="/" replace />;

  const GameComponent = GAME_COMPONENTS[exercise.id];
  return (
    <Suspense fallback={<GameLoading />}>
      <GameComponent />
    </Suspense>
  );
}
