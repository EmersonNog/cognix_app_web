import type { Metadata } from "next";
import { MentorPageClient } from "./mentor-page-client";

export const metadata: Metadata = { title: "Mentoria" };

export default function MentorPage() {
  return <MentorPageClient />;
}
