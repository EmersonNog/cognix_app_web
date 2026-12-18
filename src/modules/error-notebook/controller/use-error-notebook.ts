"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchErrorNotebook } from "@/src/modules/error-notebook/model/error-notebook-api";
import type {
  ErrorNotebookFilter,
  ErrorNotebookGroup,
  ErrorNotebookItem,
} from "@/src/modules/error-notebook/model/error-notebook-types";

interface NotebookList {
  items: ErrorNotebookItem[];
  page: number;
  total: number;
}

/**
 * State of the Caderno de erros list: the first page under the filter, then
 * "Carregar mais" appends the next one. Changing the filter starts over; the
 * latest request wins, so a slow answer for an old filter never shows up.
 */
export function useErrorNotebook(initialFilter: ErrorNotebookFilter | null) {
  const [filter, setFilter] = useState(initialFilter);
  const [list, setList] = useState<NotebookList | null>(null);
  // The whole notebook's matérias (filter ignored): the chips stay while another filter loads.
  const [groups, setGroups] = useState<ErrorNotebookGroup[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const requestId = useRef(0);

  const load = useCallback((current: ErrorNotebookFilter | null) => {
    const id = ++requestId.current;
    fetchErrorNotebook(current, 1).then(
      (page) => {
        if (id !== requestId.current) return;
        setList({ items: page.items, page: page.page, total: page.total });
        setGroups(page.groups);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        setError(err);
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    const requests = requestId;
    load(filter);
    // Unmounted or filter changed: answers still on the way are ignored.
    return () => {
      requests.current++;
    };
  }, [filter, load]);

  function loadMore() {
    if (!list || loadingMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    setMoreFailed(false);
    fetchErrorNotebook(filter, list.page + 1).then(
      (page) => {
        if (id !== requestId.current) return;
        setList((current) => {
          if (!current) return current;
          // A question marked meanwhile shifts the pages: never list one twice.
          const seen = new Set(current.items.map((item) => item.questionId));
          return {
            items: [...current.items, ...page.items.filter((item) => !seen.has(item.questionId))],
            page: page.page,
            total: page.total,
          };
        });
        setGroups(page.groups);
        setLoadingMore(false);
      },
      () => {
        if (id !== requestId.current) return;
        setMoreFailed(true);
        setLoadingMore(false);
      },
    );
  }

  return {
    filter,
    items: list?.items ?? [],
    total: list?.total ?? 0,
    groups,
    loading,
    loadingMore,
    moreFailed,
    hasMore: list !== null && list.items.length < list.total,
    locked: error instanceof ApiError && error.isSubscriptionRequired,
    failed: error != null && list == null,
    loadMore,
    changeFilter(next: ErrorNotebookFilter | null) {
      setLoading(true);
      setError(null);
      setList(null);
      setLoadingMore(false);
      setFilter(next);
    },
    reload() {
      setLoading(true);
      setError(null);
      load(filter);
    },
  };
}
