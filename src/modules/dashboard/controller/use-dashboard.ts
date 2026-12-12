"use client";

import { useEffect, useState } from "react";
import type { HomeRecommendationsData } from "@/src/modules/dashboard/model/dashboard-types";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";
import type { StudyPlanData } from "@/src/modules/study-plan/model/study-plan-types";
import { fetchProfile, fetchRecommendations } from "@/src/modules/dashboard/model/dashboard-api";
import { fetchStudyPlan } from "@/src/modules/study-plan/model/study-plan-api";
import { ApiError } from "@/src/lib/api-client";

export function useDashboard() {
  const [profile, setProfile] = useState<ProfileScoreData | null>(null);
  const [recommendations, setRecommendations] = useState<HomeRecommendationsData | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlanData | null>(null);
  const [studyPlanLoading, setStudyPlanLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchProfile(), fetchRecommendations()])
      .then(([p, r]) => {
        if (cancelled) return;
        setProfile(p);
        setRecommendations(r);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isSubscriptionRequired) {
          setLocked(true);
        } else {
          setError((err as Error).message ?? "Erro ao carregar dados.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Like the app's Home: a plan that fails to load reads as "not configured".
    fetchStudyPlan()
      .then((plan) => {
        if (!cancelled) setStudyPlan(plan);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setStudyPlanLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return { profile, recommendations, studyPlan, studyPlanLoading, loading, locked, error };
}
