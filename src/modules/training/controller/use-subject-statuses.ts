"use client";

import { useEffect, useState } from "react";
import { readLatestSession, subjectStatusFromSnapshot } from "@/src/modules/training/model/session-persistence";
import type { SubjectStatus } from "@/src/modules/training/model/training-types";

/**
 * "Em andamento" / "Concluída" of each subject of an area, from its saved
 * session (one `GET /sessions` per subject plus the local copy; the app also
 * asks `/summaries/progress`, which only adds totals the list already has).
 */
export function useSubjectStatuses(discipline: string | null, subjects: string[]): Record<string, SubjectStatus> {
  const namesKey = subjects.join("\n");
  const requestKey = `${discipline ?? ""}\u0000${namesKey}`;
  const [loaded, setLoaded] = useState<{ key: string; statuses: Record<string, SubjectStatus> } | null>(null);

  useEffect(() => {
    if (!discipline || !namesKey) return;
    let cancelled = false;
    Promise.all(
      namesKey.split("\n").map(async (name) => {
        const status = subjectStatusFromSnapshot(await readLatestSession(discipline, name));
        return [name, status] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setLoaded({ key: requestKey, statuses: Object.fromEntries(entries) });
    });
    return () => {
      cancelled = true;
    };
  }, [discipline, namesKey, requestKey]);

  return loaded?.key === requestKey ? loaded.statuses : {};
}
