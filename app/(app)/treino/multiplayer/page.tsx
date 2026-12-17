import type { Metadata } from "next";
import { MultiplayerPageClient } from "./multiplayer-page-client";

export const metadata: Metadata = { title: "Multiplayer" };

export default function MultiplayerPage() {
  return <MultiplayerPageClient />;
}
