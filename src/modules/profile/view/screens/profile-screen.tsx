"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/src/lib/firebase";
import { AvatarSelectError, useProfile } from "@/src/modules/profile/controller/use-profile";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { EXAM_LABELS, isSubjectBased, type StudyExam } from "@/src/modules/exam/model/exam-types";
import { UserAvatar } from "@/src/shared/view/components/user-avatar";
import { Spinner } from "@/src/shared/view/components/spinner";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  Button,
  ChoiceChips,
  Chevron,
  LoadingBlock,
  MessageBox,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import type { ProfileAvatarStoreItem, ProfileScoreData } from "@/src/modules/profile/model/profile-types";
import { levelLabel } from "@/src/modules/profile/model/profile-level";

// ── Formatting (mirrors cognix/lib/pages/profile/profile_format.dart) ──────────

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function formatCoins(coins: number) {
  const value = Math.max(0, coins);
  const hasFraction = Math.round(value * 10) % 10 !== 0;
  return hasFraction ? value.toFixed(1).replace(".", ",") : value.toFixed(0);
}

function formatCoinsWithUnit(coins: number) {
  const value = formatCoins(coins);
  return value === "1" ? "1 moeda" : `${value} moedas`;
}

function formatStudyTime(totalSeconds: number) {
  if (totalSeconds <= 0) return "0m";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${totalSeconds}s`;
}

function nextLevelMessage(nextLevel: string | undefined, pointsToNextLevel: number) {
  if (!nextLevel) return "Você já está no nível máximo.";
  const label = levelLabel(nextLevel);
  if (pointsToNextLevel <= 0) return `Falta pouco para o nível ${label}.`;
  return pointsToNextLevel === 1
    ? `Falta 1 ponto para o nível ${label}.`
    : `Faltam ${pointsToNextLevel} pontos para o nível ${label}.`;
}

function rarityLabel(rarity: string) {
  switch (normalize(rarity)) {
    case "uncommon":
      return "Incomum";
    case "rare":
    case "raro":
      return "Raro";
    case "epic":
    case "epico":
      return "Épico";
    case "legendary":
    case "lendario":
      return "Lendário";
    default:
      return "Comum";
  }
}

function recentRhythm(recentIndex: number, ready: boolean) {
  const index = Math.max(0, Math.min(100, Math.round(recentIndex)));
  if (!ready) {
    return {
      label: "Começando agora",
      description: "O índice começa em 0 e passa a reagir conforme suas respostas e sessões recentes.",
      index: 0,
    };
  }
  if (index >= 80) {
    return { label: "Em boa sequência", description: "Seu ritmo está forte agora. Vale aproveitar essa fase para manter o embalo.", index };
  }
  if (index >= 65) {
    return { label: "Ganhando tração", description: "Seu momento está melhorando. Mais alguns bons blocos podem elevar esse índice.", index };
  }
  if (index >= 50) {
    return { label: "Ritmo estável", description: "Seu estudo está equilibrado. Constância e boas respostas ajudam a subir esse índice.", index };
  }
  if (index >= 35) {
    return { label: "Ritmo instável", description: "Seu desempenho recente oscila. Um pouco mais de constância tende a firmar o ritmo.", index };
  }
  return { label: "Hora de retomar", description: "Seu ritmo esfriou nos últimos dias. Uma nova sessão bem feita já ajuda a retomar.", index };
}

// ── Avatar ─────────────────────────────────────────────────────────────────────

function AvatarImage({ seed, size = 84 }: { seed: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-border"
    >
      <UserAvatar seed={seed} size={size} className="h-full w-full" />
    </span>
  );
}

/** Icons.monetization_on in the app's coin gold (#E8B100). */
function CoinIcon() {
  return (
    <svg className="shrink-0 text-[#E8B100]" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z" />
    </svg>
  );
}

// ── Screen ─────────────────────────────────────────────────────────────────────

export function ProfileScreen() {
  const { data, loading, locked, error, equipping, equipAvatar } = useProfile();
  const [showStore, setShowStore] = useState(false);
  // The app names ENEM until the server says otherwise (currentStudyExam).
  const examCheck = useStudyExam(auth.currentUser?.uid ?? null);
  const examTitle = examCheck ? `Sua prova: ${EXAM_LABELS[examCheck.exam ?? "enem"]}` : "Sua prova";

  if (loading) return <LoadingBlock label="Carregando perfil…" />;

  // Like the app, the exam and account rows stay reachable under the lock
  // (deleting the account or getting help must not need a plan).
  if (locked) {
    return (
      <div>
        <LockedContent />
        <ProfileLinks examTitle={examTitle} />
      </div>
    );
  }

  if (error || !data) {
    return <MessageBox type="error">{error || "Erro ao carregar perfil."}</MessageBox>;
  }

  const user = auth.currentUser;
  const userName = user?.displayName?.trim() || "Usuário";
  const seed = data.equippedAvatarSeed?.trim() || userName || "default";

  return (
    <div>
      <Section>
        <div className="flex items-center gap-[18px] rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <button
            type="button"
            onClick={() => setShowStore(true)}
            aria-label="Trocar avatar"
            title="Trocar avatar"
            className="relative shrink-0 rounded-full outline-offset-4"
          >
            <AvatarImage key={seed} seed={seed} size={84} />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-background bg-foreground text-background">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.21a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
              </svg>
            </span>
          </button>

          <div className="min-w-0">
            <h1 className="line-clamp-2 text-[28px] font-semibold leading-[1.1] tracking-[-0.01em] text-foreground sm:text-[34px]">
              {userName}
            </h1>
            <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[16px] text-muted">
              <span className="truncate">{levelLabel(data.level)}</span>
              <span aria-hidden>·</span>
              <CoinIcon />
              <span className="whitespace-nowrap tabular-nums">{formatCoinsWithUnit(data.coinsBalance ?? 0)}</span>
            </p>
          </div>
        </div>
      </Section>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <div className="min-w-0">
          <Section className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <ScoreBlock data={data} />
          </Section>
          <Section className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <RhythmBlock data={data} />
          </Section>
          <ProfileLinks examTitle={examTitle} />
        </div>
        <div className="min-w-0">
          <Section className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <DisciplinesBlock data={data} exam={examCheck?.exam ?? "enem"} />
          </Section>
        </div>
      </div>

      {showStore && (
        <AvatarStore
          data={data}
          equipping={equipping}
          onEquip={equipAvatar}
          onClose={() => setShowStore(false)}
        />
      )}
    </div>
  );
}

/** "Sua prova" and "Conta, plano e suporte" (profile.dart, last two _LinkRow). */
function ProfileLinks({ examTitle }: { examTitle: string }) {
  return (
    <Section>
      <ProfileLinkRow
        href="/prova"
        title={examTitle}
        subtitle="Troque entre ENEM, OAB, Medicina, Revalida e Residência."
        icon={
          /* Icons.school_outlined */
          <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 9.5 12 4l10 5.5-10 5.5L2 9.5z" />
            <path d="M6 11.7V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.3" />
            <path d="M22 9.5V15" />
          </svg>
        }
      />
      <div className="h-2" />
      <ProfileLinkRow
        href="/conta"
        title="Conta, plano e suporte"
        subtitle="Segurança, assinatura, uso de IA e ajuda."
        icon={
          /* Icons.person_outline */
          <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
          </svg>
        }
      />
    </Section>
  );
}

/** _LinkRow: lime icon tile, title, muted subtitle, chevron. */
function ProfileLinkRow({ href, title, subtitle, icon }: { href: string; title: string; subtitle: string; icon: ReactNode }) {
  return (
    <Link href={href} className="flex w-full items-center gap-4 py-2 transition hover:bg-surface-low">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] text-muted">{subtitle}</span>
      </span>
      <Chevron />
    </Link>
  );
}

function ScoreBlock({ data }: { data: ProfileScoreData }) {
  const score = (data.exactScore ?? 0) > 0 ? data.exactScore : data.score ?? 0;
  const scoreLabel = Number.isInteger(score) ? score.toFixed(0) : score.toFixed(1).replace(".", ",");
  const sessions = data.completedSessions ?? 0;
  const questions = data.questionsAnswered ?? 0;

  return (
    <div>
      <div className="flex items-baseline gap-2.5">
        <span className="text-[56px] font-semibold leading-none tabular-nums text-foreground">{scoreLabel}</span>
        <span className="text-[16px] text-muted">de 100 no score</span>
      </div>
      <ProgressBar value={score} className="mt-4" />
      <p className="mt-3 text-[15px] font-semibold text-foreground">
        {nextLevelMessage(data.nextLevel, data.pointsToNextLevel ?? 0)}
      </p>
      <p className="mt-1 text-[14px] leading-[1.4] text-muted">
        O score junta questões, acerto, simulados e constância. {data.activeDaysLast30 ?? 0} de{" "}
        {data.consistencyWindowDays ?? 30} dias ativos,{" "}
        {sessions === 1 ? "1 simulado concluído" : `${sessions} simulados concluídos`}.
      </p>

      <div className="mt-7">
        <StatRow>
          <Stat value={questions.toLocaleString("pt-BR")} label="questões" />
          <Stat value={formatStudyTime(data.totalStudySeconds ?? 0)} label="de estudo" />
          <Stat value={questions === 0 ? "–" : `${Math.round(data.accuracyPercent ?? 0)}%`} label="de acerto" />
        </StatRow>
      </div>
    </div>
  );
}

function RhythmBlock({ data }: { data: ProfileScoreData }) {
  const rhythm = recentRhythm(data.recentIndex ?? 0, data.recentIndexReady ?? false);

  return (
    <div>
      <SectionTitle title="Ritmo recente" />
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[17px] font-semibold text-foreground">{rhythm.label}</span>
        <span className="text-[15px] tabular-nums text-muted">{rhythm.index} de 100</span>
      </div>
      <ProgressBar value={rhythm.index} tone="ink" className="mt-3" />
      <p className="mt-2.5 text-[15px] leading-[1.4] text-muted">{rhythm.description}</p>
    </div>
  );
}

const DISCIPLINES_COLLAPSED = 4;

/** ENEM areas in display order, matched loosely against API names (profile_format.dart). */
const PROFILE_AREAS = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"] as const;

function profileAreaOf(discipline: string): string | null {
  const value = normalize(discipline);
  if (value.startsWith("linguagens")) return PROFILE_AREAS[0];
  if (value.startsWith("ciencias humanas")) return PROFILE_AREAS[1];
  if (value.startsWith("ciencias da natureza")) return PROFILE_AREAS[2];
  if (value.startsWith("matematica")) return PROFILE_AREAS[3];
  return null;
}

/** OAB/Revalida/Residência list subjects; ENEM and Medicina list the 4 areas, zeros included (_Areas). */
function disciplineRows(data: ProfileScoreData, exam: StudyExam): { name: string; count: number }[] {
  const items = data.questionsByDiscipline ?? [];
  if (isSubjectBased(exam)) return items.map((item) => ({ name: item.discipline, count: item.count }));
  const counts = new Map<string, number>(PROFILE_AREAS.map((area) => [area, 0]));
  for (const item of items) {
    const area = profileAreaOf(item.discipline);
    if (area) counts.set(area, (counts.get(area) ?? 0) + item.count);
  }
  return [...counts].map(([name, count]) => ({ name, count }));
}

function DisciplinesBlock({ data, exam }: { data: ProfileScoreData; exam: StudyExam }) {
  const [showAll, setShowAll] = useState(false);
  const rows = disciplineRows(data, exam);
  const hidden = showAll ? 0 : Math.max(0, rows.length - DISCIPLINES_COLLAPSED);
  const visible = rows.slice(0, rows.length - hidden);

  return (
    <div>
      <SectionTitle title={isSubjectBased(exam) ? "Questões por matéria" : "Questões por área"} />
      {rows.length === 0 ? (
        <p className="py-2 text-[15px] text-muted">Nenhuma questão respondida ainda.</p>
      ) : (
        <ul className="divide-y divide-border">
          {visible.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-4 py-3.5">
              <span className="min-w-0 text-[15px] font-semibold text-foreground">{row.name}</span>
              <span className={`text-[15px] font-semibold tabular-nums ${row.count === 0 ? "text-muted" : "text-foreground"}`}>
                {row.count.toLocaleString("pt-BR")}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows.length > DISCIPLINES_COLLAPSED && (
        <div className="mt-3 flex justify-center">
          <TextAction onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Mostrar menos" : `Ver todas (${hidden} a mais)`}
          </TextAction>
        </div>
      )}
    </div>
  );
}

// ── Avatar store (mirrors avatar_store_sheet.dart) ─────────────────────────────

type StoreFilter = "all" | "owned" | "store";

function AvatarStore({
  data,
  equipping,
  onEquip,
  onClose,
}: {
  data: ProfileScoreData;
  equipping: string;
  onEquip: (seed: string) => Promise<void>;
  onClose: () => void;
}) {
  // "Em uso" follows the equipped seed, the single source of truth shared with the header.
  const items = (data.avatarStore ?? []).map((item) => ({
    ...item,
    equipped: item.seed === data.equippedAvatarSeed,
  }));
  const [filter, setFilter] = useState<StoreFilter>("all");
  const [selectedSeed, setSelectedSeed] = useState<string>(
    () => items.find((item) => item.equipped)?.seed ?? items[0]?.seed ?? "",
  );
  const [failed, setFailed] = useState("");

  const owned = items.filter((item) => item.owned);
  const toBuy = items.filter((item) => !item.owned);
  const shown = filter === "owned" ? owned : filter === "store" ? toBuy : items;
  const selected = items.find((item) => item.seed === selectedSeed) ?? null;
  const submitting = equipping !== "";

  const canSubmit =
    !!selected && !submitting && !selected.equipped && (selected.owned || selected.costCoins <= 0 || selected.affordable);

  let actionLabel = "Escolha um avatar";
  if (submitting) actionLabel = "Salvando…";
  else if (selected) {
    if (selected.equipped) actionLabel = "Em uso";
    else if (selected.owned) actionLabel = "Usar este avatar";
    else if (selected.costCoins <= 0) actionLabel = "Pegar grátis";
    else if (selected.affordable) actionLabel = `Comprar por ${formatCoinsWithUnit(selected.costCoins)}`;
    else actionLabel = "Moedas insuficientes";
  }

  async function submit() {
    if (!selected || !canSubmit) return;
    setFailed("");
    try {
      await onEquip(selected.seed);
    } catch (err) {
      setFailed(
        err instanceof AvatarSelectError && err.missingCoins > 0
          ? `Faltam ${formatCoinsWithUnit(err.missingCoins)} para esse avatar.`
          : "Não deu para trocar o avatar agora. Tente de novo.",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Avatares"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-[20px] border border-border bg-background sm:rounded-[20px]"
      >
        <div className="flex items-center gap-3 px-5 pt-5">
          <h2 className="flex-1 text-[22px] font-semibold text-foreground">Avatares</h2>
          <span className="flex items-center gap-1.5 text-[15px] font-semibold tabular-nums text-foreground">
            <CoinIcon />
            {formatCoinsWithUnit(data.coinsBalance ?? 0)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            title="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {selected && <SelectedAvatar item={selected} />}

        <div className="px-5 pb-3">
          <ChoiceChips<StoreFilter>
            ariaLabel="Filtrar avatares"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Todos" },
              { value: "owned", label: `Meus (${owned.length})` },
              { value: "store", label: `Para comprar (${toBuy.length})` },
            ]}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          {shown.length === 0 ? (
            <p className="p-6 text-center text-[15px] text-muted">Nenhum avatar com esses filtros.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {shown.map((item) => (
                <AvatarStoreItem
                  key={item.seed}
                  item={item}
                  selected={item.seed === selectedSeed}
                  equipping={equipping === item.seed}
                  onSelect={() => setSelectedSeed(item.seed)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-3 border-t border-border p-4">
          {failed && <MessageBox type="error">{failed}</MessageBox>}
          <Button block onClick={submit} disabled={!canSubmit} loading={submitting}>
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function SelectedAvatar({ item }: { item: ProfileAvatarStoreItem }) {
  const status = item.equipped
    ? "É o seu avatar atual."
    : item.owned
      ? "Já é seu. Toque em \"Usar este avatar\"."
      : item.costCoins <= 0
        ? "Grátis."
        : item.affordable
          ? `Custa ${formatCoinsWithUnit(item.costCoins)}.`
          : `Custa ${formatCoinsWithUnit(item.costCoins)}. Junte mais moedas respondendo questões.`;

  return (
    <div className="flex items-center gap-4 px-5 pb-4 pt-2">
      <AvatarImage key={item.seed} seed={item.seed} size={72} />
      <div className="min-w-0">
        <p className="truncate text-[17px] font-semibold text-foreground">{item.title}</p>
        <p className="text-[14px] text-muted">
          {[item.theme, rarityLabel(item.rarity)].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1.5 text-[14px] leading-[1.35] text-foreground">{status}</p>
      </div>
    </div>
  );
}

function AvatarStoreItem({
  item,
  selected,
  equipping,
  onSelect,
}: {
  item: ProfileAvatarStoreItem;
  selected: boolean;
  equipping: boolean;
  onSelect: () => void;
}) {
  const caption = item.equipped
    ? "Em uso"
    : item.owned
      ? "Seu"
      : item.costCoins <= 0
        ? "Grátis"
        : formatCoinsWithUnit(item.costCoins);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex flex-col items-center rounded-[14px] px-2 pb-2.5 pt-3 transition hover:bg-surface-low ${
        selected || item.equipped
          ? "border-2 border-foreground"
          : "border-[1.5px] border-border"
      } ${!item.owned && !item.affordable && item.costCoins > 0 ? "opacity-60" : ""}`}
    >
      {equipping ? (
        <span className="flex h-14 w-14 items-center justify-center text-foreground">
          <Spinner size={20} />
        </span>
      ) : (
        <AvatarImage seed={item.seed} size={56} />
      )}
      <span className="mt-2 w-full truncate text-center text-[13px] font-semibold text-foreground">{item.title}</span>
      {item.equipped ? (
        <span className="mt-1 rounded-[6px] bg-highlight px-1.5 py-0.5 text-[11px] font-semibold text-on-highlight">
          {caption}
        </span>
      ) : (
        <span className="mt-1 text-[12px] tabular-nums text-muted">{caption}</span>
      )}
    </button>
  );
}
