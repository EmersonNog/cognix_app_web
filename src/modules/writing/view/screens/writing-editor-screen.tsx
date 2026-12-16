"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { useWritingEditor } from "@/src/modules/writing/controller/use-writing-editor";
import {
  fetchWritingSubmissionDetail,
  fetchWritingSubmissions,
  fetchWritingThemes,
  scanWritingImage,
} from "@/src/modules/writing/model/writing-api";
import {
  writingImageNeedsReview,
  type WritingDraft,
  type WritingFeedback,
  type WritingImageScanResult,
  type WritingTheme,
} from "@/src/modules/writing/model/writing-types";
import {
  Button,
  ButtonLink,
  LoadingBlock,
  MessageBox,
  PageTitle,
  SectionTitle,
  Stat,
  StatRow,
} from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";
import { Spinner } from "@/src/shared/view/components/spinner";
import {
  WRITING_ANALYSIS_STEPS,
  WRITING_SCAN_STEPS,
  WritingAiLoadingScreen,
} from "@/src/modules/writing/view/components/writing-ai-loading-screen";
import { WritingBackLink } from "@/src/modules/writing/view/components/writing-back-button";

interface Props {
  themeId: string;
  imageScan: boolean;
  versionId: string | null;
}

/** Web twin of `WritingEditorScreen`: outline, final text, checklist and correction. */
export function WritingEditorScreen({ themeId, imageScan, versionId }: Props) {
  const [theme, setTheme] = useState<WritingTheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchWritingThemes({ limit: 50, offset: 0 })
      .then((data) => {
        if (cancelled) return;
        setTheme(data.items.find((item) => item.id === themeId) ?? data.monthlyTheme ?? null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.isSubscriptionRequired) setLocked(true);
        else setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [themeId]);

  if (loading) {
    return (
      <div>
        <BackLinks themeId={themeId} mode={imageScan ? "foto" : "manual"} />
        <LoadingBlock label="Abrindo editor…" />
      </div>
    );
  }

  if (locked) {
    return (
      <div>
        <BackLinks themeId={themeId} mode={imageScan ? "foto" : "manual"} />
        <PageTitle title="Redação" subtitle="A correção está disponível com um plano ativo." />
        <ButtonLink href="/assinatura" size="md">Ver planos</ButtonLink>
      </div>
    );
  }

  if (failed || !theme) {
    return (
      <div>
        <BackLinks themeId={themeId} mode={imageScan ? "foto" : "manual"} />
        <PageTitle title="Tema não encontrado" subtitle="Escolha outro tema para escrever." />
        <ButtonLink href="/redacao" size="md">Ver temas</ButtonLink>
      </div>
    );
  }

  return <WritingEditor theme={theme} imageScan={imageScan} versionId={versionId} />;
}

function WritingEditor({
  theme,
  imageScan,
  versionId,
}: {
  theme: WritingTheme;
  imageScan: boolean;
  versionId: string | null;
}) {
  const parsedVersionId = versionId ? Number.parseInt(versionId, 10) : NaN;
  const [initialDraft, setInitialDraft] = useState<WritingDraft | null>(null);
  const [draftLoading, setDraftLoading] = useState(Number.isFinite(parsedVersionId));
  // Bumped on "Reescrever" so the editor restarts from the corrected draft, like the app.
  const [editorKey, setEditorKey] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(parsedVersionId)) return;
    let cancelled = false;
    fetchWritingSubmissions({ limit: 50, offset: 0 })
      .then(async (list) => {
        for (const item of list.items) {
          const detail = await fetchWritingSubmissionDetail(item.id, { versionsLimit: 50, versionsOffset: 0 });
          const version = detail.versions.find((candidate) => candidate.id === parsedVersionId);
          if (version && !cancelled) {
            setInitialDraft({
              theme,
              thesis: version.thesis,
              repertoire: version.repertoire,
              argumentOne: version.argumentOne,
              argumentTwo: version.argumentTwo,
              intervention: version.intervention,
              finalText: version.finalText,
              submissionId: item.id,
            });
            return;
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setDraftLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [parsedVersionId, theme]);

  if (draftLoading) return <LoadingBlock label="Abrindo versão…" />;

  return (
    <WritingEditorBody
      key={editorKey}
      theme={theme}
      imageScan={imageScan}
      initialDraft={initialDraft}
      onRewrite={(draft) => {
        setInitialDraft(draft);
        setEditorKey((current) => current + 1);
      }}
    />
  );
}

function WritingEditorBody({
  theme,
  imageScan,
  initialDraft,
  onRewrite,
}: {
  theme: WritingTheme;
  imageScan: boolean;
  initialDraft: WritingDraft | null;
  onRewrite: (draft: WritingDraft) => void;
}) {
  const editor = useWritingEditor(theme, initialDraft);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanReview, setScanReview] = useState<WritingImageScanResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const completedCount = editor.checklist.filter((item) => item.completed).length;
  const statusLabel = imageScan ? "texto" : "checklist";
  const statusValue = imageScan ? (editor.finalText.trim() === "" ? "–" : "Lido") : `${completedCount}/${editor.checklist.length}`;

  async function handleFile(file: File | null) {
    if (!file) return;
    setScanning(true);
    setScanError(null);
    try {
      const result = await scanWritingImage(file);
      if (!result.text.trim()) {
        setScanError("A IA não conseguiu encontrar texto nessa imagem. Tente outra foto.");
        return;
      }
      if (result.text.trim().length === 0) return;
      setScanReview(result);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isSubscriptionRequired) {
        setScanError("A leitura de foto está disponível com um plano ativo.");
      } else {
        setScanError("Não foi possível escanear a redação agora.");
      }
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const feedback = editor.feedback;
  if (feedback) {
    return (
      <WritingResult
        theme={theme}
        imageScan={imageScan}
        feedback={feedback}
        onRewrite={() =>
          // The next correction becomes a new version of this submission.
          onRewrite({ ...editor.draft, submissionId: feedback.submissionId ?? editor.draft.submissionId })
        }
      />
    );
  }

  return (
    <div>
      <BackLinks themeId={theme.id} mode={imageScan ? "foto" : "manual"} />
      <PageTitle title={imageScan ? "Redação por foto" : "Sua redação"} subtitle={theme.title} />

      <div className="max-w-3xl">
        <StatRow>
          <Stat value={String(editor.wordCount)} label="palavras" />
          <Stat value={String(editor.paragraphCount)} label="parágrafos" />
          <Stat value={statusValue} label={statusLabel} />
        </StatRow>

        <div className="my-6 border-t border-border" />

        {imageScan ? (
          <ImageScanSection
            scanning={scanning}
            hasText={editor.finalText.trim().length > 0}
            scanningError={scanError}
            onChoose={() => fileInputRef.current?.click()}
          />
        ) : (
          <>
            <SectionTitle
              title="Roteiro"
              subtitle="Organize as ideias antes de escrever o texto final."
            />
            <div className="grid gap-4">
              <OutlineField
                label="Tese"
                hint="Qual é a posição central do seu texto?"
                value={editor.thesis}
                onChange={editor.setThesis}
              />
              <OutlineField
                label="Repertório"
                hint="Lei, dado, autor, obra ou acontecimento."
                value={editor.repertoire}
                onChange={editor.setRepertoire}
              />
              <OutlineField
                label="Argumento 1"
                hint="Desenvolva o primeiro ponto com clareza."
                value={editor.argumentOne}
                onChange={editor.setArgumentOne}
              />
              <OutlineField
                label="Argumento 2"
                hint="Um segundo ponto que complete o primeiro."
                value={editor.argumentTwo}
                onChange={editor.setArgumentTwo}
              />
              <OutlineField
                label="Proposta de intervenção"
                hint="Agente, ação, meio, finalidade e detalhamento."
                value={editor.intervention}
                onChange={editor.setIntervention}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="md"
                loading={editor.checklistStatus === "checking"}
                onClick={() => void editor.composeFromOutline()}
              >
                {editor.checklistStatus === "checking"
                  ? "Montando e avaliando…"
                  : "Montar o texto com o roteiro"}
              </Button>
            </div>

            <div className="my-6 border-t border-border" />
            <SectionTitle
              title="Texto final"
              subtitle="O texto é montado a partir do roteiro. Use o botão acima para gerar ou atualizar."
            />
          </>
        )}

        {imageScan ? (
          editor.finalText.trim().length > 0 ? (
            <FinalTextField value={editor.finalText} onChange={editor.setFinalText} />
          ) : (
            <div className="rounded-[20px] border border-border bg-surface-low p-5 text-[15px] text-muted">
              Depois da foto, você revisa aqui o que a IA leu antes da correção.
            </div>
          )
        ) : (
          <FinalTextField
            value={editor.finalText}
            onChange={editor.setFinalText}
            readOnly
            placeholder="Clique em “Montar o texto com o roteiro” para gerar o texto final."
          />
        )}

        {!imageScan && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle
              title="Checklist"
              count={
                editor.checklistStatus === "pending"
                  ? undefined
                  : editor.checklistStatus === "checking"
                    ? "avaliando…"
                    : `${completedCount} de ${editor.checklist.length}`
              }
              subtitle={
                editor.checklistStatus === "pending"
                  ? "Clique em “Montar o texto com o roteiro” para a IA avaliar os itens."
                  : editor.checklistStatus === "checking"
                    ? "A IA está avaliando o seu roteiro…"
                    : "Avaliado pela IA ao montar o texto. Edite o roteiro para avaliar de novo."
              }
            />
            {editor.checklistError && (
              <div className="mb-3">
                <MessageBox type="info">{editor.checklistError}</MessageBox>
              </div>
            )}
            <div className="mt-2 border-t border-border" aria-busy={editor.checklistStatus === "checking"}>
              {editor.checklist.map((item) => (
                <CheckRow
                  key={item.label}
                  label={item.label}
                  helper={item.helper}
                  completed={item.completed}
                  pending={editor.checklistStatus === "pending" || editor.checklistStatus === "checking"}
                />
              ))}
            </div>
          </>
        )}

        {editor.requiresSubscription && (
          <div className="mt-5">
            <MessageBox type="error">
              A correção de redação está disponível com um plano ativo.{" "}
              <Link href="/assinatura" className="font-semibold underline underline-offset-4">
                Ver planos
              </Link>
            </MessageBox>
          </div>
        )}

        {editor.error && (
          <div className="mt-5">
            <MessageBox type="error">{editor.error}</MessageBox>
          </div>
        )}

        <div className="mt-6">
          <Button size="lg" block loading={editor.analyzing} disabled={!editor.canAnalyze} onClick={() => void editor.analyze()}>
            {editor.analyzing ? "Corrigindo redação…" : "Corrigir redação"}
          </Button>
          {editor.analysisHint && (
            <p className="mt-3 text-center text-[14px] text-muted">{editor.analysisHint}</p>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          capture="environment"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
        />

        {scanReview && (
          <ScanReviewDialog
            result={scanReview}
            onCancel={() => setScanReview(null)}
            onUse={(textValue) => {
              editor.applyImageText(textValue);
              setScanReview(null);
            }}
          />
        )}

        {(editor.analyzing || scanning) && (
          <WritingAiLoadingScreen
            title={scanning ? "Lendo sua redação" : "Corrigindo sua redação"}
            subtitle={
              scanning
                ? "A IA está transformando a foto em texto."
                : "A IA está avaliando tema, estrutura e competências."
            }
            steps={scanning ? WRITING_SCAN_STEPS : WRITING_ANALYSIS_STEPS}
          />
        )}
      </div>
    </div>
  );
}

function BackLinks({ themeId, mode }: { themeId: string; mode: "manual" | "foto" }) {
  const switchTarget = mode === "foto" ? "manual" : "foto";
  const switchLabel = switchTarget === "foto" ? "Enviar foto" : "Digitar no site";
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <WritingBackLink href={`/redacao/tema?id=${encodeURIComponent(themeId)}`} label="Tema" />
      <Link
        href={`/redacao/editor?tema=${encodeURIComponent(themeId)}&modo=${switchTarget}`}
        className="inline-flex h-11 items-center gap-2 rounded-[14px] border border-border bg-surface px-4 text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
      >
        {switchTarget === "foto" ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        )}
        Trocar para: {switchLabel}
      </Link>
    </div>
  );
}

function OutlineField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[16px] font-semibold text-foreground">{label}</span>
      <span className="text-[13px] text-muted">{hint}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        placeholder={hint}
        className="min-h-[92px] w-full resize-y rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[16px] leading-[1.45] text-foreground outline-none transition placeholder:text-muted focus:border-foreground"
      />
    </label>
  );
}

