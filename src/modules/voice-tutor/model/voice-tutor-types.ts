/** Web twin of the app's voice tutor models and scripts (`lib/services/voice_tutor/models.dart`, `state/voice_tutor_scripts.dart`). */
import { EXAM_LABELS, type StudyExam } from "@/src/modules/exam/model/exam-types";

export type VoiceTutorId = "cog" | "nix";

export interface VoiceTutorNaturalVoice {
  /** As the API knows it (Google Chirp 3 HD). */
  id: string;
  label: string;
}

export interface VoiceTutor {
  id: VoiceTutorId;
  displayName: string;
  /** "o" / "a". */
  article: string;
  role: string;
  female: boolean;
  tagline: string;
  /** First is the default; must match the API's list. */
  naturalVoices: readonly VoiceTutorNaturalVoice[];
  /** Cashew color: glow, bars, selection. */
  accent: string;
  /** Text drawn on the accent. */
  ink: string;
  portrait: string;
}

export const VOICE_TUTORS: Record<VoiceTutorId, VoiceTutor> = {
  cog: {
    id: "cog",
    displayName: "Cog",
    article: "o",
    role: "professor",
    female: false,
    tagline: "animado e direto",
    naturalVoices: [
      { id: "Achird", label: "Amigável" },
      { id: "Puck", label: "Animado" },
      { id: "Iapetus", label: "Claro e direto" },
    ],
    accent: "#FFB02E",
    ink: "#2A1506",
    portrait: "/tutors/cog.png",
  },
  nix: {
    id: "nix",
    displayName: "Nix",
    article: "a",
    role: "professora",
    female: true,
    tagline: "calma e acolhedora",
    naturalVoices: [
      { id: "Leda", label: "Jovem e leve" },
      { id: "Achernar", label: "Suave" },
      { id: "Aoede", label: "Descontraída" },
    ],
    accent: "#FF7A59",
    ink: "#2A0C06",
    portrait: "/tutors/nix.png",
  },
};

/** Display order: Cog first, then Nix. */
export const VOICE_TUTOR_ORDER: readonly VoiceTutorId[] = ["cog", "nix"];

export function parseVoiceTutorId(raw: unknown): VoiceTutorId {
  return raw === "cog" ? "cog" : "nix";
}

/** "a Nix" / "o Cog". */
export function withArticle(tutor: VoiceTutor): string {
  return `${tutor.article} ${tutor.displayName}`;
}

