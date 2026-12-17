import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MULTIPLAYER_INTRO_HREF, parseRoomIdParam } from "@/src/modules/multiplayer/model/multiplayer-routes";
import { PartidaPageClient } from "./partida-page-client";

export const metadata: Metadata = { title: "Partida" };

export default async function PartidaPage({ params }: { params: Promise<{ roomId: string }> }) {
  const roomId = parseRoomIdParam((await params).roomId);
  if (roomId === null) redirect(MULTIPLAYER_INTRO_HREF);
  return <PartidaPageClient roomId={roomId} />;
}
