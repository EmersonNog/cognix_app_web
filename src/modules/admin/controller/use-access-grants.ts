"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import {
  extendAccess,
  fetchAccessGrants,
  grantAccess,
  revokeAccess,
  type AccessGrant,
  type GrantPeriod,
} from "@/src/modules/admin/model/admin-api";

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.userMessage) return err.userMessage;
    if (err.status === 403) return "Sua conta não tem permissão para liberar acessos.";
  }
  return "Não foi possível concluir. Tente de novo.";
}

/** Tester list plus the three actions; each action refreshes the list. */
export function useAccessGrants() {
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchAccessGrants()
      .then((items) => { if (!cancelled) setGrants(items); })
      .catch((err: unknown) => { if (!cancelled) setError(errorText(err)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function run(
    action: () => Promise<AccessGrant>,
    success: (grant: AccessGrant) => string
  ): Promise<boolean> {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const grant = await action();
      setNotice(success(grant));
      setGrants(await fetchAccessGrants());
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    grants,
    loading,
    busy,
    error,
    notice,
    /** Drops the last error/success text, e.g. before opening a new dialog. */
    clearMessages: () => {
      setError("");
      setNotice("");
    },
    grant: (email: string, period: GrantPeriod) =>
      run(() => grantAccess(email.trim(), period), (g) => `Acesso liberado para ${g.email}.`),
    extend: (id: number, period: GrantPeriod) =>
      run(() => extendAccess(id, period), (g) => `Acesso de ${g.email} estendido.`),
    revoke: (id: number) =>
      run(() => revokeAccess(id), (g) => `Acesso de ${g.email} encerrado.`),
  };
}
