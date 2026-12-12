"use client";

import { useState } from "react";
import { useIsAdmin } from "@/src/modules/admin/controller/use-is-admin";
import { useAccessGrants } from "@/src/modules/admin/controller/use-access-grants";
import {
  GRANT_DAY_OPTIONS,
  type AccessGrant,
  type GrantPeriod,
} from "@/src/modules/admin/model/admin-api";
import { Spinner } from "@/src/shared/view/components/spinner";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function formatDate(iso: string | null): string {
  return iso ? dateFormat.format(new Date(iso)) : "—";
}

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** 7, 15, 30, 60 or 90 days, or until a chosen date. */
function PeriodPicker({
  value,
  onChange,
}: {
  value: GrantPeriod;
  onChange: (period: GrantPeriod) => void;
}) {
  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-sm font-bold transition ${
      active
        ? "border-primary bg-primary text-white"
        : "border-border text-muted hover:bg-surface-low hover:text-foreground"
    }`;
  const isDate = "until" in value;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {GRANT_DAY_OPTIONS.map((days) => (
        <button
          key={days}
          type="button"
          className={chip(!isDate && value.days === days)}
          onClick={() => onChange({ days })}
        >
          {days} dias
        </button>
      ))}
      <button
        type="button"
        className={chip(isDate)}
        onClick={() => onChange({ until: isDate ? value.until : tomorrow() })}
      >
        Até uma data
      </button>
      {isDate && (
        <input
          type="date"
          min={tomorrow()}
          value={value.until}
          onChange={(e) => onChange({ until: e.target.value })}
          className="rounded-[10px] border border-border bg-background px-3 py-1.5 text-sm text-foreground"
        />
      )}
    </div>
  );
}

function GrantRow({
  grant,
  busy,
  onExtend,
  onRevoke,
}: {
  grant: AccessGrant;
  busy: boolean;
  onExtend: (period: GrantPeriod) => Promise<boolean>;
  onRevoke: () => void;
}) {
  const [extending, setExtending] = useState(false);
  const [period, setPeriod] = useState<GrantPeriod>({ days: 30 });
  const muted = "bg-surface-high text-muted";
  const endsInFuture = grant.endsAt !== null && new Date(grant.endsAt) > new Date();
  const status = grant.isActive
    ? { label: `Ativo até ${formatDate(grant.endsAt)}`, tone: "bg-emerald-500/10 text-emerald-600" }
    : grant.status === "revoked"
      ? { label: `Encerrado em ${formatDate(grant.revokedAt)}`, tone: muted }
      : endsInFuture
        ? // Switched off by hand in the database before its end date.
          { label: "Desativado", tone: muted }
        : { label: `Expirou em ${formatDate(grant.endsAt)}`, tone: muted };

  return (
    <li className="rounded-[16px] border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold text-foreground">{grant.displayName || grant.email}</p>
          {grant.displayName && <p className="truncate text-sm text-muted">{grant.email}</p>}
          <p className="mt-1 text-xs text-muted">
            {grant.grantedBy ? `Última alteração por ${grant.grantedBy}` : "Liberado direto no banco"}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}>
          {status.label}
        </span>
      </div>

      {extending ? (
        <div className="mt-4 grid gap-3">
          <p className="text-sm font-semibold text-foreground">
            {grant.isActive ? "Somar ao fim atual" : "Liberar de novo a partir de hoje"}
          </p>
          <PeriodPicker value={period} onChange={setPeriod} />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (await onExtend(period)) setExtending(false);
              }}
              className="rounded-[12px] bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              Confirmar
            </button>
            <button
              type="button"
              onClick={() => setExtending(false)}
              className="rounded-[12px] border border-border px-4 py-2 text-sm font-bold text-muted hover:bg-surface-low"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setExtending(true)}
            className="rounded-[12px] border border-border px-4 py-2 text-sm font-bold text-foreground hover:bg-surface-low disabled:opacity-60"
          >
            {grant.isActive ? "Estender" : "Liberar de novo"}
          </button>
          {grant.isActive && (
            <button
              type="button"
              disabled={busy}
              onClick={onRevoke}
              className="rounded-[12px] border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              Encerrar
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function AccessPanel() {
  const { grants, loading, busy, error, notice, grant, extend, revoke } = useAccessGrants();
  const [email, setEmail] = useState("");
  const [period, setPeriod] = useState<GrantPeriod>({ days: 30 });
  const active = grants.filter((g) => g.isActive);
  const others = grants.filter((g) => !g.isActive);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-black text-foreground">Testadores</h1>
        <p className="mt-1 text-sm text-muted">
          Libere acesso completo e gratuito ao Cognix por um período. A pessoa precisa ter entrado no
          app pelo menos uma vez com esse e-mail.
        </p>
      </div>

      <form
        className="grid gap-4 rounded-[20px] bg-surface p-6 shadow-[0_4px_24px_rgba(0,0,0,0.07)]"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await grant(email, period)) setEmail("");
        }}
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-foreground">E-mail do testador</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@gmail.com"
            className="rounded-[12px] border border-border bg-background px-4 py-2.5 text-sm text-foreground"
          />
        </label>
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold text-foreground">Por quanto tempo</span>
          <PeriodPicker value={period} onChange={setPeriod} />
        </div>
        <button
          type="submit"
          disabled={busy || !email.trim()}
          className="justify-self-start rounded-[12px] bg-primary px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {busy ? "Salvando…" : "Liberar acesso"}
        </button>
      </form>

      {error && <div className="rounded-[16px] bg-red-50 px-5 py-3 text-sm text-red-600">{error}</div>}
      {notice && (
        <div className="rounded-[16px] bg-emerald-500/10 px-5 py-3 text-sm text-emerald-700">{notice}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-10 text-primary">
          <Spinner />
        </div>
      ) : (
        <>
          <section className="grid gap-3">
            <h2 className="font-bold text-foreground">Com acesso agora ({active.length})</h2>
            {active.length === 0 ? (
              <p className="text-sm text-muted">Ninguém com acesso de testador no momento.</p>
            ) : (
              <ul className="grid gap-3">
                {active.map((g) => (
                  <GrantRow
                    key={g.id}
                    grant={g}
                    busy={busy}
                    onExtend={(p) => extend(g.id, p)}
                    onRevoke={() => {
                      if (window.confirm(`Encerrar o acesso de ${g.email} agora?`)) void revoke(g.id);
                    }}
                  />
                ))}
              </ul>
            )}
          </section>
          {others.length > 0 && (
            <section className="grid gap-3">
              <h2 className="font-bold text-foreground">Encerrados ou expirados ({others.length})</h2>
              <ul className="grid gap-3">
                {others.map((g) => (
                  <GrantRow
                    key={g.id}
                    grant={g}
                    busy={busy}
                    onExtend={(p) => extend(g.id, p)}
                    onRevoke={() => undefined}
                  />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export function AdminAccessScreen() {
  const isAdmin = useIsAdmin();
  if (isAdmin === null) {
    return (
      <div className="flex justify-center py-20 text-primary">
        <Spinner />
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="rounded-[16px] bg-surface px-6 py-5 text-sm text-muted">
        Esta página é só para administradores do Cognix.
      </div>
    );
  }
  return <AccessPanel />;
}
