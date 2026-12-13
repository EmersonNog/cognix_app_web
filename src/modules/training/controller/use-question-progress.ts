"use client";

import { useEffect, useState } from "react";
import { fetchQuestionProgress } from "@/src/modules/training/model/training-api";
import type { QuestionProgress } from "@/src/modules/training/model/training-types";

/**
 * Live `GET /questions/progress` of a subcategory (narrowed to `temas`), read
 * once per subject. `progress` is null while loading or when the call failed.
 */
export function useQuestionProgress(discipline: string, subcategory: string, temas: string[], enabled: boolean) {
  const temasKey = temas.join("\n");
  const requestKey = `${discipline}\u0000${subcategory}\u0000${temasKey}`;
  const [loaded, setLoaded] = useState<{ key: string; progress: QuestionProgress | null } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetchQuestionProgress(discipline, subcategory, temasKey ? temasKey.split("\n") : [])
      .then(
        (progress) => progress,
        () => null,
      )
      .then((progress) => {
        if (!cancelled) setLoaded({ key: requestKey, progress });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, discipline, subcategory, temasKey, requestKey]);

  const current = loaded?.key === requestKey ? loaded : null;
  return { loading: enabled && current === null, progress: current?.progress ?? null };
}
