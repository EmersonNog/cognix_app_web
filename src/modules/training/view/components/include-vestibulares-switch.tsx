import { MessageBox } from "@/src/shared/view/components/cognix-ui";

/**
 * "Incluir vestibulares" row (lib/widgets/exam/include_vestibulares_switch.dart,
 * bordered variant): icon tile, title, caption and a switch; the whole row toggles.
 */
export function IncludeVestibularesSwitch({
  enabled,
  saving,
  error,
  onToggle,
}: {
  enabled: boolean;
  saving: boolean;
  error: string;
  onToggle: () => void;
}) {
  return (
    <div className="grid gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-busy={saving || undefined}
        disabled={saving}
        onClick={onToggle}
        className="flex w-full items-center gap-4 rounded-[14px] border border-border py-3 pl-4 pr-3 text-left transition hover:bg-surface-low disabled:cursor-wait"
      >
        {/* CognixIconTile: lime when on, quiet outline (neutral tone) when off. */}
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] transition-colors ${
            enabled ? "border-transparent bg-highlight text-on-highlight" : "border-surface-high text-foreground"
          }`}
          aria-hidden
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 7v12a1 1 0 0 0 1 1h12" />
            <rect x="8" y="3" width="13" height="13" rx="1.5" />
            <line x1="14.5" y1="6.5" x2="14.5" y2="12.5" />
            <line x1="11.5" y1="9.5" x2="17.5" y2="9.5" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold text-foreground">Incluir vestibulares</span>
          <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">
            +3.164 questões (Fuvest, Unicamp, UFPR, Mackenzie)
          </span>
        </span>
        <span
          className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors ${
            enabled ? "bg-highlight" : "bg-surface-high"
          } ${saving ? "opacity-60" : ""}`}
          aria-hidden
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full transition-[left,background-color] ${
              enabled ? "left-[24px] bg-on-highlight" : "left-1 bg-muted"
            }`}
          />
        </span>
      </button>
      {error && <MessageBox type="error">{error}</MessageBox>}
    </div>
  );
}
