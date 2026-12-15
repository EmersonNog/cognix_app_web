"use client";

import type { ExamDates } from "@/src/modules/exam/model/exam-api";
import { inputClass } from "@/src/shared/view/components/cognix-ui";

/** "Data da prova" and "Data do resultado": native date inputs; clearing one stores null. */
export function ExamDatesFields({ value, onChange }: { value: ExamDates; onChange: (dates: ExamDates) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DateField
        id="exam-date"
        label="Data da prova"
        value={value.examDate}
        onChange={(examDate) => onChange({ ...value, examDate })}
      />
      <DateField
        id="exam-result-date"
        label="Data do resultado"
        hint="Opcional. Perguntamos como foi quando o resultado sair."
        min={value.examDate ?? undefined}
        value={value.resultDate}
        onChange={(resultDate) => onChange({ ...value, resultDate })}
      />
    </div>
  );
}

function DateField({
  id,
  label,
  hint,
  min,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  min?: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className="text-[14px] font-semibold text-foreground">
        {label}
      </label>
      <input
        id={id}
        type="date"
        min={min}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        className={inputClass}
      />
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}
