"use client";

/**
 * The call with Cog or Nix, same flow as the app's `_VoiceTutorTurnFlow`:
 * greeting, the mic opening by itself after each reply, typed turns,
 * interruptions, sentence-by-sentence speech with captions, time limits.
 */
import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import type { StudyExam } from "@/src/modules/exam/model/exam-types";
import {
  VoiceTutorLimitError,
  fetchVoiceTutorStatus,
  sendVoiceTutorTurn,
} from "@/src/modules/voice-tutor/model/voice-tutor-api";
import {
  VoiceTutorSpeechInput,
  VoiceTutorSpeechOutput,
  type SpokenWord,
} from "@/src/modules/voice-tutor/model/voice-tutor-speech";
import {
  introSeen,
  markIntroSeen,
  readPreferences,
  savePreferences,
} from "@/src/modules/voice-tutor/model/voice-tutor-storage";
import {
  VOICE_TUTORS,
  greeting as freeGreeting,
  introLine,
  nextSpeed,
  questionGreeting,
  roundGreeting,
  splitSentences,
  voicePreviewLine,
  withArticle,
  type VoiceTutorId,
  type VoiceTutorLimitPeriod,
  type VoiceTutorMessage,
  type VoiceTutorPreferences,
  type VoiceTutorQuestionHelp,
  type VoiceTutorRoundContext,
} from "@/src/modules/voice-tutor/model/voice-tutor-types";

export type VoiceTutorPhase = "idle" | "listening" | "thinking" | "speaking";
export type VoiceTutorCallStage = "preCall" | "inCall" | "ended";

