"use client";

import { useEffect, useState } from "react";
import { auth } from "@/src/lib/firebase";
import { useExamGoal } from "@/src/modules/exam/controller/use-exam-goal";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { examDatesError, type ExamDates } from "@/src/modules/exam/model/exam-api";
import { examCountdownLabel, type ExamGoal } from "@/src/modules/exam/model/exam-types";
import { ExamDatesFields } from "@/src/modules/exam/view/components/exam-dates-fields";
import { Button, MessageBox, SectionTitle, TextAction } from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

/** "Sua prova" on the study plan: exam and result dates, editable (`PUT /users/exam-goal`). */
export function ExamGoalSection() {
  const goal = useExamGoal();
  const loaded = goal.goal !== undefined;

  // "Cadastrar próxima data" links to /plano#sua-prova, which appears only after loading.
  useEffect(() => {
    if (loaded && window.location.hash === "#sua-prova") {
      document.getElementById("sua-prova")?.scrollIntoView({ block: "start" });
    }
  }, [loaded]);

  return (
    <section id="sua-prova" className="mt-7 scroll-mt-6 border-t border-border pt-7">
      {goal.goal === undefined ? (
        <>
          <SectionTitle title="Sua prova" />
          <div className="flex justify-center py-4 text-foreground">
            <Spinner size={24} />
          </div>
        </>
      ) : goal.goal === null ? (
        <>
          <SectionTitle title="Sua prova" />
          <p className="text-[15px] text-muted">Não foi possível carregar as datas da sua prova agora.</p>
        </>
      ) : (
        <ExamGoalForm
          goal={goal.goal}
          saving={goal.saving}
          saveError={goal.saveError}
          onSave={goal.saveDates}
        />
      )}
    </section>
  );
}

function ExamGoalForm({
  goal,
  saving,
  saveError,
  onSave,
}: {
  goal: ExamGoal;
  saving: boolean;
  saveError: boolean;
  onSave: (dates: ExamDates) => Promise<boolean>;
}) {
  const uid = auth.currentUser?.uid ?? null;
  const exam = useStudyExam(uid)?.exam ?? null;
  const [draft, setDraft] = useState<ExamDates>({ examDate: goal.examDate, resultDate: goal.resultDate });
  const [saved, setSaved] = useState(false);
  const error = examDatesError(draft);
  const dirty = draft.examDate !== goal.examDate || draft.resultDate !== goal.resultDate;
  const countdown = exam ? examCountdownLabel(goal.daysToExam, exam) : null;

  async function save(dates: ExamDates) {
    setSaved(false);
    if (await onSave(dates)) {
      setDraft(dates);
      setSaved(true);
    }
  }

  return (
    <>
      <SectionTitle
        title="Sua prova"
        subtitle={countdown ?? (goal.examDate ? undefined : "Cadastre a data da prova para acompanhar a contagem.")}
      />
      <ExamDatesFields
        value={draft}
        onChange={(dates) => {
          setSaved(false);
          setDraft(dates);
        }}
      />
      <div className="mt-5 grid gap-3">
        {error && <MessageBox type="error">{error}</MessageBox>}
        {saveError && <MessageBox type="error">Não foi possível salvar as datas. Tente de novo.</MessageBox>}
        {saved && !dirty && <MessageBox type="success">Datas salvas.</MessageBox>}
        <div className="flex flex-wrap items-center gap-4">
          <Button size="md" disabled={!dirty || error !== null} loading={saving} onClick={() => void save(draft)}>
            Salvar datas
          </Button>
          {(goal.examDate || goal.resultDate) && (
            <TextAction disabled={saving} onClick={() => void save({ examDate: null, resultDate: null })}>
              Ainda não sei
            </TextAction>
          )}
        </div>
      </div>
    </>
  );
}
