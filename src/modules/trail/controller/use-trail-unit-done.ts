"use client";

import { useEffect, useState } from "react";
import { fetchTrail } from "@/src/modules/trail/model/trail-api";

/**
 * Whether a trail unit is finished, read fresh from `GET /trails/{slug}` after
 * a round (app's _TrailActionsState). A failed call counts as not finished.
 */
export function useTrailUnitDone(slug: string, unitId: string) {
  const key = `${slug}\u0000${unitId}`;
  const [answer, setAnswer] = useState<{ key: string; unitDone: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTrail(slug).then(
      (trail) => {
        if (cancelled) return;
        const unit = trail.items.find((item) => item.type === "unit" && item.id === unitId);
        setAnswer({ key, unitDone: unit?.state === "done" });
      },
      () => {
        if (!cancelled) setAnswer({ key, unitDone: false });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, slug, unitId]);

  const current = answer?.key === key ? answer : null;
  return { loading: current === null, unitDone: current?.unitDone ?? false };
}
