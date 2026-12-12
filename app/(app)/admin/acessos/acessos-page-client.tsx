"use client";

import dynamic from "next/dynamic";

const AdminAccessScreen = dynamic(
  () =>
    import("@/src/modules/admin/view/screens/admin-access-screen").then((m) => ({
      default: m.AdminAccessScreen,
    })),
  { ssr: false }
);

export function AcessosPageClient() {
  return <AdminAccessScreen />;
}