function FinalTextField({
  value,
  onChange,
  readOnly = false,
  placeholder = "Escreva ou cole a redação aqui.",
}: {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[14px] font-semibold text-foreground">Texto final</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        readOnly={readOnly}
        aria-readonly={readOnly}
        rows={14}
        placeholder={placeholder}
        className={`min-h-[360px] w-full resize-y rounded-[14px] border border-border px-4 py-3.5 font-[family-name:var(--font-reading)] text-[16px] leading-[1.55] text-foreground outline-none transition placeholder:text-muted focus:border-foreground ${
          readOnly ? "cursor-default bg-surface-low focus:border-border" : "bg-surface"
        }`}
      />
    </label>
  );
}

function CheckRow({
  label,
  helper,
  completed,
  pending = false,
}: {
  label: string;
  helper: string;
  completed: boolean;
  pending?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3.5 border-b border-border py-3 last:border-b-0 ${pending ? "opacity-55" : ""}`}>
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${
          completed
            ? "border-foreground bg-foreground text-background"
            : pending
              ? "border-border bg-surface-container"
              : "border-muted/60 border-[1.5px]"
        }`}
        aria-hidden
      >
        {completed && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-foreground">{label}</span>
        <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">{helper}</span>
      </span>
    </div>
  );
}

function ImageScanSection({
  scanning,
  hasText,
  scanningError,
  onChoose,
}: {
  scanning: boolean;
  hasText: boolean;
  scanningError: string | null;
  onChoose: () => void;
}) {
  return (
    <div>
      <SectionTitle
        title="Foto da redação"
        subtitle="Escolha uma foto ou tire uma foto pelo celular. Depois revise o texto lido."
      />
      <Button variant="outline" size="md" disabled={scanning} onClick={onChoose}>
        {scanning ? <Spinner size={18} /> : null}
        {scanning ? "Lendo a foto…" : hasText ? "Enviar outra foto" : "Enviar foto"}
      </Button>
      {scanningError && (
        <div className="mt-4">
          <MessageBox type="error">{scanningError}</MessageBox>
        </div>
      )}
      <p className="mt-4 text-[13px] leading-[1.45] text-muted">
        A foto é enviada à IA só para virar texto e não fica guardada no Cognix.
      </p>
    </div>
  );
}

