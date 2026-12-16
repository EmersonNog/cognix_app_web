"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchWritingThemes } from "@/src/modules/writing/model/writing-api";
import type { WritingThemesData } from "@/src/modules/writing/model/writing-types";

const PAGE_SIZE = 10;

export interface WritingThemesState {
  data: WritingThemesData | null;
  loading: boolean;
  failed: boolean;
  locked: boolean;
  loadingMore: boolean;
  category: string | null;
  searchInput: string;
  activeSearch: string;
  setCategory: (category: string | null) => void;
  setSearchInput: (value: string) => void;
  loadMore: () => Promise<void>;
  reload: () => Promise<void>;
}

/** Theme list with search, category filter and paging, mirroring WritingThemeScreen. */
export function useWritingThemes(): WritingThemesState {
  const [data, setData] = useState<WritingThemesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === activeSearch) return;
    const timer = window.setTimeout(() => {
      setFailed(false);
      setLoading(true);
      setActiveSearch(trimmed);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, activeSearch]);

  useEffect(() => {
    let cancelled = false;
    fetchWritingThemes({ category, search: activeSearch, limit: PAGE_SIZE, offset: 0 })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setLocked(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.isSubscriptionRequired) {
          setLocked(true);
        } else {
          setFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, activeSearch, refreshKey]);

  async function loadMore() {
    if (!data || !data.hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchWritingThemes({
        category,
        search: activeSearch,
        limit: PAGE_SIZE,
        offset: data.items.length,
      });
      setData((current) => {
        if (!current) return next;
        return {
          ...next,
          items: [...current.items, ...next.items],
          monthlyTheme: current.monthlyTheme ?? next.monthlyTheme,
        };
      });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.isSubscriptionRequired) setLocked(true);
    } finally {
      setLoadingMore(false);
    }
  }

  async function reload() {
    setFailed(false);
    setLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function chooseCategory(next: string | null) {
    setFailed(false);
    setLoading(true);
    setCategory(next);
  }

  return {
    data,
    loading,
    failed,
    locked,
    loadingMore,
    category,
    searchInput,
    activeSearch,
    setCategory: chooseCategory,
    setSearchInput,
    loadMore,
    reload,
  };
}