export function capitalized(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** First word of the account name, letters only, capitalized; null when there's nothing sensible to read aloud. */
export function voiceTutorFirstName(displayName: string | null | undefined): string | null {
  const first = displayName?.trim().split(/\s+/)[0] ?? "";
  const cleaned = first.replace(/[^\p{L}'-]/gu, "").replace(/^['-]+|['-]+$/g, "");
  if (cleaned.length < 2) return null;
  const capped = cleaned.slice(0, 30);
  return capped[0].toUpperCase() + capped.slice(1).toLowerCase();
}

/* ─── Preferences ─── */

/** WhatsApp-style speeds: a tap moves to the next one. */
export const VOICE_TUTOR_SPEEDS = [1, 1.5, 2] as const;

export interface VoiceTutorPreferences {
  tutor: VoiceTutorId;
  /** One of the tutor's natural voices. */
  voice: string;
  speed: number;
}

export function defaultPreferences(tutor: VoiceTutorId = "nix", speed = 1): VoiceTutorPreferences {
  return { tutor, voice: VOICE_TUTORS[tutor].naturalVoices[0].id, speed };
}

export function nextSpeed(speed: number): number {
  const index = VOICE_TUTOR_SPEEDS.indexOf(speed as (typeof VOICE_TUTOR_SPEEDS)[number]);
  return VOICE_TUTOR_SPEEDS[(index + 1) % VOICE_TUTOR_SPEEDS.length];
}

/** "1x", "1,5x", "2x". */
export function speedLabel(speed: number): string {
  return `${Number.isInteger(speed) ? speed : String(speed).replace(".", ",")}x`;
}

/* ─── Context sent with each turn ─── */

/** Turns kept as context in each request; older ones are dropped. */
export const VOICE_TUTOR_HISTORY_LIMIT = 12;

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

/** One question of a finished round, as the tutor needs it. */
export interface VoiceTutorRoundQuestion {
  statement: string;
  /** Null when skipped. */
  correct: boolean | null;
  /** "B) texto". */
  studentAnswer: string | null;
  correctAnswer: string | null;
}

/** The round the student just finished; the tutor talks about those exact questions. */
export interface VoiceTutorRoundContext {
  /** "Biologia" or "Rodada de Genética". */
  title: string;
  correctCount: number;
  total: number;
  questions: VoiceTutorRoundQuestion[];
}

/** At most this many questions go to the tutor (wrong ones first). */
const ROUND_MAX_QUESTIONS = 10;

export function roundWrongCount(round: VoiceTutorRoundContext): number {
  return round.questions.filter((question) => question.correct === false).length;
}

/** Wrong questions first, each keeping its number in the round. */
export function roundRequestJson(round: VoiceTutorRoundContext) {
  const numbered = round.questions.map((question, index) => ({ number: index + 1, question }));
  const ordered = [
    ...numbered.filter((entry) => entry.question.correct === false),
    ...numbered.filter((entry) => entry.question.correct !== false),
  ].slice(0, ROUND_MAX_QUESTIONS);
  return {
    title: clip(round.title, 120),
    correct: round.correctCount,
    total: round.total,
    questions: ordered.map(({ number, question }) => ({
      number,
      statement: clip(question.statement, 600),
      correct: question.correct,
      student_answer: question.studentAnswer === null ? null : clip(question.studentAnswer, 200),
      correct_answer: question.correctAnswer === null ? null : clip(question.correctAnswer, 200),
    })),
  };
}

/** The question being solved; until answered the tutor guides without giving the answer away. */
export interface VoiceTutorQuestionHelp {
  discipline: string;
  /** Position in the session (1-based). */
  number: number;
  statement: string;
  /** "A) texto", in order. */
  alternatives: string[];
  correctAnswer: string | null;
  studentAnswer: string | null;
  correct: boolean | null;
}

export function questionAnswered(question: VoiceTutorQuestionHelp): boolean {
  return question.studentAnswer !== null;
}

export function questionRequestJson(question: VoiceTutorQuestionHelp) {
  return {
    discipline: clip(question.discipline, 120),
    number: question.number,
    statement: clip(question.statement, 1500),
    alternatives: question.alternatives.slice(0, 6).map((alternative) => clip(alternative, 250)),
    correct_answer: question.correctAnswer === null ? null : clip(question.correctAnswer, 250),
    student_answer: question.studentAnswer === null ? null : clip(question.studentAnswer, 250),
    correct: question.correct,
  };
}

/* ─── Conversation ─── */

export type VoiceTutorRole = "user" | "assistant";

export interface VoiceTutorMessage {
  role: VoiceTutorRole;
  content: string;
}

/** The non-empty tail of the conversation sent as context, starting at a student message. */
export function requestHistory(messages: readonly VoiceTutorMessage[]): VoiceTutorMessage[] {
  const nonEmpty = messages.filter((message) => message.content.trim().length > 0);
  const tail = nonEmpty.slice(-VOICE_TUTOR_HISTORY_LIMIT);
  const firstUser = tail.findIndex((message) => message.role === "user");
  return firstUser < 0 ? [] : tail.slice(firstUser);
}

const SENTENCE_END = /(?<=[.!?…])\s+|\n+/;

/** A reply split into the sentences the tutor says one at a time. */
export function splitSentences(text: string): string[] {
  return text
    .split(SENTENCE_END)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

/** When each word of [text] starts inside audio [durationMs] long, proportional to its length. */
export function wordSchedule(text: string, durationMs: number): { atMs: number; start: number; end: number }[] {
  const words = [...text.matchAll(/\S+/g)];
  const total = words.reduce((sum, match) => sum + match[0].length + 1, 0);
  let elapsed = 0;
  return words.map((match) => {
    const start = match.index ?? 0;
    const entry = { atMs: total === 0 ? 0 : (durationMs * elapsed) / total, start, end: start + match[0].length };
    elapsed += match[0].length + 1;
    return entry;
  });
}

/* ─── Limits ─── */

/** Free users have a daily allowance, subscribers a monthly one. */
export type VoiceTutorLimitPeriod = "day" | "month";

export interface VoiceTutorStatus {
  hasFullAccess: boolean;
  limitPeriod: VoiceTutorLimitPeriod;
  limitSeconds: number | null;
  usedSeconds: number;
  /** Null when the server reports no limit. */
  remainingSeconds: number | null;
}

/** `mm:ss` for the free-time badge and the call timer. */
export function formatSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

/** Badge text: "01:35" for today's free time, "1h 12min" for the month. */
export function timeLeftLabel(seconds: number, period: VoiceTutorLimitPeriod): string {
  if (period === "day") return formatSeconds(seconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours === 0) return `${minutes}min`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}min`;
}

export function timeLeftTooltip(period: VoiceTutorLimitPeriod): string {
  return period === "day" ? "Tempo grátis restante hoje" : "Tempo de conversa restante este mês";
}

/* ─── What the tutors say on their own ─── */

export type SuggestionIcon = "idea" | "quiz" | "replay" | "book" | "school" | "help" | "list" | "tips" | "trend" | "summary";

export interface VoiceTutorSuggestion {
  label: string;
  /** Sent as the student's first turn. */
  text: string;
  icon: SuggestionIcon;
}

const FREE_SUGGESTIONS: VoiceTutorSuggestion[] = [
  { label: "Explicar um tema", text: "Me explica um tema", icon: "idea" },
  { label: "Fazer uma pergunta", text: "Faz uma pergunta pra mim", icon: "quiz" },
  { label: "Revisar meus erros", text: "Revisar meus erros", icon: "replay" },
];

/** Openers that fit what the call is about. */
export function suggestionsFor(question: VoiceTutorQuestionHelp | null, round: VoiceTutorRoundContext | null): VoiceTutorSuggestion[] {
  if (question && !questionAnswered(question)) {
    return [
      { label: "Me dá uma pista", text: "Me dá uma pista pra essa questão, sem contar a resposta", icon: "idea" },
      { label: "Explica o enunciado", text: "Me explica o que o enunciado está pedindo", icon: "book" },
      { label: "Qual o conceito?", text: "Qual conceito eu preciso saber pra resolver essa questão?", icon: "school" },
    ];
  }
  if (question) {
    const wrong = question.correct === false;
    return [
      {
        label: wrong ? "Por que errei?" : "Por que essa?",
        text: wrong ? "Por que a minha resposta está errada?" : "Por que essa é a resposta certa?",
        icon: "help",
      },
      { label: "E as outras?", text: "Por que as outras alternativas estão erradas?", icon: "list" },
      { label: "Me dá um exemplo", text: "Me dá um exemplo do dia a dia sobre esse assunto", icon: "tips" },
    ];
  }
  if (round) {
    return [
      roundWrongCount(round) > 0
        ? { label: "Explicar meus erros", text: "Me explica as questões que eu errei", icon: "replay" }
        : { label: "Aprofundar", text: "Quero aprofundar o assunto dessa rodada", icon: "trend" },
      { label: "Resumo do assunto", text: "Faz um resumo rápido do assunto dessa rodada", icon: "summary" },
      { label: "Me pergunte de novo", text: "Me faz uma pergunta parecida com as que eu errei", icon: "quiz" },
    ];
  }
  return FREE_SUGGESTIONS;
}

/** The tutor's first words in a free conversation. */
export function greeting(exam: StudyExam, tutor: VoiceTutor, displayName: string | null): string {
  const article = exam === "oab" || exam === "residencia" ? "a" : "o";
  const possessive = tutor.female ? "sua" : "seu";
  const name = voiceTutorFirstName(displayName);
  const intro = `Eu sou ${withArticle(tutor)}, ${possessive} ${tutor.role} aqui no Cognix.`;
  const target = `${article} ${EXAM_LABELS[exam]}`;
  return tutor.id === "nix"
    ? `${name ? `Oi, ${name}!` : "Oi!"} ${intro} Vamos estudar juntos para ${target}? Pode me perguntar qualquer coisa, eu explico com calma.`
    : `${name ? `Fala, ${name}!` : "E aí!"} ${intro} Bora mandar bem n${target}? Manda sua dúvida que eu explico direto ao ponto.`;
}

/** First words when called from a question. */
export function questionGreeting(question: VoiceTutorQuestionHelp, tutor: VoiceTutor, displayName: string | null): string {
  const name = voiceTutorFirstName(displayName);
  const which = `a questão ${question.number}`;
  const answered = questionAnswered(question);
  if (tutor.id === "nix") {
    const hi = name ? `Oi, ${name}!` : "Oi!";
    return answered
      ? `${hi} Quer que eu explique com calma ${which}?`
      : `${hi} Vamos pensar juntos na questão ${question.number}? Me conta o que você já entendeu do enunciado, que eu te ajudo a chegar na resposta.`;
  }
  const hi = name ? `Fala, ${name}!` : "E aí!";
  return answered
    ? `${hi} Bora entender ${which} direto ao ponto?`
    : `${hi} Bora destrinchar ${which}? Me diz o que você já sacou do enunciado que eu te dou umas pistas.`;
}

/** First words when opened from a finished round. */
export function roundGreeting(round: VoiceTutorRoundContext, tutor: VoiceTutor, displayName: string | null): string {
  const name = voiceTutorFirstName(displayName);
  const score = `${round.correctCount} de ${round.total}`;
  const allRight = roundWrongCount(round) === 0;
  if (tutor.id === "nix") {
    return `${name ? `Oi, ${name}!` : "Oi!"} Vi que você terminou a ${round.title}: acertou ${score}. ${
      allRight ? "Que orgulho! Quer aprofundar algum ponto?" : "Quer que eu explique com calma as questões que você errou?"
    }`;
  }
  return `${name ? `Fala, ${name}!` : "E aí!"} ${capitalized(round.title)}: ${score}. ${
    allRight ? "Mandou bem demais! Bora aprofundar?" : "Bora entender juntos as questões que pegaram?"
  }`;
}

/** What the tutor says on "Ouvir" in the first-open intro. */
export function introLine(tutor: VoiceTutor): string {
  return tutor.id === "nix"
    ? "Oi! Eu sou a Nix. Comigo é com calma: eu explico até ficar claro."
    : "E aí! Eu sou o Cog. Comigo é direto ao ponto, com desafios rápidos.";
}

/** Played when previewing a voice in the settings. */
export function voicePreviewLine(tutor: VoiceTutor): string {
  return `Oi! Eu sou ${withArticle(tutor)}. Vamos estudar juntos?`;
}

/** The tutor's line about a finished round, in their own style. */
export function resultLine(tutor: VoiceTutor, correct: number, total: number): string {
  const ratio = total <= 0 ? 0 : correct / total;
  if (tutor.id === "nix") {
    if (ratio >= 0.8) return "Que orgulho! Você foi muito bem nessa.";
    if (ratio >= 0.5) return "Bom trabalho! Quer revisar os erros comigo, com calma?";
    return "Calma, errar faz parte de aprender. Eu te explico o que faltou.";
  }
  if (ratio >= 0.8) return "Mandou bem demais! Bora pro próximo nível?";
  if (ratio >= 0.5) return "Tá no caminho! Vamos atacar esses erros?";
  return "Quase! Bora entender juntos o que pegou?";
}
