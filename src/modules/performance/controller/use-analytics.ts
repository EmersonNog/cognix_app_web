"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchAnalytics } from "@/src/modules/performance/model/analytics-api";
import type { AnalyticsData, AnalyticsMonth, AnalyticsPeriod } from "@/src/modules/performance/model/analytics-types";

export type PerformanceTab = "summary" | "subjects" | "habits";

const REFRESH_ERROR_MS = 4000;

/**
 * State of the "Análise" screen (the app's _PerformanceScreenState): period,
 * calendar month and tab, loaded from `/users/analytics`. The latest request
 * wins, so a slow answer for an old period never overwrites the new one.
 */
export function useAnalytics() {
  const [period, setPeriod] = useState<AnalyticsPeriod>("7");
  /** Calendar month asked for; null lets the API pick the current one. */
  const [month, setMonth] = useState<AnalyticsMonth | null>(null);
  const [tab, setTab] = useState<PerformanceTab>("summary");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  /** Shown like the app's snackbar when a reload fails over loaded data. */
  const [refreshFailed, setRefreshFailed] = useState(false);
  /** Day the calendar and the locked preview count as today; refreshed on every answer. */
  const [today, setToday] = useState(() => new Date());
  const requestId = useRef(0);
  const shown = useRef<AnalyticsData | null>(null);
  const refreshTimer = useRef<number | undefined>(undefined);

  /** Fetches and applies the answer; state changes only when it arrives. */
  function request(nextPeriod: AnalyticsPeriod, nextMonth: AnalyticsMonth | null) {
    const id = ++requestId.current;
    fetchAnalytics(nextPeriod, nextMonth).then(
      (result) => {
        if (id !== requestId.current) return;
        shown.current = result;
        setData(result);
        setError(null);
        setLoading(false);
        setToday(new Date());
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        const previous = shown.current;
        setError(err);
        setLoading(false);
        setToday(new Date());
        if (!previous) return;
        // Keep what's on screen consistent with the picker and the calendar.
        setPeriod(previous.period);
        setMonth(previous.calendar.month);
        if (err instanceof ApiError && err.isSubscriptionRequired) return;
        setRefreshFailed(true);
        window.clearTimeout(refreshTimer.current);
        refreshTimer.current = window.setTimeout(() => setRefreshFailed(false), REFRESH_ERROR_MS);
      },
    );
  }

  function load(nextPeriod: AnalyticsPeriod, nextMonth: AnalyticsMonth | null) {
    setLoading(true);
    setRefreshFailed(false);
    request(nextPeriod, nextMonth);
  }

  // The first load starts with `loading` already true.
  const loadInitial = useEffectEvent(() => request("7", null));

  useEffect(() => {
    const requests = requestId;
    const timer = refreshTimer;
    loadInitial();
    // Unmounted: answers still on the way are ignored.
    return () => {
      requests.current++;
      window.clearTimeout(timer.current);
    };
  }, []);

  const locked = data == null && error instanceof ApiError && error.isSubscriptionRequired;

  return {
    data,
    locked,
    loading,
    period,
    month,
    tab,
    today,
    refreshFailed,
    selectTab: setTab,
    selectPeriod(next: AnalyticsPeriod) {
      if (next === period) return;
      setPeriod(next);
      load(next, month);
    },
    selectMonth(next: AnalyticsMonth) {
      setMonth(next);
      load(period, next);
    },
    reload() {
      load(period, month);
    },
  };
}
