"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/src/lib/firebase";
import { AUTH_ROUTES } from "@/src/modules/auth/model/auth-routes";
import { Spinner } from "@/src/shared/view/components/spinner";

/**
 * Login/cadastro are for signed-out visitors: someone who already has a
 * session goes straight to the dashboard. Only the restored session counts
 * (authStateReady), so a sign-up in progress is not cut off before its profile
 * and /users/sync are done; those flows navigate on their own.
 */
export function SignedOutOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    auth.authStateReady().then(() => {
      if (!active) return;
      if (auth.currentUser) router.replace(AUTH_ROUTES.dashboard);
      else setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [router]);

  if (!checked) {
    return (
      <div className="flex justify-center py-16 text-foreground">
        <Spinner size={28} />
      </div>
    );
  }
  return children;
}
