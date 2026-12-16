"use client";

import { useRef, useState } from "react";
import styles from "@/src/modules/flashcards/view/screens/flashcards-screen.module.css";
import { useFlashcards } from "@/src/modules/flashcards/controller/use-flashcards";
import {
  FLASHCARD_FILTER_LABELS,
  flashcardDeckStatus,
  flashcardImageSrc,
  normalizeFlashcardSubject,
  type FlashcardDeckFilter,
  type FlashcardItem,
} from "@/src/modules/flashcards/model/flashcards-types";
import {
  Button,
  ButtonLink,
  Chevron,
  ChoiceChips,
  LoadingBlock,
  MessageBox,
  PageTitle,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/** Web twin of `TrainingFlashcardsScreen`: decks by subject, filters, create and delete. */
export function FlashcardsScreen() {
  const flashcards = useFlashcards();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteSubject, setDeleteSubject] = useState<string | null>(null);
  const [deckToReview, setDeckToReview] = useState<string | null>(null);

  const total = flashcards.cards.length;
  const subtitle = flashcards.locked
    ? "Cartões de pergunta e resposta para revisar a matéria."
    : total === 0
      ? "Crie cartões de pergunta e resposta para revisar."
      : `${total} ${total === 1 ? "cartão" : "cartões"} em ${flashcards.deckCount} ${flashcards.deckCount === 1 ? "baralho" : "baralhos"}`;

  if (deckToReview) {
    return (
      <FlashcardDeckScreen
        subject={deckToReview}
        cards={flashcards.cards.filter((card) => normalizeFlashcardSubject(card.subject) === deckToReview)}
        initialProgress={flashcards.progressBySubject[deckToReview] ?? null}
        onClose={() => setDeckToReview(null)}
        onProgress={(progress) => void flashcards.saveProgress(deckToReview, progress)}
      />
    );
  }

  const deleteTarget = deleteSubject ? flashcards.decks.find((deck) => deck.subject === deleteSubject) ?? null : null;

  return (
    <div>
      <PageTitle
        title="Flashcards"
        subtitle={subtitle}
        actions={
          !flashcards.loading && !flashcards.locked ? (
            <Button size="md" onClick={() => setCreateOpen(true)}>
              Criar flashcard
            </Button>
          ) : undefined
        }
      />

      {flashcards.error && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <MessageBox type="error">{flashcards.error}</MessageBox>
        </div>
      )}

      {flashcards.loading && <LoadingBlock label="Carregando flashcards…" />}

      {!flashcards.loading && flashcards.locked && (
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <p className="text-[17px] font-semibold text-foreground">Flashcards</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">
            Crie baralhos por matéria e revise no seu ritmo com um plano ativo.
          </p>
          <ButtonLink href="/assinatura" size="md" className="mt-4">
            Ver planos
          </ButtonLink>
        </div>
      )}

      {!flashcards.loading && !flashcards.locked && total === 0 && (
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <p className="text-[17px] font-semibold text-foreground">Nenhum baralho ainda</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">
            Cada matéria vira um baralho. Use o botão <strong>Criar flashcard</strong> para começar.
          </p>
        </div>
      )}

      {!flashcards.loading && !flashcards.locked && total > 0 && (
        <div className="max-w-4xl">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-semibold text-foreground">Seus baralhos</h2>
            </div>
            <span className="text-[14px] tabular-nums text-muted">{flashcards.deckCount}</span>
          </div>

          <div className="relative mb-3 max-w-xl">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              aria-label="Buscar matéria"
              placeholder="Buscar matéria"
              value={flashcards.search}
              onChange={(event) => flashcards.setSearch(event.target.value)}
              className={`${inputClass} pl-11`}
            />
          </div>

          <ChoiceChips
            ariaLabel="Filtrar baralhos"
            options={(Object.keys(FLASHCARD_FILTER_LABELS) as FlashcardDeckFilter[]).map((value) => ({
              value,
              label: FLASHCARD_FILTER_LABELS[value],
            }))}
            value={flashcards.filter}
            onChange={flashcards.setFilter}
          />

          <div className="mt-4 border-t border-border">
            {flashcards.decks.length === 0 ? (
              <div className="grid justify-items-center py-10 text-center">
                <p className="text-[17px] font-semibold text-foreground">Nenhum baralho encontrado</p>
                <p className="mt-1 text-[15px] text-muted">Tente outra busca ou outro filtro.</p>
              </div>
            ) : (
              flashcards.decks.map((deck) => {
                const progress = flashcards.progressBySubject[deck.subject];
                const reviewed = Math.max(0, Math.min(deck.cards.length, progress?.currentIndex ?? 0));
                return (
                  <div key={deck.subject} className="flex items-center gap-3 border-b border-border last:border-b-0">
                    <button
                      type="button"
                      onClick={() => setDeckToReview(deck.subject)}
                      className="flex min-w-0 flex-1 items-center gap-4 py-4 text-left transition hover:bg-surface-low"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-surface-container text-foreground" aria-hidden>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="5" width="15" height="14" rx="2" />
                          <path d="M7 3h12a2 2 0 0 1 2 2v12" />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-semibold text-foreground">{deck.subject}</span>
                        <span className="mt-0.5 block text-[14px] text-muted">
                          {flashcardDeckStatus(deck.cards.length, reviewed)}
                        </span>
                      </span>
                      <Chevron />
                    </button>
                    <button
                      type="button"
                      aria-label={`Apagar baralho ${deck.subject}`}
                      title="Apagar baralho"
                      onClick={() => setDeleteSubject(deck.subject)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-low hover:text-danger"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                      </svg>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {createOpen && (
        <CreateFlashcardDialog
          savedSubjects={Array.from(new Set(flashcards.cards.map((card) => card.subject.trim()).filter((s) => s && s !== "Sem matéria")))}
          onClose={() => setCreateOpen(false)}
          onCreate={async (input) => {
            const created = await flashcards.create(input);
            if (created) setCreateOpen(false);
            return created;
          }}
        />
      )}

      {deleteTarget && (
        <Dialog
          title="Apagar o baralho?"
          description={
            deleteTarget.cards.length === 1
              ? `O cartão de ${deleteTarget.subject} será apagado.`
              : `Os ${deleteTarget.cards.length} cartões de ${deleteTarget.subject} serão apagados.`
          }
          onClose={() => setDeleteSubject(null)}
          alert
          footer={
            <>
              <Button variant="ghost" size="md" onClick={() => setDeleteSubject(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={async () => {
                  const subject = deleteTarget.subject;
                  setDeleteSubject(null);
                  await flashcards.removeDeck(subject);
                }}
              >
                Apagar
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}

function CreateFlashcardDialog({
  savedSubjects,
  onClose,
  onCreate,
}: {
  savedSubjects: string[];
  onClose: () => void;
  onCreate: (input: {
    subject: string;
    frontText: string;
    backText: string;
    frontImageBase64?: string;
    backImageBase64?: string;
  }) => Promise<boolean>;
}) {
  const [subject, setSubject] = useState("");
  const [frontText, setFrontText] = useState("");
  const [backText, setBackText] = useState("");
  const [frontImage, setFrontImage] = useState("");
  const [backImage, setBackImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const typed = subject.trim().toLowerCase();
  const suggestions = savedSubjects
    .filter((saved) => {
      const value = saved.toLowerCase();
      return value !== typed && (typed.length === 0 || value.includes(typed));
    })
    .slice(0, 6);
  const canCreate = frontText.trim().length > 0 && backText.trim().length > 0 && !saving;

  async function pickImage(file: File | null, setter: (value: string) => void) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setLocalError("Use uma imagem PNG, JPEG ou WebP.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setLocalError("Imagem muito grande. O limite é 6 MB.");
      return;
    }
    const base64 = await fileToBase64(file);
    setter(base64);
    setLocalError(null);
  }

  return (
    <Dialog
      title="Novo flashcard"
      onClose={onClose}
      closeButton
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="md"
            loading={saving}
            disabled={!canCreate}
            onClick={async () => {
              if (!canCreate) return;
              setSaving(true);
              setLocalError(null);
              const ok = await onCreate({
                subject: subject.trim(),
                frontText: frontText.trim(),
                backText: backText.trim(),
                frontImageBase64: frontImage,
                backImageBase64: backImage,
              });
              setSaving(false);
              if (!ok) setLocalError("Não foi possível salvar esse flashcard agora.");
            }}
          >
            Criar flashcard
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        {localError && <MessageBox type="error">{localError}</MessageBox>}

        <label className="grid gap-1.5">
          <span className="text-[16px] font-semibold text-foreground">Matéria</span>
          <span className="text-[13px] text-muted">Opcional. Cada matéria vira um baralho.</span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Ex.: Biologia"
            className="h-12 w-full rounded-[14px] border border-border bg-surface px-3.5 text-[16px] text-foreground outline-none placeholder:text-muted focus:border-foreground"
          />
        </label>

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((saved) => (
              <button
                key={saved}
                type="button"
                onClick={() => setSubject(saved)}
                className="rounded-[14px] border border-border px-3 py-2 text-[14px] font-semibold text-foreground transition hover:bg-surface-low"
              >
                {saved}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-2">
          <label className="grid gap-1.5">
            <span className="text-[16px] font-semibold text-foreground">Pergunta</span>
            <textarea
              value={frontText}
              onChange={(event) => setFrontText(event.target.value)}
              rows={3}
              placeholder="Ex.: Qual é a capital da França?"
              className="min-h-[92px] w-full resize-y rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[16px] leading-[1.45] text-foreground outline-none placeholder:text-muted focus:border-foreground"
            />
          </label>
          <input
            ref={frontInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => void pickImage(event.target.files?.[0] ?? null, setFrontImage)}
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => frontInputRef.current?.click()}
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-foreground"
            >
              {frontImage ? "Imagem escolhida · trocar" : "Adicionar imagem"}
            </button>
            {frontImage && (
              <button type="button" onClick={() => setFrontImage("")} className="text-[13px] text-muted underline-offset-4 hover:underline">
                Remover
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-2">
          <label className="grid gap-1.5">
            <span className="text-[16px] font-semibold text-foreground">Resposta</span>
            <textarea
              value={backText}
              onChange={(event) => setBackText(event.target.value)}
              rows={3}
              placeholder="Ex.: Paris"
              className="min-h-[92px] w-full resize-y rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[16px] leading-[1.45] text-foreground outline-none placeholder:text-muted focus:border-foreground"
            />
          </label>
          <input
            ref={backInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => void pickImage(event.target.files?.[0] ?? null, setBackImage)}
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => backInputRef.current?.click()}
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-foreground"
            >
              {backImage ? "Imagem escolhida · trocar" : "Adicionar imagem"}
            </button>
            {backImage && (
              <button type="button" onClick={() => setBackImage("")} className="text-[13px] text-muted underline-offset-4 hover:underline">
                Remover
              </button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

async function fileToBase64(file: File): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("read-failed"));
  reader.onload = () => {
    const result = typeof reader.result === "string" ? reader.result : "";
    const comma = result.indexOf(",");
    resolve(comma >= 0 ? result.slice(comma + 1) : result);
  };
  reader.readAsDataURL(file);
  return promise;
}

/** Web twin of `TrainingFlashcardDeckScreen`: flip card, mark right/wrong and persist deck progress. */
function FlashcardDeckScreen({
  subject,
  cards,
  initialProgress,
  onClose,
  onProgress,
}: {
  subject: string;
  cards: FlashcardItem[];
  initialProgress: { currentIndex: number; correctCount: number; wrongCount: number } | null;
  onClose: () => void;
  onProgress: (progress: { subject: string; currentIndex: number; correctCount: number; wrongCount: number }) => void;
}) {
  const total = cards.length;
  const [currentIndex, setCurrentIndex] = useState(Math.min(Math.max(0, initialProgress?.currentIndex ?? 0), total));
  const [correctCount, setCorrectCount] = useState(Math.min(Math.max(0, initialProgress?.correctCount ?? 0), total));
  const [wrongCount, setWrongCount] = useState(Math.min(Math.max(0, initialProgress?.wrongCount ?? 0), total));
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState<"correct" | "wrong" | null>(null);

  const finished = currentIndex >= total;
  const card = finished ? null : cards[currentIndex];
  const progressLabel = `${finished ? total : currentIndex + 1} de ${total}`;

  function advance(correct: boolean) {
    if (leaving || finished) return;
    setLeaving(correct ? "correct" : "wrong");
    const nextIndex = Math.min(total, currentIndex + 1);
    const nextCorrect = correct ? correctCount + 1 : correctCount;
    const nextWrong = correct ? wrongCount : wrongCount + 1;
    window.setTimeout(() => {
      setCurrentIndex(nextIndex);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);
      setFlipped(false);
      setLeaving(null);
      onProgress({ subject, currentIndex: nextIndex, correctCount: nextCorrect, wrongCount: nextWrong });
    }, 280);
  }

  function restart() {
    setCurrentIndex(0);
    setCorrectCount(0);
    setWrongCount(0);
    setFlipped(false);
    onProgress({ subject, currentIndex: 0, correctCount: 0, wrongCount: 0 });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center gap-1.5 rounded-[12px] px-2 text-[14px] font-semibold text-foreground transition hover:bg-surface-low"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Baralhos
        </button>
        <span className="text-[15px] tabular-nums text-muted">{progressLabel}</span>
      </div>

      <div className="mb-5 h-2 overflow-hidden rounded-full bg-surface-high">
        <div
          className="h-full rounded-full bg-foreground transition-[width] duration-300"
          style={{ width: `${total > 0 ? (Math.min(currentIndex, total) / total) * 100 : 0}%` }}
        />
      </div>

      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="min-w-0 truncate text-[22px] font-semibold text-foreground">{subject}</h1>
        <span className="text-[14px] text-muted">
          {correctCount} {correctCount === 1 ? "acerto" : "acertos"} · {wrongCount} {wrongCount === 1 ? "erro" : "erros"}
        </span>
      </div>

      {finished ? (
        <div className="rounded-[20px] border border-border bg-surface-low p-6">
          <p className="text-[20px] font-semibold text-foreground">Baralho concluído</p>
          <p className="mt-1 text-[15px] text-muted">
            Você revisou {total} {total === 1 ? "cartão" : "cartões"}: {correctCount} {correctCount === 1 ? "acerto" : "acertos"} e{" "}
            {wrongCount} {wrongCount === 1 ? "erro" : "erros"}.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="md" onClick={restart}>
              Revisar de novo
            </Button>
            <Button variant="outline" size="md" onClick={onClose}>
              Voltar aos baralhos
            </Button>
          </div>
        </div>
      ) : (
        card && (
          <div className="max-w-2xl">
            {leaving && (
              <div
                className={`pointer-events-none fixed inset-0 z-40 flex items-center justify-center text-[80px] font-bold ${
                  leaving === "correct" ? "text-success" : "text-danger"
                }`}
                aria-hidden
              >
                {leaving === "correct" ? "✓" : "✕"}
              </div>
            )}
            <div
              className={`mx-auto w-full select-none ${leaving === "correct" ? styles.leaveCorrect : leaving === "wrong" ? styles.leaveWrong : ""}`}
              style={{ perspective: "1200px" }}
            >
              <button
                type="button"
                onClick={() => !leaving && setFlipped((value) => !value)}
                className={`${styles.flip} relative block min-h-[360px] w-full text-left transition-transform duration-500 focus-visible:outline-none`}
                style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
                aria-label={flipped ? "Ver pergunta" : "Ver resposta"}
              >
                <span className={`${styles.face} flex h-full min-h-[360px] w-full flex-col rounded-[20px] border border-border bg-surface p-6`}>
                  <span className="text-[14px] text-muted">Pergunta</span>
                  {card.frontImageBase64 && (
                    // eslint-disable-next-line @next/next/no-img-element -- base64 card image
                    <img
                      src={flashcardImageSrc(card.frontImageBase64)}
                      alt=""
                      className="mt-4 h-[180px] w-full rounded-[14px] object-cover"
                    />
                  )}
                  <span className="flex flex-1 items-center justify-center py-6 text-center">
                    <span className={`block font-semibold leading-[1.25] text-foreground ${card.frontImageBase64 ? "text-[20px]" : "text-[26px]"}`}>
                      {card.frontText}
                    </span>
                  </span>
                  <span className="text-center text-[14px] text-muted">Clique para ver a resposta</span>
                </span>

                <span className={`${styles.face} ${styles.faceBack} absolute inset-0 flex h-full min-h-[360px] w-full flex-col rounded-[20px] border border-border bg-surface p-6`}>
                  <span className="text-[14px] text-muted">Resposta</span>
                  {card.backImageBase64 && (
                    // eslint-disable-next-line @next/next/no-img-element -- base64 card image
                    <img
                      src={flashcardImageSrc(card.backImageBase64)}
                      alt=""
                      className="mt-4 h-[180px] w-full rounded-[14px] object-cover"
                    />
                  )}
                  <span className="flex flex-1 items-center justify-center py-6 text-center">
                    <span className={`block font-semibold leading-[1.25] text-foreground ${card.backImageBase64 ? "text-[20px]" : "text-[26px]"}`}>
                      {card.backText}
                    </span>
                  </span>
                  <span className="text-center text-[14px] text-muted">Clique para ver a pergunta</span>
                </span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button variant="outline" size="lg" disabled={leaving !== null} onClick={() => advance(false)}>
                Errei
              </Button>
              <Button size="lg" disabled={leaving !== null} onClick={() => advance(true)}>
                Acertei
              </Button>
            </div>
            <p className="mt-3 text-center text-[13px] text-muted">
              Vire o cartão para lembrar a resposta antes de marcar.
            </p>
          </div>
        )
      )}
    </div>
  );
}
