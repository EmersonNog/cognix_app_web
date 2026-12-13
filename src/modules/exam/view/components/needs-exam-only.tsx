"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/src/shared/view/hooks/use-auth-guard";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { Spinner } from "@/src/shared/view/components/spinner";

/**
 * First access is for signed-in students without an exam: signed-out
 * visitors go to the login (useAuthGuard), students who already chose one go
 * to the dashboard. If the check fails the setup stays open; saving it is
 * harmless.
 */
export function NeedsExamOnly({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user } = useAuthGuard();
  const check = useStudyExam(user?.uid ?? null);
  const hasExam = check !== null && check.exam !== null;

  useEffect(() => {
    if (hasExam) router.replace("/dashboard");
  }, [hasExam, router]);

  if (!user || check === null || hasExam) {
    return (
      <div className="flex flex-1 items-center justify-center text-foreground">
        <Spinner size={28} />
      </div>
    );
  }
  return children;
}
