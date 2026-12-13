import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import { FOCUS_MODES, shortPriorityName } from "@/src/modules/study-plan/model/study-plan-options";

/**
 * Priority chips shared by the study plan and the first-access setup
 * (StudyPlanOptionChip): free-width, grafite when chosen, disabled once
 * MAX_PRIORITY_DISCIPLINES are chosen.
 */
export function PriorityChips({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (option: string) => void;
}) {
  const count = selected.length;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = selected.includes(option);
        const enabled = isSelected || count < MAX_PRIORITY_DISCIPLINES;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isSelected}
            aria-label={option}
            title={option}
            disabled={!enabled}
            onClick={() => onToggle(option)}
            className={`h-11 rounded-[14px] border-[1.5px] px-3.5 text-[15px] font-semibold transition ${
              isSelected
                ? "border-foreground bg-foreground text-background"
                : enabled
                  ? "border-border text-foreground hover:bg-surface-low"
                  : "cursor-not-allowed border-border text-muted opacity-50"
            }`}
          >
            {shortPriorityName(option)}
          </button>
        );
      })}
    </div>
  );
}

/** "O que pesa mais no seu progresso?": the three focus modes as radio rows (StudyPlanFocusRow). */
export function FocusModePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Foco do plano" className="divide-y divide-border">
      {FOCUS_MODES.map((f) => (
        <FocusRow
          key={f.value}
          title={f.label}
          description={f.desc}
          selected={value === f.value}
          onSelect={() => onChange(f.value)}
        />
      ))}
    </div>
  );
}

/** Radio-style row: the marker is an answer-sheet oval, filled when chosen. */
function FocusRow({
  title,
  description,
  selected,
  onSelect,
}: {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex w-full items-center gap-4 py-3.5 text-left transition hover:bg-surface-low"
    >
      <span
        className={`flex h-5 w-7 shrink-0 items-center justify-center rounded-[50%] border-[1.5px] border-foreground ${
          selected ? "bg-foreground text-background" : "bg-transparent"
        }`}
      >
        {selected && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[17px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] text-muted">{description}</span>
      </span>
    </button>
  );
}
