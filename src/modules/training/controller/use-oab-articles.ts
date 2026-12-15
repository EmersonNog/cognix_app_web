"use client";

import { useEffect, useState } from "react";
import { fetchOabArticles } from "@/src/modules/training/model/training-api";
import type { OabArticle } from "@/src/modules/training/model/training-types";

/** "Artigos mais cobrados" of an OAB matéria; empty while loading, on failure or while unreviewed. */
export function useOabArticles(subcategory: string, enabled: boolean): OabArticle[] {
  const [loaded, setLoaded] = useState<{ subcategory: string; items: OabArticle[] } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetchOabArticles(subcategory)
      .catch(() => [])
      .then((items) => {
        if (!cancelled) setLoaded({ subcategory, items });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, subcategory]);

  return enabled && loaded?.subcategory === subcategory ? loaded.items : [];
}
