"use client";

import type { ReactNode } from "react";
import type { MultiplayerParticipant } from "@/src/modules/multiplayer/model/multiplayer-types";
import { Button } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";
import { Spinner } from "@/src/shared/view/components/spinner";

/** Building blocks shared by the lobbies and the match (pages/multiplayer/shared/widgets/room_widgets.dart). */

/** The room PIN, large and spaced, inside a hairline frame. */
export function MultiplayerPinHero({ pin, label, caption }: { pin: string; label: string; caption: string }) {
  return (
    <div role="group" aria-label={`${label}: ${pin.split("").join(" ")}. ${caption}`}>
      <div aria-hidden className="rounded-[20px] border border-surface-high px-4 pb-5 pt-4 text-center">
        <p className="text-[14px] text-muted">{label}</p>
        <p className="mt-1.5 pl-[8px] text-[44px] font-bold leading-[1.1] tracking-[8px] text-foreground tabular-nums">
          {pin}
        </p>
      </div>
      <p aria-hidden className="mt-2.5 text-center text-[14px] text-muted">
        {caption}
      </p>
    </div>
  );
}

export type RoomStatusIcon = "open" | "started" | "waiting" | "removed";

const STATUS_ICONS: Record<RoomStatusIcon, ReactNode> = {
  // Icons.lock_open
  open: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.75-1.4" />
    </>
  ),
  // Icons.play_arrow_outlined
  started: <polygon points="7 4 20 12 7 20 7 4" />,
  // Icons.hourglass_empty
  waiting: (
    <>
      <path d="M6 2h12M6 22h12" />
      <path d="M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2" />
      <path d="M7 22v-4.2a2 2 0 0 1 .6-1.4L12 12l4.4 4.4a2 2 0 0 1 .6 1.4V22" />
    </>
  ),
  // Icons.person_off_outlined
  removed: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="m17 8 5 5M22 8l-5 5" />
    </>
  ),
};

/** Neutral icon tile (CognixIconTile): hairline square with the glyph. */
function IconTile({ tone = "neutral", children }: { tone?: "neutral" | "danger"; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] ${
        tone === "danger" ? "border-danger text-danger" : "border-surface-high text-foreground"
      }`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  );
}

/** Icon tile with a short state line ("Sala aberta", "Partida iniciada"). */
export function MultiplayerRoomStatusCard({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle: string;
  icon: RoomStatusIcon;
}) {
  return (
    <div className="flex items-start gap-4">
      <IconTile>{STATUS_ICONS[icon]}</IconTile>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-[14px] leading-[1.35] text-muted">{subtitle}</p>
      </div>
    </div>
  );
}

/** Initial in a circle: grafite when emphasized (the host in a lobby, yourself in a match). */
export function MultiplayerAvatar({ name, emphasized }: { name: string; emphasized: boolean }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[16px] font-bold ${
        emphasized ? "bg-foreground text-background" : "bg-surface-high text-foreground"
      }`}
    >
      {initial}
    </span>
  );
}