function ScanReviewDialog({
  result,
  onCancel,
  onUse,
}: {
  result: WritingImageScanResult;
  onCancel: () => void;
  onUse: (value: string) => void;
}) {
  const [value, setValue] = useState(result.text);
  const percent = Math.round(result.confidence * 100);
  const needsReview = writingImageNeedsReview(result);
  return (
    <Dialog
      title="Revise o texto lido"
      description="A IA pode errar palavras em fotos tremidas ou com letra difícil."
      onClose={onCancel}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onCancel}>
            Cancelar
          </Button>
          <Button size="md" onClick={() => onUse(value)}>
            Usar este texto
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <div>
          <p className="text-[14px] font-semibold text-foreground">
            {needsReview
              ? `Leitura com ${percent}% de confiança: revise com atenção.`
              : `Leitura com ${percent}% de confiança.`}
          </p>
          {result.warnings.length > 0 && (
            <ul className="mt-1.5 grid gap-1 text-[13px] leading-[1.35] text-muted">
              {result.warnings.map((warning) => (
                <li key={warning}>• {warning}</li>
              ))}
            </ul>
          )}
        </div>
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          rows={10}
          className="max-h-[45vh] min-h-[220px] w-full resize-y rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground outline-none focus:border-foreground"
        />
      </div>
    </Dialog>
  );
}

