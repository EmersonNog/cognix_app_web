"use client";

import { useState } from "react";
import { useIsAdmin } from "@/src/modules/admin/controller/use-is-admin";
import { useAccessGrants } from "@/src/modules/admin/controller/use-access-grants";
import { useApprovalStats } from "@/src/modules/admin/controller/use-approval-stats";
import { EXAM_LABELS, parseStudyExam } from "@/src/modules/exam/model/exam-types";
import {
  GRANT_DAY_OPTIONS,
  type AccessGrant,
  type GrantPeriod,
} from "@/src/modules/admin/model/admin-api";
import {
  Button,
  ChoiceChips,
  ListRow,
  LoadingBlock,
  MessageBox,
  Notice,
  PageTitle,
  SectionTitle,
  Stat,
  StatRow,
  TextField,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const DAY_MS = 24 * 60 * 60 * 1000;
/** Active grants ending within this many days are flagged in the table. */
const ENDING_SOON_DAYS = 7;

function formatDate(iso: string | null): string {
  return iso ? dateFormat.format(new Date(iso)) : "—";
}

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Calendar day (YYYY-MM-DD) in Brasília time, the same clock the API ends grants on. */
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

/** Calendar days from today to `iso` (negative in the past), or null without a date. */
function daysUntil(iso: string | null, now: number): number | null {
  if (!iso) return null;
  const day = (ms: number) => Date.parse(dayKeyFormat.format(ms));
  return Math.round((day(new Date(iso).getTime()) - day(now)) / DAY_MS);
}

function relativeDays(days: number): string {
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";
  if (days === -1) return "ontem";
  return days > 0 ? `em ${days} dias` : `há ${-days} dias`;
}

type GrantState = "active" | "ending" | "revoked" | "disabled" | "expired";

function grantState(grant: AccessGrant, now: number): GrantState {
  const days = daysUntil(grant.endsAt, now);
  if (grant.isActive) return days !== null && days <= ENDING_SOON_DAYS ? "ending" : "active";
  if (grant.status === "revoked") return "revoked";
  // Switched off by hand in the database before its end date.
  if (days !== null && days > 0) return "disabled";
  return "expired";
}

const STATE_BADGE: Record<GrantState, { label: string; className: string }> = {
  active: { label: "Ativo", className: "border-highlight bg-highlight text-on-highlight" },
  ending: { label: "Vence em breve", className: "border-foreground text-foreground" },
  revoked: { label: "Encerrado", className: "border-border text-muted" },
  disabled: { label: "Desativado", className: "border-border text-muted" },
  expired: { label: "Expirado", className: "border-border text-muted" },
};

/** Date that matters for the row: end of access, or when it was ended. */
function referenceDate(grant: AccessGrant, state: GrantState): string | null {
  return state === "revoked" ? grant.revokedAt : grant.endsAt;
}

type PeriodChoice = number | "date";

const PERIOD_OPTIONS: readonly { value: PeriodChoice; label: string }[] = [
  ...GRANT_DAY_OPTIONS.map((days) => ({ value: days, label: `${days} dias` })),
  { value: "date", label: "Até uma data" },
];

/** 7, 15, 30, 60 or 90 days, or until a chosen date. */
function PeriodPicker({ value, onChange }: { value: GrantPeriod; onChange: (period: GrantPeriod) => void }) {
  const isDate = "until" in value;
  return (
    <div className="grid gap-3">
      <ChoiceChips<PeriodChoice>
        ariaLabel="Período de acesso"
        options={PERIOD_OPTIONS}
        value={isDate ? "date" : value.days}
        onChange={(choice) =>
          onChange(choice === "date" ? { until: isDate ? value.until : tomorrow() } : { days: choice })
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

type Filter = "active" | "ended" | "all";

type PendingAction = { kind: "extend" | "revoke"; grant: AccessGrant } | null;

function AccessPanel() {
  const { grants, loading, busy, error, notice, clearMessages, grant, extend, revoke } = useAccessGrants();
  const [now] = useState(() => Date.now());
  const [filter, setFilter] = useState<Filter>("active");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);

  function openDialog(next: PendingAction | "create") {
    clearMessages();
    if (next === "create") setCreating(true);
    else setPending(next);
  }

  const active = grants.filter((g) => g.isActive);
  const ended = grants.filter((g) => !g.isActive);
  const endingSoon = active.filter((g) => grantState(g, now) === "ending").length;

  const needle = query.trim().toLowerCase();
  const rows = (filter === "active" ? active : filter === "ended" ? ended : grants)
    .filter((g) => !needle || `${g.displayName ?? ""} ${g.email ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) =>
      a.isActive && b.isActive
        ? (a.endsAt ?? "").localeCompare(b.endsAt ?? "") // soonest to end first
        : a.isActive !== b.isActive
          ? Number(b.isActive) - Number(a.isActive)
          : (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""),
    );

  return (
    <div>
      <PageTitle
        title="Testadores"
        subtitle="Acesso completo e gratuito ao Cognix por um período. A pessoa precisa ter entrado no app pelo menos uma vez com o e-mail."
        actions={
          <Button size="md" onClick={() => openDialog("create")}>
            Liberar acesso
          </Button>
        }
      />

      {loading ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="mb-6 border-y border-border py-5">
            <StatRow>
              <Stat value={active.length} label="com acesso agora" />
              <Stat value={endingSoon} label={`vencem em até ${ENDING_SOON_DAYS} dias`} />
              <Stat value={ended.length} label="encerrados ou expirados" />
            </StatRow>
          </div>

          {(error || notice) && !creating && !pending && (
            <div className="mb-5">
              <MessageBox type={error ? "error" : "success"}>{error || notice}</MessageBox>
            </div>
          )}

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ChoiceChips<Filter>
              ariaLabel="Filtrar testadores"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "active", label: `Com acesso (${active.length})` },
                { value: "ended", label: `Encerrados (${ended.length})` },
                { value: "all", label: `Todos (${grants.length})` },
              ]}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou e-mail"
              aria-label="Buscar testador"
              className={`${inputClass} h-11 sm:max-w-[280px]`}
            />
          </div>

          <GrantsTable
            rows={rows}
            now={now}
            busy={busy}
            emptyText={
              needle
                ? "Ninguém encontrado com essa busca."
                : filter === "active"
                  ? "Ninguém com acesso de testador no momento."
                  : "Nenhum acesso por aqui."
            }
            onExtend={(g) => openDialog({ kind: "extend", grant: g })}
            onRevoke={(g) => openDialog({ kind: "revoke", grant: g })}
          />
        </>
      )}

      {creating && (
        <GrantDialog
          busy={busy}
          error={error}
          onClose={() => setCreating(false)}
          onSubmit={async (email, period) => {
            if (await grant(email, period)) {
              setCreating(false);
              setFilter("active");
            }
          }}
        />
      )}
      {pending?.kind === "extend" && (
        <ExtendDialog
          grant={pending.grant}
          busy={busy}
          error={error}
          onClose={() => setPending(null)}
          onConfirm={async (period) => {
            if (await extend(pending.grant.id, period)) setPending(null);
          }}
        />
      )}
      {pending?.kind === "revoke" && (
        <Dialog
          alert
          title="Encerrar acesso?"
          description={`${pending.grant.email} perde o acesso completo agora. Pode levar até 1 minuto para valer em todo o app.`}
          onClose={() => setPending(null)}
          footer={
            <>
              <Button variant="ghost" size="md" onClick={() => setPending(null)} autoFocus>
                Voltar
              </Button>
              <Button
                variant="danger"
                size="md"
                loading={busy}
                onClick={async () => {
                  if (await revoke(pending.grant.id)) setPending(null);
                }}
              >
                Encerrar acesso
              </Button>
            </>
          }
        >
          {error && <MessageBox type="error">{error}</MessageBox>}
        </Dialog>
      )}
    </div>
  );
}

function GrantsTable({
  rows,
  now,
  busy,
  emptyText,
  onExtend,
  onRevoke,
}: {
  rows: AccessGrant[];
  now: number;
  busy: boolean;
  emptyText: string;
  onExtend: (grant: AccessGrant) => void;
  onRevoke: (grant: AccessGrant) => void;
}) {
  if (rows.length === 0) {
    return <p className="border-t border-border py-8 text-center text-[15px] text-muted">{emptyText}</p>;
  }
  const items = rows.map((grant) => {
    const state = grantState(grant, now);
    const date = referenceDate(grant, state);
    return { grant, state, date, days: daysUntil(date, now) };
  });
  const actions = (g: AccessGrant) => (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" disabled={busy} onClick={() => onExtend(g)}>
        {g.isActive ? "Estender" : "Liberar de novo"}
      </Button>
      {g.isActive && (
        <Button size="sm" variant="dangerGhost" disabled={busy} onClick={() => onRevoke(g)}>
          Encerrar
        </Button>
      )}
    </div>
  );
  const th = "px-3 py-3 text-left text-[13px] font-semibold text-muted first:pl-0 last:pr-0";

  return (
    <>
      {/* Phones: one stacked card per tester. */}
      <ul className="border-t border-border md:hidden">
        {items.map(({ grant: g, state, date, days }) => (
          <li key={g.id} className="border-b border-border py-4 last:border-b-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{g.displayName || g.email}</p>
                {g.displayName && <p className="truncate text-[14px] text-muted">{g.email}</p>}
              </div>
              <StateBadge state={state} />
            </div>
            <p className="mt-2 text-[14px] tabular-nums text-muted">
              <DateText state={state} date={date} days={days} inline />
            </p>
            <p className="mt-0.5 truncate text-[13px] text-muted">{g.grantedBy ?? "Liberado direto no banco"}</p>
            <div className="mt-3">{actions(g)}</div>
          </li>
        ))}
      </ul>

      {/* Tablets and computers: the table. */}
      <table className="hidden w-full table-fixed border-collapse text-[15px] md:table">
        {/* Fixed widths: long names and e-mails truncate instead of pushing the table wider. */}
        <colgroup>
          <col />
          <col className="w-[136px]" />
          <col className="w-[124px]" />
          <col className="hidden w-[176px] lg:table-column" />
          <col className="w-[196px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-border">
            <th className={th}>Testador</th>
            <th className={th}>Situação</th>
            <th className={th}>Válido até</th>
            <th className={`${th} hidden lg:table-cell`}>Última alteração</th>
            <th className={th}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ grant: g, state, date, days }) => (
            <tr key={g.id} className="border-b border-border align-middle last:border-b-0 hover:bg-surface-low">
              <td className="py-3.5 pr-3">
                <p className="truncate font-semibold text-foreground" title={g.displayName || g.email || undefined}>
                  {g.displayName || g.email}
                </p>
                {g.displayName && (
                  <p className="truncate text-[14px] text-muted" title={g.email ?? undefined}>
                    {g.email}
                  </p>
                )}
              </td>
              <td className="px-3 py-3.5">
                <StateBadge state={state} />
              </td>
              <td className="whitespace-nowrap px-3 py-3.5 tabular-nums">
                <DateText state={state} date={date} days={days} />
              </td>
              <td className="hidden px-3 py-3.5 lg:table-cell">
                <p className="truncate text-[14px] text-muted" title={g.grantedBy ?? undefined}>
                  {g.grantedBy ?? "Direto no banco"}
                </p>
                {g.updatedAt && <p className="text-[13px] tabular-nums text-muted">{formatDate(g.updatedAt)}</p>}
              </td>
              <td className="py-3.5 pl-3">
                <div className="flex justify-end">{actions(g)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function StateBadge({ state }: { state: GrantState }) {
  const badge = STATE_BADGE[state];
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-[8px] border-[1.5px] px-2 py-0.5 text-[13px] font-semibold ${badge.className}`}>
      {badge.label}
    </span>
  );
}

/** "Até 19/12/2026 · em 7 dias" (cards) or the date over "em 7 dias" / "encerrado hoje" (table). */
function DateText({
  state,
  date,
  days,
  inline = false,
}: {
  state: GrantState;
  date: string | null;
  days: number | null;
  inline?: boolean;
}) {
  const revoked = state === "revoked";
  if (inline) {
    const label = `${revoked ? "Encerrado em" : "Até"} ${formatDate(date)}`;
    return <>{days === null ? label : `${label} · ${relativeDays(days)}`}</>;
  }
  return (
    <>
      <p className="text-foreground">{formatDate(date)}</p>
      {days !== null && (
        <p className="text-[13px] text-muted">{revoked ? `encerrado ${relativeDays(days)}` : relativeDays(days)}</p>
      )}
    </>
  );
}

function GrantDialog({
  busy,
  error,
  onClose,
  onSubmit,
}: {
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (email: string, period: GrantPeriod) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [period, setPeriod] = useState<GrantPeriod>({ days: 30 });
  return (
    <Dialog
      size="lg"
      title="Liberar acesso"
      description="A pessoa precisa ter entrado no app pelo menos uma vez com esse e-mail."
      onClose={onClose}
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit(email, period);
        }}
      >
        <TextField
          label="E-mail do testador"
          type="email"
          required
          autoFocus
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nome@gmail.com"
        />
        <div className="grid gap-2">
          <span className="text-[14px] font-semibold text-foreground">Por quanto tempo</span>
          <PeriodPicker value={period} onChange={setPeriod} />
        </div>
        {error && <MessageBox type="error">{error}</MessageBox>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="md" loading={busy} disabled={!email.trim()}>
            Liberar acesso
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function ExtendDialog({
  grant,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  grant: AccessGrant;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (period: GrantPeriod) => Promise<void>;
}) {
  const [period, setPeriod] = useState<GrantPeriod>({ days: 30 });
  return (
    <Dialog
      size="lg"
      title={grant.isActive ? "Estender acesso" : "Liberar de novo"}
      description={
        grant.isActive
          ? `${grant.email}: vale até ${formatDate(grant.endsAt)}. O período escolhido é somado ao fim atual.`
          : `${grant.email}: o novo período começa hoje.`
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="md" loading={busy} onClick={() => void onConfirm(period)}>
            Confirmar
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <PeriodPicker value={period} onChange={setPeriod} />
        {error && <MessageBox type="error">{error}</MessageBox>}
      </div>
    </Dialog>
  );
}

/** How many students reported their exam result and how many passed, per exam. */
function ApprovalStatsSection() {
  const stats = useApprovalStats();
  return (
    <section className="mt-10 border-t border-border pt-7">
      <SectionTitle
        title="Aprovações"
        subtitle="Alunos que responderam se foram aprovados depois do resultado da prova."
      />
      {stats === undefined ? (
        <LoadingBlock />
      ) : stats === null ? (
        <MessageBox type="error">Não foi possível carregar as aprovações.</MessageBox>
      ) : stats.length === 0 ? (
        <p className="text-[15px] text-muted">Ninguém respondeu ainda.</p>
      ) : (
        <div>
          {stats.map((item) => {
            const exam = parseStudyExam(item.exam);
            const rate = item.answered > 0 ? `${Math.round((item.aprovados * 100) / item.answered)}%` : "–";
            return (
              <ListRow
                key={item.exam}
                title={exam ? EXAM_LABELS[exam] : item.exam}
                subtitle={`${item.aprovados.toLocaleString("pt-BR")} ${item.aprovados === 1 ? "aprovado" : "aprovados"} de ${item.answered.toLocaleString("pt-BR")} ${item.answered === 1 ? "resposta" : "respostas"}`}
                trailing={<span className="font-semibold text-foreground">{rate}</span>}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

export function AdminAccessScreen() {
  const isAdmin = useIsAdmin();
  if (isAdmin === null) return <LoadingBlock />;
  if (!isAdmin) {
    return <Notice title="Acesso restrito" body="Esta página é só para administradores do Cognix." />;
  }
  return (
    <>
      <AccessPanel />
      <ApprovalStatsSection />
    </>
  );
}