/** Lobby rows split by hairlines; `onRemove` (host only) adds an × on every player but the host. */
export function MultiplayerParticipantList({
  participants,
  removingIds = [],
  onRemove,
}: {
  participants: MultiplayerParticipant[];
  removingIds?: number[];
  onRemove?: (participant: MultiplayerParticipant) => void;
}) {
  return (
    <ul className="divide-y divide-surface-high">
      {participants.map((participant) => {
        const canRemove = !!onRemove && !participant.isHost && !removingIds.includes(participant.id);
        const subtitle =
          participant.score > 0
            ? `${participant.score} pts`
            : participant.answeredCurrentQuestion
              ? "Respondeu"
              : participant.isHost
                ? "Criou a sala"
                : "Na sala";
        return (
          <li key={participant.id} className="flex items-center gap-3.5 py-3">
            <MultiplayerAvatar name={participant.name} emphasized={participant.isHost} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-semibold text-foreground">{participant.name}</p>
              <p className="mt-0.5 text-[14px] text-muted">{subtitle}</p>
            </div>
            {canRemove ? (
              <button
                type="button"
                onClick={() => onRemove(participant)}
                aria-label={`Remover ${participant.name}`}
                title={`Remover ${participant.name}`}
                className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-low hover:text-foreground"
              >
                <CloseGlyph />
              </button>
            ) : (
              participant.answeredCurrentQuestion && (
                <svg className="shrink-0 text-foreground" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** "Participantes 2/10" and the list (lobby section shared by host and player). */
export function MultiplayerParticipantsSection({
  participants,
  maxParticipants,
  removingIds,
  onRemove,
}: {
  participants: MultiplayerParticipant[];
  maxParticipants: number;
  removingIds?: number[];
  onRemove?: (participant: MultiplayerParticipant) => void;
}) {
  return (
    <section className="mt-6 border-t border-surface-high pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] font-semibold text-foreground">Participantes</h2>
        <span className="text-[15px] tabular-nums text-muted">
          {participants.length}/{maxParticipants}
        </span>
      </div>
      <div className="mt-1">
        <MultiplayerParticipantList participants={participants} removingIds={removingIds} onRemove={onRemove} />
      </div>
    </section>
  );
}

export function MultiplayerLoadingPanel({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-center gap-3.5 py-6 text-foreground">
      <Spinner size={20} />
      <p className="min-w-0 flex-1 text-[15px] text-muted">{message}</p>
    </div>
  );
}

export function MultiplayerErrorPanel({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <div className="flex items-start gap-4">
        <IconTile tone="danger">
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </IconTile>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-[15px] leading-[1.35] text-muted">{message}</p>
        </div>
      </div>
      <Button block className="mt-5" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** Covers the room while the connection is down, with the grace countdown. */
export function MultiplayerConnectionOverlay({
  title,
  message,
  remainingSeconds,
}: {
  title: string;
  message: string;
  remainingSeconds: number;
}) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-background/96 px-8 md:left-60"
    >
      <div className="flex max-w-md flex-col items-center text-center text-foreground">
        <Spinner size={32} />
        <p className="mt-5 text-[22px] font-semibold text-foreground">{title}</p>
        <p className="mt-2 text-[15px] leading-[1.4] text-muted">{message}</p>
        <p className="mt-4 text-[15px] font-semibold text-foreground tabular-nums">
          A sala espera mais {remainingSeconds}s
        </p>
      </div>
    </div>
  );
}

/** Destructive confirmation (showCognixDestructiveConfirm): quiet cancel, red confirm. */
export function MultiplayerConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      alert
      title={title}
      description={message}
      onClose={busy ? () => {} : onCancel}
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onCancel} disabled={busy} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant="danger" size="md" loading={busy} onClick={onConfirm} className="dark:text-background!">
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

/** Back arrow of the multiplayer pages (the app bar's leading button). */
export function MultiplayerBackButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Voltar"
      title="Voltar"
      className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low disabled:opacity-45"
    >
      <BackGlyph />
    </button>
  );
}

/** Refresh action of the lobbies' app bar, with its spinner while the room loads. */
export function MultiplayerRefreshButton({
  label,
  refreshing,
  onClick,
}: {
  label: string;
  refreshing: boolean;
  onClick: () => void;
}) {
  const text = refreshing ? "Atualizando..." : label;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      aria-label={text}
      title={text}
      className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low disabled:cursor-default"
    >
      {refreshing ? (
        <Spinner size={18} />
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      )}
    </button>
  );
}

/** Top row of a lobby page: back on the left, optional actions on the right. */
export function MultiplayerAppBar({ leading, actions }: { leading: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex h-11 items-center justify-between">
      {leading}
      {actions}
    </div>
  );
}

export function BackGlyph() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

export function CloseGlyph() {
  return (
    <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
