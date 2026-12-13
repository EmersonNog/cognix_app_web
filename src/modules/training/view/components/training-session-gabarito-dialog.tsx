"use client";

import { useState } from "react";
import { AnswerBubble } from "@/src/modules/training/view/components/training-session-answer-bubble";
import { Button, ChoiceChips } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/** Full answer sheet of a long simulado, with an "only errors" filter (training_results_gabarito.dart). */
export function GabaritoDialog({ outcomes, onClose }: { outcomes: (boolean | null)[]; onClose: () => void }) {
  const [filter, setFilter] = useState<"all" | "errors">("all");
  const all = outcomes.map((_, index) => index);
  const errors = all.filter((index) => outcomes[index] === false);
  const visible = filter === "errors" ? errors : all;

  return (
    <Dialog
      title="Gabarito"
      onClose={onClose}
      size="lg"
      footer={
        <Button variant="outline" size="md" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <ChoiceChips
        ariaLabel="Filtrar gabarito"
        options={[
          { value: "all", label: `Todas (${all.length})` },
          { value: "errors", label: `Erros (${errors.length})` },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {visible.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted">Nenhum erro neste simulado.</p>
      ) : (
        <div className="mt-2 grid grid-cols-5 justify-items-center gap-y-[18px] px-1 pb-2 pt-4">
          {visible.map((index) => {
            const outcome = outcomes[index];
            return (
              <AnswerBubble
                key={index}
                label={String(index + 1)}
                width={40}
                markedWhenWrong={false}
                penVariant={index}
                state={outcome === true ? "correct" : outcome === false ? "wrong" : "empty"}
              />
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