/** Time the recognizer gets to deliver its final words after a stop. */
const FINAL_RESULT_GRACE_MS = 400;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function useVoiceTutorCall({
  exam,
  studentName,
  round,
  question,
}: {
  exam: StudyExam;
  studentName: string | null;
  round: VoiceTutorRoundContext | null;
  question: VoiceTutorQuestionHelp | null;
}) {
  const [speech] = useState(() => new VoiceTutorSpeechInput());
  const [tts] = useState(() => new VoiceTutorSpeechOutput());

  const [preferences, setPreferencesState] = useState<VoiceTutorPreferences>(() => readPreferences());
  const [showIntro, setShowIntro] = useState(() => !introSeen());
  const [stage, setStageState] = useState<VoiceTutorCallStage>("preCall");
  const [phase, setPhaseState] = useState<VoiceTutorPhase>("idle");
  const [messages, setMessagesState] = useState<VoiceTutorMessage[]>([]);
  const [textMode, setTextModeState] = useState(false);
  const [partialText, setPartialTextState] = useState("");
  const [sentence, setSentence] = useState("");
  const [spokenWord, setSpokenWord] = useState<SpokenWord | null>(null);
  /** Whether the current sentence is audible yet; until then the face doesn't talk. */
  const [voiceOn, setVoiceOn] = useState(false);
  /** Whether any sentence of the current reply played: before that the tutor looks like thinking. */
  const [replyAudible, setReplyAudible] = useState(false);
  const [greeted, setGreeted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [limitPeriod, setLimitPeriod] = useState<VoiceTutorLimitPeriod>("day");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [limitReached, setLimitReachedState] = useState(false);
  const [requiresSubscription, setRequiresSubscriptionState] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  // Live values for the async flow (state is a render snapshot).
  const live = useRef({
    preferences,
    stage,
    phase,
    messages,
    textMode,
    limitReached: false,
    requiresSubscription: false,
    partialText,
    locked: false,
    speechAvailable: null as boolean | null,
    listenStartedAt: 0,
    callToken: 0,
    listenToken: 0,
    handledListenToken: 0,
    speakToken: 0,
  });
  /** Microphone loudness (0..1), read by the mascot every frame. */
  const micLevel = useRef(0);
  const callTimer = useRef<number | undefined>(undefined);

  const tutor = VOICE_TUTORS[preferences.tutor];

  function setPreferences(next: VoiceTutorPreferences) {
    live.current.preferences = next;
    setPreferencesState(next);
  }
  function setStage(next: VoiceTutorCallStage) {
    live.current.stage = next;
    setStageState(next);
  }
  function setPhase(next: VoiceTutorPhase) {
    live.current.phase = next;
    setPhaseState(next);
  }
  function setMessages(next: VoiceTutorMessage[]) {
    live.current.messages = next;
    setMessagesState(next);
  }
  function setTextMode(next: boolean) {
    live.current.textMode = next;
    setTextModeState(next);
  }
  function setPartialText(next: string) {
    live.current.partialText = next;
    setPartialTextState(next);
  }
  function setLimitReached(next: boolean) {
    live.current.limitReached = next;
    live.current.locked = next || live.current.requiresSubscription;
    setLimitReachedState(next);
  }
  function setRequiresSubscription(next: boolean) {
    live.current.requiresSubscription = next;
    live.current.locked = next || live.current.limitReached;
    setRequiresSubscriptionState(next);
  }

  function greetingFor(id: VoiceTutorId): string {
    const current = VOICE_TUTORS[id];
    if (question) return questionGreeting(question, current, studentName);
    return round ? roundGreeting(round, current, studentName) : freeGreeting(exam, current, studentName);
  }

  // Voice ready and the greeting's first sentence downloading, plus the time left.
  useEffect(() => {
    tts.configure(live.current.preferences);
    const first = splitSentences(greetingFor(live.current.preferences.tutor))[0];
    if (first) tts.prefetch(first);
    let cancelled = false;
    fetchVoiceTutorStatus()
      .then((status) => {
        if (cancelled) return;
        setLimitPeriod(status.limitPeriod);
        setRemainingSeconds(status.remainingSeconds);
        setLimitReached(status.remainingSeconds === 0);
      })
      .catch((error: unknown) => {
        // The badge is optional; a locked account shows the plans card.
        if (!cancelled && error instanceof ApiError && error.isSubscriptionRequired) setRequiresSubscription(true);
      });
    return () => {
      cancelled = true;
      window.clearInterval(callTimer.current);
      speech.cancel();
      tts.stop();
    };
    // Mount only: later changes go through the handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ─── Tutor choice ─── */

  async function previewTutor(id: VoiceTutorId) {
    tts.stop();
    tts.configure(readPreferences(id));
    await tts.speak(introLine(VOICE_TUTORS[id]));
    // Back to the current tutor's voice for the call.
    tts.configure(live.current.preferences);
  }

  function finishIntro(id: VoiceTutorId) {
    tts.stop();
    setShowIntro(false);
    markIntroSeen();
    if (id === live.current.preferences.tutor) savePreferences(live.current.preferences);
    else selectTutor(id);
  }

  /** Switches between Nix and Cog before a call, each with its own voice. */
  function selectTutor(id: VoiceTutorId) {
    if (id === live.current.preferences.tutor) return;
    const next = readPreferences(id);
    savePreferences(next);
    setPreferences(next);
    tts.configure(next);
  }

  /* ─── Call ─── */

  /** Opens the call: the tutor greets, or answers [firstTurn] right away when started from a suggestion. */
  async function startCall(firstTurn?: string) {
    if (live.current.locked || live.current.stage === "inCall") return;
    live.current.callToken++;
    window.clearInterval(callTimer.current);
    callTimer.current = window.setInterval(() => setCallSeconds((seconds) => seconds + 1), 1000);
    setStage("inCall");
    setCallSeconds(0);
    setGreeted(firstTurn === undefined);
    setErrorText(null);
    setHintText(null);
    if (firstTurn !== undefined) {
      await sendTurn(firstTurn, 0);
    } else if (await speakReply(greetingFor(live.current.preferences.tutor))) {
      await listenAfterTutor();
    }
  }

  /** Like a call: once the tutor finishes, the mic opens on its own. */
  async function listenAfterTutor() {
    const l = live.current;
    if (l.stage !== "inCall" || l.textMode || l.locked || l.speechAvailable === false || l.phase !== "idle") return;
    await startListening();
  }

  /** Hangs up: nothing keeps listening or speaking and the summary shows. */
  function endCall() {
    const l = live.current;
    l.callToken++;
    l.listenToken++;
    l.speakToken++;
    window.clearInterval(callTimer.current);
    callTimer.current = undefined;
    micLevel.current = 0;
    setStage("ended");
    setPhase("idle");
    setTextMode(false);
    setPartialText("");
    setSentence("");
    setSpokenWord(null);
    setErrorText(null);
    setHintText(null);
    speech.cancel();
    tts.stop();
  }

  /** Back to the start screen for a fresh conversation. */
  function resetCall() {
    setDraft("");
    setMessages([]);
    setCallSeconds(0);
    setGreeted(false);
    setStage("preCall");
  }

  /** Stops the tutor mid-sentence. */
  function silenceTutor() {
    live.current.speakToken++;
    if (live.current.phase === "speaking") {
      setPhase("idle");
      setSentence("");
      setSpokenWord(null);
    }
    tts.stop();
  }

  function toggleTextMode() {
    const next = !live.current.textMode;
    setTextMode(next);
    setHintText(null);
    if (next && live.current.phase === "listening") {
      live.current.listenToken++;
      micLevel.current = 0;
      speech.cancel();
      setPhase("idle");
      setPartialText("");
    }
  }

  async function onTalkPressed() {
    switch (live.current.phase) {
      case "listening":
        await stopListening();
        return;
      case "thinking":
        return;
      default:
        // Talking over the tutor interrupts them.
        await startListening();
    }
  }

  async function startListening() {
    if (live.current.locked) return;
    silenceTutor();
    if (live.current.stage !== "inCall") return;
    if (live.current.speechAvailable === false || !VoiceTutorSpeechInput.supported()) {
      micUnavailable();
      return;
    }
    const token = ++live.current.listenToken;
    micLevel.current = 0;
    live.current.listenStartedAt = Date.now();
    setPhase("listening");
    setPartialText("");
    setErrorText(null);
    setHintText(null);
    speech.listen({
      onResult: (words, isFinal) => {
        if (token !== live.current.listenToken) return;
        setPartialText(words);
        if (isFinal) void finishListening(token);
      },
      onEnd: () => {
        if (live.current.phase !== "listening" || token !== live.current.listenToken) return;
        void wait(FINAL_RESULT_GRACE_MS).then(() => finishListening(token));
      },
      onError: (error) => {
        if (live.current.phase !== "listening" || token !== live.current.listenToken) return;
        if (error === "unavailable") {
          live.current.speechAvailable = false;
          live.current.listenToken++;
          micLevel.current = 0;
          micUnavailable();
          return;
        }
        if (live.current.partialText.trim()) {
          void finishListening(token);
          return;
        }
        live.current.listenToken++;
        micLevel.current = 0;
        setPhase("idle");
        setHintText(error === "no-speech" ? "Não ouvi nada. Toque e fale de novo." : "Não consegui ouvir agora. Toque e fale de novo.");
      },
      onLevel: (level) => {
        if (live.current.phase === "listening") micLevel.current = level;
      },
    });
    live.current.speechAvailable = true;
  }

  function micUnavailable() {
    setPhase("idle");
    setTextMode(true);
    setHintText(`Não consegui usar o microfone. Você pode escrever para ${withArticle(VOICE_TUTORS[live.current.preferences.tutor])}.`);
  }

  async function stopListening() {
    const token = live.current.listenToken;
    speech.stop();
    await wait(FINAL_RESULT_GRACE_MS);
    await finishListening(token);
  }

  async function finishListening(token: number) {
    const l = live.current;
    if (token !== l.listenToken || token === l.handledListenToken || l.phase !== "listening") return;
    l.handledListenToken = token;
    micLevel.current = 0;
    speech.cancel();
    const text = l.partialText.trim();
    const spokenMs = l.listenStartedAt ? Date.now() - l.listenStartedAt : 0;
    if (!text) {
      setPhase("idle");
      setPartialText("");
      setHintText("Não ouvi nada. Toque e fale de novo.");
      return;
    }
    await sendTurn(text, spokenMs / 1000);
  }

  async function sendTypedMessage() {
    const text = draft.trim();
    if (!text || live.current.phase === "thinking" || live.current.locked) return;
    silenceTutor();
    setDraft("");
    await sendTurn(text, 0);
  }

  async function sendTurn(text: string, audioSeconds: number) {
    const callToken = live.current.callToken;
    const userMessage: VoiceTutorMessage = { role: "user", content: text };
    const history = [...live.current.messages, userMessage];
    setMessages(history);
    setPartialText("");
    setPhase("thinking");
    setErrorText(null);
    setHintText(null);

    let reply: Awaited<ReturnType<typeof sendVoiceTutorTurn>>;
    try {
      reply = await sendVoiceTutorTurn({
        messages: history,
        audioSeconds,
        tutor: live.current.preferences.tutor,
        round,
        question,
      });
    } catch (error: unknown) {
      if (callToken === live.current.callToken) handleTurnError(error, userMessage);
      return;
    }

    const sameCall = callToken === live.current.callToken;
    // A reply arriving after the call ended still counted on the server.
    if (sameCall) setMessages([...live.current.messages, { role: "assistant", content: reply.reply }]);
    setRemainingSeconds(reply.remainingSeconds);
    const finished = sameCall && (await speakReply(reply.reply));
    if (reply.remainingSeconds === 0) {
      setLimitReached(true);
      return;
    }
    if (finished) await listenAfterTutor();
  }

  function handleTurnError(error: unknown, userMessage: VoiceTutorMessage) {
    // The unanswered message goes back to the student, not to the history.
    setMessages(live.current.messages.filter((message) => message !== userMessage));
    setPhase("idle");
    if (live.current.textMode) setDraft(userMessage.content);
    if (error instanceof VoiceTutorLimitError) {
      if (error.kind !== "monthlyAi") {
        setLimitPeriod(error.kind === "monthlyVoice" ? "month" : "day");
        setRemainingSeconds(0);
        setLimitReached(true);
      } else {
        setErrorText(error.message.trim() || "Você usou todo o limite de IA deste mês. No próximo mês a gente continua!");
      }
    } else if (error instanceof ApiError && error.isSubscriptionRequired) {
      setRequiresSubscription(true);
    } else if (error instanceof ApiError && error.userMessage) {
      setErrorText(error.userMessage);
    } else {
      setErrorText(`Não foi possível falar com ${withArticle(VOICE_TUTORS[live.current.preferences.tutor])} agora. Tente de novo.`);
    }
  }

  /** Reads [text] one sentence at a time; true when the whole reply was spoken without interruption. */
  async function speakReply(text: string): Promise<boolean> {
    const sentences = splitSentences(text);
    if (sentences.length === 0) {
      setPhase("idle");
      return false;
    }
    const token = ++live.current.speakToken;
    setPhase("speaking");
    setReplyAudible(false);
    for (let index = 0; index < sentences.length; index++) {
      if (token !== live.current.speakToken) return false;
      setSentence(sentences[index]);
      setSpokenWord(null);
      setVoiceOn(false);
      // The next sentence downloads while this one plays.
      if (index + 1 < sentences.length) tts.prefetch(sentences[index + 1]);
      await tts.speak(sentences[index], {
        onStart: () => {
          if (token !== live.current.speakToken) return;
          setVoiceOn(true);
          setReplyAudible(true);
        },
        onWord: (word) => {
          if (token === live.current.speakToken) setSpokenWord(word);
        },
      });
    }
    if (token === live.current.speakToken && live.current.phase === "speaking") {
      setPhase("idle");
      setSentence("");
      setSpokenWord(null);
      return true;
    }
    return false;
  }

  /** Speed button: 1x → 1,5x → 2x → 1x; the next sentences follow it. */
  function cycleSpeed() {
    const next = { ...live.current.preferences, speed: nextSpeed(live.current.preferences.speed) };
    setPreferences(next);
    savePreferences(next);
    tts.configure(next);
  }

  /** Settings: picks one of the tutor's natural voices. */
  function selectVoice(voice: string) {
    const next = { ...live.current.preferences, voice };
    setPreferences(next);
    savePreferences(next);
    tts.configure(next);
  }

  function previewVoice(voice: string) {
    tts.stop();
    tts.configure({ ...live.current.preferences, voice });
    void tts.speak(voicePreviewLine(VOICE_TUTORS[live.current.preferences.tutor]));
  }

  /** Closing the settings: a preview may have left another voice configured. */
  function closeSettings() {
    tts.stop();
    tts.configure(live.current.preferences);
  }

  /** What the face shows: the phase, except while speaking but not audible yet. */
  const visualPhase: VoiceTutorPhase = phase === "speaking" && !voiceOn ? (replyAudible ? "idle" : "thinking") : phase;
  const locked = limitReached || requiresSubscription;

  return {
    tutor,
    preferences,
    showIntro,
    stage,
    phase,
    visualPhase,
    messages,
    turnCount: messages.filter((message) => message.role === "user").length,
    greeting: greeted ? greetingFor(preferences.tutor) : null,
    textMode,
    draft,
    setDraft,
    partialText,
    sentence,
    spokenWord,
    voiceOn,
    callSeconds,
    limitPeriod,
    remainingSeconds,
    limitReached,
    requiresSubscription,
    locked,
    errorText,
    hintText,
    micLevel,
    previewTutor,
    finishIntro,
    selectTutor,
    startCall,
    endCall,
    resetCall,
    toggleTextMode,
    onTalkPressed,
    sendTypedMessage,
    cycleSpeed,
    selectVoice,
    previewVoice,
    closeSettings,
    silenceTutor,
  };
}
