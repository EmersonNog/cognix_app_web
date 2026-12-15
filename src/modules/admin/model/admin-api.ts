import { api } from "@/src/lib/api-client";

/** Free full access given to a tester (the API's `reviewer` grant). */
export type AccessGrant = {
  id: number;
  email: string | null;
  displayName: string | null;
  status: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  revokedAt: string | null;
  grantedBy: string | null;
  updatedAt: string | null;
};

/** How long the access lasts: some days from now, or until a date (YYYY-MM-DD). */
export type GrantPeriod = { days: number } | { until: string };

export const GRANT_DAY_OPTIONS = [7, 15, 30, 60, 90] as const;

export function fetchIsAdmin(): Promise<boolean> {
  return api.get<{ isAdmin: boolean }>("/admin/me").then((r) => r.isAdmin === true);
}

export function fetchAccessGrants(): Promise<AccessGrant[]> {
  return api.get<{ items: AccessGrant[] }>("/admin/access-grants").then((r) => r.items);
}

export function grantAccess(email: string, period: GrantPeriod): Promise<AccessGrant> {
  return api.post<AccessGrant>("/admin/access-grants", { email, ...period });
}

export function extendAccess(id: number, period: GrantPeriod): Promise<AccessGrant> {
  return api.post<AccessGrant>(`/admin/access-grants/${id}/extend`, period);
}

export function revokeAccess(id: number): Promise<AccessGrant> {
  return api.post<AccessGrant>(`/admin/access-grants/${id}/revoke`);
}

/** Per exam: students who reported their result and how many were approved. */
export type ApprovalStat = { exam: string; answered: number; aprovados: number };

export function fetchApprovalStats(): Promise<ApprovalStat[]> {
  return api
    .get<{ items?: { exam?: unknown; answered?: unknown; aprovados?: unknown }[] }>("/admin/approval-stats")
    .then((r) =>
      (r.items ?? []).map((item) => ({
        exam: String(item.exam ?? "").trim(),
        answered: Number(item.answered ?? 0) || 0,
        aprovados: Number(item.aprovados ?? 0) || 0,
      })),
    );
}
