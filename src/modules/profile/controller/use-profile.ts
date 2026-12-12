"use client";

import { useEffect, useState } from "react";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";
import { fetchProfileData, selectAvatar } from "@/src/modules/profile/model/profile-api";
import { ApiError } from "@/src/lib/api-client";

export class AvatarSelectError extends Error {
  constructor(public readonly missingCoins: number) {
    super("avatar_select_refused");
  }
}

export function useProfile() {
  const [data, setData] = useState<ProfileScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const [equipping, setEquipping] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchProfileData()
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isSubscriptionRequired) {
          setLocked(true);
        } else {
          setError((err as Error).message ?? "Erro.");
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Applies the economy returned by the API (balance, owned list, equipped seed, store with
  // "affordable" flags), so the header, the store balance and the tiles update together.
  // Throws AvatarSelectError when the purchase is refused (e.g. not enough coins).
  async function equipAvatar(seed: string) {
    if (!data) return;
    setEquipping(seed);
    try {
      const result = await selectAvatar(seed);
      if (result.economy.avatarStore.length > 0) {
        setData((prev) => (prev ? { ...prev, ...result.economy } : prev));
      }
      if (result.status !== "ok") throw new AvatarSelectError(result.missingCoins);
    } finally {
      setEquipping("");
    }
  }

  return { data, loading, locked, error, equipping, equipAvatar };
}
