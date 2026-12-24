import type { Metadata } from "next";
import { MentorBehaviorPageClient } from "./mentor-behavior-page-client";

export const metadata: Metadata = { title: "Como você estuda" };

export default function MentorBehaviorPage() {
  return <MentorBehaviorPageClient />;
}
