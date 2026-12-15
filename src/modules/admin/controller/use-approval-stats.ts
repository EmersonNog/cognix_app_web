"use client";

import { useEffect, useState } from "react";
import { fetchApprovalStats, type ApprovalStat } from "@/src/modules/admin/model/admin-api";

/** `GET /admin/approval-stats`: undefined while loading, null when it failed. */
export function useApprovalStats(): ApprovalStat[] | null | undefined {
  const [stats, setStats] = useState<ApprovalStat[] | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetchApprovalStats().then(
      (items) => {
        if (!cancelled) setStats(items);
      },
      () => {
        if (!cancelled) setStats(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return stats;
}