/** Web twin of `WritingResultScreen`: score, competencies, checklist and rewrite suggestions. */
function WritingResult({
  theme,
  imageScan,
  feedback,
  onRewrite,
}: {
  theme: WritingTheme;
  imageScan: boolean;
  feedback: WritingFeedback;
  onRewrite: () => void;
}) {
  const met = feedback.checklist.filter((item) => item.completed).length;
  return (
    <div>
      <BackLinks themeId={theme.id} mode={imageScan ? "foto" : "manual"} />
      <PageTitle title="Correção" subtitle={theme.title} />

      <div className="max-w-3xl">
        <div className="flex items-end gap-2">
          <p className="text-[56px] font-bold leading-none tabular-nums text-foreground">{feedback.estimatedScore}</p>
          <p className="pb-1 text-[17px] text-muted">de 1000</p>
        </div>
        <p className="mt-1 text-[14px] text-muted">Nota estimada</p>
        {feedback.summary.trim() && (
          <p className="mt-4 font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground">
            {feedback.summary}
          </p>
        )}

        {feedback.competencies.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Competências" subtitle="Nota estimada de 0 a 200 em cada uma." />
            <div className="border-t border-border">
              {feedback.competencies.map((competency) => (
                <div key={competency.title} className="flex items-start gap-4 border-b border-border py-3.5 last:border-b-0">
                  <span className="w-14 text-[22px] font-bold tabular-nums text-foreground">{competency.score}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-foreground">{competency.title}</span>
                    <span className="mt-1 block font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
                      {competency.comment}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {feedback.checklist.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Checklist" count={`${met} de ${feedback.checklist.length}`} />
            <div className="border-t border-border">
              {feedback.checklist.map((item) => (
                <CheckRow key={item.label} label={item.label} helper={item.helper} completed={item.completed} />
              ))}
            </div>
          </>
        )}

        {feedback.rewriteSuggestions.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Para reescrever" subtitle="Trechos para melhorar na próxima versão." />
            <div className="border-t border-border">
              {feedback.rewriteSuggestions.map((suggestion, index) => (
                <div key={index} className="border-b border-border py-4 last:border-b-0">
                  <p className="text-[13px] text-muted">{suggestion.section}</p>
                  <p className="mt-1 text-[16px] font-semibold leading-[1.3] text-foreground">{suggestion.issue}</p>
                  <p className="mt-1.5 font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
                    {suggestion.suggestion}
                  </p>
                  {suggestion.example.trim() && (
                    <p className="mt-3 rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[15px] italic leading-[1.5] text-foreground">
                      {suggestion.example}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={onRewrite}>
            Reescrever
          </Button>
          <ButtonLink href="/redacao/historico" variant="outline" size="lg">
            Ver histórico
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
