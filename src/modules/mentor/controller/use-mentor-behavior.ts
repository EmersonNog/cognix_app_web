"use client";

import { useMentorResource } from "@/src/modules/mentor/controller/use-mentor-resource";
import { fetchMentorBehavior } from "@/src/modules/mentor/model/mentor-api";

/** `/mentor/behavior`, for the Mentoria section and the "Como você estuda" page. */
export function useMentorBehavior() {
  return useMentorResource(fetchMentorBehavior);
}
