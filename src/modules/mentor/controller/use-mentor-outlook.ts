"use client";

import { useMentorResource } from "@/src/modules/mentor/controller/use-mentor-resource";
import { fetchMentorOutlook } from "@/src/modules/mentor/model/mentor-api";

/** `/mentor/outlook`, for the home card and the Mentoria's "Suas previsões". */
export function useMentorOutlook() {
  return useMentorResource(fetchMentorOutlook);
}
