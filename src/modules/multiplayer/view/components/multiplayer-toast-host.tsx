"use client";

import { useMultiplayerToast } from "@/src/modules/multiplayer/controller/multiplayer-toast";

/**
 * Multiplayer messages, mounted by the app shell so they outlive the room pages
 * (the app's CognixMessage overlay stays up while the route goes home).
 */
export function MultiplayerToastHost() {
  const toast = useMultiplayerToast();
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role={toast.type === "error" ? "alert" : "status"}
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-[14px] bg-foreground px-4 py-3 text-[15px] leading-[1.4] text-background shadow-lg md:bottom-8 md:left-[calc(15rem+1rem)] md:right-8 md:mx-0 md:ml-auto"
    >
      {toast.text}
    </div>
  );
}
