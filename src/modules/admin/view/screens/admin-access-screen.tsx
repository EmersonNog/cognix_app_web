"use client";

import { useState } from "react";
import { useIsAdmin } from "@/src/modules/admin/controller/use-is-admin";
import { useAccessGrants } from "@/src/modules/admin/controller/use-access-grants";
import {
  GRANT_DAY_OPTIONS,
  type AccessGrant,
  type GrantPeriod,
} from "@/src/modules/admin/model/admin-api";
import {
  Button,
  ChoiceChips,
  LoadingBlock,
  MessageBox,
  Notice,
  PageTitle,
  Section,
  SectionTitle,
  TextField,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";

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

type PeriodChoice = number | "date";

const PERIOD_OPTIONS: readonly { value: PeriodChoice; label: string }[] = [
  ...GRANT_DAY_OPTIONS.map((days) => ({ value: days, label: `${days} dias` })),
  { value: "date", label: "Até uma data" },
];

/** 7, 15, 30, 60 or 90 days, or until a chosen date. */
function PeriodPicker({
  value,
  onChange,
}: {
  value: GrantPeriod;
  onChange: (period: GrantPeriod) => void;
}) {
  const isDate = "until" in value;
  return (
    <div className="grid gap-3">
      <ChoiceChips<PeriodChoice>
        ariaLabel="Período de acesso"
        options={PERIOD_OPTIONS}
        value={isDate ? "date" : value.days}
        onChange={(choice) =>
          onChange(
            choice === "date" ? { until: isDate ? value.until : tomorrow() } : { days: choice },
          )
        }
      />
      {isDate && (
        <input
          type="date"
          aria-label="Data final do acesso"
          min={tomorrow()}
          value={value.until}
          onChange={(e) => onChange({ until: e.target.value })}
          className={`${inputClass} max-w-[240px]`}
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
  const endsInFuture = grant.endsAt !== null && new Date(grant.endsAt) > new Date();
  const statusLabel = grant.isActive
    ? `Ativo até ${formatDate(grant.endsAt)}`
    : grant.status === "revoked"
      ? `Encerrado em ${formatDate(grant.revokedAt)}`
      : endsInFuture
        ? // Switched off by hand in the database before its end date.
          "Desativado"
        : `Expirou em ${formatDate(grant.endsAt)}`;

  return (
    <li className="border-b border-border py-4 first:pt-0 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold text-foreground">
            {grant.displayName || grant.email}
          </p>
          {grant.displayName && <p className="truncate text-[15px] text-muted">{grant.email}</p>}
          <p className="mt-1 text-[14px] text-muted">
            {grant.grantedBy ? `Última alteração por ${grant.grantedBy}` : "Liberado direto no banco"}
          </p>
        </div>
        {grant.isActive ? (
          <span className="shrink-0 rounded-[8px] bg-highlight px-2.5 py-1 text-[13px] font-semibold tabular-nums text-on-highlight">
            {statusLabel}
          </span>
        ) : (
          <span className="shrink-0 text-[14px] tabular-nums text-muted">{statusLabel}</span>
        )}
      </div>

      {extending ? (
        <div className="mt-4 grid gap-3">
          <p className="text-[14px] font-semibold text-foreground">
            {grant.isActive ? "Somar ao fim atual" : "Liberar de novo a partir de hoje"}
          </p>
          <PeriodPicker value={period} onChange={setPeriod} />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={async () => {
                if (await onExtend(period)) setExtending(false);
              }}
            >
              Confirmar
            </Button>
            <Button size="sm" variant="outline" onClick={() => setExtending(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setExtending(true)}>
            {grant.isActive ? "Estender" : "Liberar de novo"}
          </Button>
          {grant.isActive && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onRevoke}
              className="text-danger"
            >
              Encerrar
            </Button>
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
    <div>
      <PageTitle
        title="Testadores"
        subtitle="Libere acesso completo e gratuito ao Cognix por um período. A pessoa precisa ter entrado no app pelo menos uma vez com esse e-mail."
      />

      <Section>
        <form
          className="grid max-w-xl gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await grant(email, period)) setEmail("");
          }}
        >
          <TextField
            label="E-mail do testador"
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@gmail.com"
          />
          <div className="grid gap-2">
            <span className="text-[14px] font-semibold text-foreground">Por quanto tempo</span>
            <PeriodPicker value={period} onChange={setPeriod} />
          </div>
          <Button
            type="submit"
            size="md"
            loading={busy}
            disabled={!email.trim()}
            className="justify-self-start"
          >
            Liberar acesso
          </Button>
          {error && <MessageBox type="error">{error}</MessageBox>}
          {notice && <MessageBox type="success">{notice}</MessageBox>}
        </form>
      </Section>

      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <Section>
            <SectionTitle title="Com acesso agora" count={`(${active.length})`} />
            {active.length === 0 ? (
              <p className="text-[15px] text-muted">Ninguém com acesso de testador no momento.</p>
            ) : (
              <ul>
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
          </Section>
          {others.length > 0 && (
            <Section>
              <SectionTitle title="Encerrados ou expirados" count={`(${others.length})`} />
              <ul>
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
            </Section>
          )}
        </>
      )}
    </div>
  );
}

export function AdminAccessScreen() {
  const isAdmin = useIsAdmin();
  if (isAdmin === null) return <LoadingBlock />;
  if (!isAdmin) {
    return (
      <Notice
        title="Acesso restrito"
        body="Esta página é só para administradores do Cognix."
      />
    );
  }
  return <AccessPanel />;
}
