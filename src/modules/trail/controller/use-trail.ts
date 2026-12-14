"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { auth } from "@/src/lib/firebase";
import type { StudyExam } from "@/src/modules/exam/model/exam-types";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { fetchProfileData } from "@/src/modules/profile/model/profile-api";
import { fetchTrail } from "@/src/modules/trail/model/trail-api";
import type { TrailDetail } from "@/src/modules/trail/model/trail-types";

const ENEM_DEFAULT_SLUG = "natureza";
const SINGLE_TRAIL_SLUGS = ["oab", "revalida", "residencia"];

/** OAB, Revalida and Residência have a single trail each; ENEM and Medicina pick an area (app's _singleSlug). */
function singleSlugFor(exam: StudyExam): string | null {
  return exam === "oab" || exam === "revalida" || exam === "residencia" ? exam : null;
}

/** Last area opened, per account (app's scoped `trail_selected_slug`). */
function slugKey(uid: string): string {
  return `trail_selected_slug:${uid}`;
}

function readStoredSlug(uid: string | null): string | null {
  if (!uid) return null;
  try {
    const saved = localStorage.getItem(slugKey(uid));
    // A slug saved while studying for OAB/Revalida/Residência is not an ENEM area.
    return saved && !SINGLE_TRAIL_SLUGS.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

type TrailLoad =
  | { key: string; status: "ready"; trail: TrailDetail }
  | { key: string; status: "locked" }
  | { key: string; status: "error" };

/** Streak and coins of the top bar (from `/users/profile`, like the app's profileFuture). */
interface TopBarStats {
  streakDays: number;
  coins: number;
}

/**
 * State of the Trilha tab (app's _TrailTabState): which trail is shown, its
 * load (ready / locked without a plan / error), the top-bar stats and the
 * area switch, remembered per account for ENEM and Medicina.
 */
export function useTrail() {
  const uid = auth.currentUser?.uid ?? null;
  const examCheck = useStudyExam(uid);
  const [chosenSlug, setChosenSlug] = useState<string | null>(() => readStoredSlug(uid));
  const [reloadKey, setReloadKey] = useState(0);
  const [load, setLoad] = useState<TrailLoad | null>(null);
  const [stats, setStats] = useState<TopBarStats | null>(null);

  const exam = examCheck ? (examCheck.exam ?? "enem") : null;
  const singleSlug = exam ? singleSlugFor(exam) : null;
  const slug = exam ? (singleSlug ?? chosenSlug ?? ENEM_DEFAULT_SLUG) : null;
  const key = slug ? `${slug}\u0000${reloadKey}` : null;

  useEffect(() => {
    if (!slug || !key) return;
    let cancelled = false;
    fetchTrail(slug).then(
      (trail) => {
        if (!cancelled) setLoad({ key, status: "ready", trail });
      },
      (error: unknown) => {
        if (cancelled) return;
        setLoad({ key, status: error instanceof ApiError && error.isSubscriptionRequired ? "locked" : "error" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [slug, key]);

  useEffect(() => {
    let cancelled = false;
    fetchProfileData().then(
      (profile) => {
        if (!cancelled) setStats({ streakDays: profile.currentStreakDays ?? 0, coins: profile.coinsBalance ?? 0 });
      },
      () => {
        if (!cancelled) setStats({ streakDays: 0, coins: 0 });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const current = load && load.key === key ? load : null;

  return {
    slug,
    /** ENEM and Medicina only; null hides the area picker. */
    canPickArea: exam !== null && singleSlug === null,
    loading: current === null,
    trail: current?.status === "ready" ? current.trail : null,
    locked: current?.status === "locked",
    failed: current?.status === "error",
    stats,
    reload() {
      setReloadKey((value) => value + 1);
    },
    selectSlug(next: string) {
      if (next === slug) return;
      if (uid) {
        try {
          localStorage.setItem(slugKey(uid), next);
        } catch {
          /* private mode: the choice lasts for this visit */
        }
      }
      setChosenSlug(next);
    },
  };
}
