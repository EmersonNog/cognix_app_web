"use client";

import { useEffect, useState } from "react";
import type { SubcategoryItem } from "@/src/modules/training/model/training-types";
import { fetchSubcategories, fetchDisciplines } from "@/src/modules/training/model/training-api";
import { ApiError } from "@/src/lib/api-client";

/** Areas (disciplines) and their subjects with question totals; `reload` after the vestibulares switch. */
export function useTrainingAreas() {
  const [subcategories, setSubcategories] = useState<SubcategoryItem[]>([]);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  /** True until the first load settles; reloads keep the previous data on screen. */
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchDisciplines()
      .then(async (disciplineList) => {
        const results = await Promise.all(disciplineList.map((d) => fetchSubcategories(d)));
        if (cancelled) return;
        setDisciplines(disciplineList);
        setSubcategories(results.flat());
        setFailed(false);
        setLocked(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isSubscriptionRequired) setLocked(true);
        else setFailed(true);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setInitialLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  /** Subjects of one area, filtered by the search box. */
  function subjectsOf(discipline: string): SubcategoryItem[] {
    const query = search.trim().toLowerCase();
    return subcategories.filter(
      (s) => s.discipline === discipline && (!query || s.name.toLowerCase().includes(query)),
    );
  }

  /** Every question of an area, regardless of the search. */
  function areaTotal(discipline: string): number {
    return subcategories.filter((s) => s.discipline === discipline).reduce((sum, s) => sum + s.total, 0);
  }

  return {
    disciplines,
    subcategories,
    subjectsOf,
    areaTotal,
    search,
    setSearch,
    initialLoading,
    loading,
    locked,
    failed,
    reload,
  };
}
