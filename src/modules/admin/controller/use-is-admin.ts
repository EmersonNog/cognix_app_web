"use client";

import { useEffect, useState } from "react";
import { auth } from "@/src/lib/firebase";
import { fetchIsAdmin } from "@/src/modules/admin/model/admin-api";

// One check per signed-in account per page load: the menu and the admin
// page share it. The API still checks every admin request on its own.
let cached: { uid: string; promise: Promise<boolean> } | null = null;

function isAdminFor(uid: string): Promise<boolean> {
  if (cached?.uid !== uid) {
    cached = { uid, promise: fetchIsAdmin().catch(() => false) };
  }
  return cached.promise;
}

/** `null` while checking; then whether the signed-in user is an admin. */
export function useIsAdmin(): boolean | null {
  const uid = auth.currentUser?.uid ?? null;
  const [result, setResult] = useState<{ uid: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    isAdminFor(uid).then((isAdmin) => {
      if (!cancelled) setResult({ uid, isAdmin });
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  if (!uid) return false;
  return result?.uid === uid ? result.isAdmin : null;
}
