"use client";

/**
 * Web twin of the app's speech engines (`voice_tutor_engines.dart`,
 * `voice_tutor_server_speech.dart`): the tutor's natural voice comes from the
 * API (MP3 per sentence, next one prefetched) with the browser voice as
 * fallback; the student is heard with the browser's speech recognition.
 */
import { fetchVoiceTutorSpeech, type VoiceTutorSpeechAudio } from "@/src/modules/voice-tutor/model/voice-tutor-api";
import { VOICE_TUTORS, wordSchedule, type VoiceTutorPreferences } from "@/src/modules/voice-tutor/model/voice-tutor-types";

export const VOICE_TUTOR_LOCALE = "pt-BR";

/** `[start, end)` of the word being spoken inside the sentence. */
export interface SpokenWord {
  start: number;
  end: number;
}

interface SpeakOptions {
  /** Fires when sound actually begins (the face starts talking then, not while the audio loads). */
  onStart?: () => void;
  onWord?: (word: SpokenWord) => void;
}

/* ─── Natural voice from the API ─── */

class ServerSpeech {
  private preferences: VoiceTutorPreferences | null = null;
  private readonly pending = new Map<string, Promise<VoiceTutorSpeechAudio>>();
  private readonly wordTimers: number[] = [];
  private audio: HTMLAudioElement | null = null;
  private finish: (() => void) | null = null;
  private token = 0;

  configure(preferences: VoiceTutorPreferences) {
    this.preferences = preferences;
  }

  private key(text: string): string {
    const p = this.preferences;
    return p ? `${p.tutor}|${p.voice}|${p.speed}|${text}` : text;
  }

  private audioFor(text: string): Promise<VoiceTutorSpeechAudio> {
    const key = this.key(text);
    let request = this.pending.get(key);
    if (!request) {
      const p = this.preferences;
      if (!p) return Promise.reject(new Error("Voice not configured"));
      request = fetchVoiceTutorSpeech({ text, tutor: p.tutor, voice: p.voice, speed: p.speed });
      // Errors surface in speak; an unused prefetch must not be unhandled.
      request.catch(() => undefined);
      this.pending.set(key, request);
    }
    return request;
  }

  prefetch(text: string) {
    void this.audioFor(text);
  }

  async speak(text: string, options: SpeakOptions): Promise<void> {
    const token = ++this.token;
    const key = this.key(text);
    let speech: VoiceTutorSpeechAudio;
    try {
      speech = await this.audioFor(text);
    } finally {
      this.pending.delete(key);
    }
    if (token !== this.token) return;

    const url = URL.createObjectURL(speech.blob);
    const audio = (this.audio ??= new Audio());
    audio.src = url;
    try {
      await new Promise<void>((resolve, reject) => {
        // A player that never reports the end must not freeze the call.
        const timeout = window.setTimeout(done, speech.durationMs + 3000);
        function done() {
          window.clearTimeout(timeout);
          audio.onended = null;
          audio.onplaying = null;
          resolve();
        }
        this.finish = done;
        audio.onended = done;
        audio.onplaying = () => {
          if (token !== this.token) return;
          options.onStart?.();
          for (const entry of wordSchedule(text, speech.durationMs)) {
            this.wordTimers.push(window.setTimeout(() => options.onWord?.({ start: entry.start, end: entry.end }), entry.atMs));
          }
        };
        audio.play().catch((error: unknown) => {
          window.clearTimeout(timeout);
          reject(error);
        });
      });
    } finally {
      this.clearWords();
      this.finish = null;
      URL.revokeObjectURL(url);
    }
  }

  private clearWords() {
    for (const timer of this.wordTimers) window.clearTimeout(timer);
    this.wordTimers.length = 0;
  }

  stop() {
    this.token++;
    this.pending.clear();
    this.clearWords();
    this.audio?.pause();
    this.finish?.();
  }
}

/* ─── Browser voice (fallback) ─── */

// Nix speaks with female voices, Cog with male ones. Browsers rarely report
// the gender, so known pt-BR voice names decide.
const FEMALE_VOICE = /francisca|maria|luciana|vit[oó]ria|thalita|leila|fernanda|helo[ií]sa|female|feminina/i;
const MALE_VOICE = /antonio|ant[oô]nio|daniel|felipe|ricardo|f[aá]bio|donato|humberto|\bmale\b|masculin/i;

class BrowserSpeech {
  private preferences: VoiceTutorPreferences | null = null;
  private finish: (() => void) | null = null;

  configure(preferences: VoiceTutorPreferences) {
    this.preferences = preferences;
  }

  private pickVoice(): SpeechSynthesisVoice | null {
    const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith("pt"));
    const brazilian = voices.filter((voice) => voice.lang.toLowerCase().replace("_", "-") === "pt-br");
    const pool = brazilian.length > 0 ? brazilian : voices;
    const female = this.preferences ? VOICE_TUTORS[this.preferences.tutor].female : true;
    return (
      pool.find((voice) => (female ? FEMALE_VOICE.test(voice.name) : MALE_VOICE.test(voice.name) && !FEMALE_VOICE.test(voice.name))) ??
      pool[0] ??
      null
    );
  }

  speak(text: string, options: SpeakOptions): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      options.onStart?.();
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = VOICE_TUTOR_LOCALE;
      utterance.rate = this.preferences?.speed ?? 1;
      const voice = this.pickVoice();
      if (voice) utterance.voice = voice;
      const done = () => {
        this.finish = null;
        resolve();
      };
      this.finish = done;
      utterance.onstart = () => options.onStart?.();
      utterance.onboundary = (event) => {
        if (event.name !== "word") return;
        const length = event.charLength || (text.slice(event.charIndex).match(/^\S+/)?.[0].length ?? 0);
        options.onWord?.({ start: event.charIndex, end: event.charIndex + length });
      };
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    });
  }

  stop() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    this.finish?.();
  }
}

/**
 * The natural voice by default. When it fails (no connection, timeout,
 * monthly cap, voice down) the browser voice says that sentence and the rest
 * of the call; a new configure gives the natural voice another chance.
 */
export class VoiceTutorSpeechOutput {
  private readonly server = new ServerSpeech();
  private readonly browser = new BrowserSpeech();
  private serverFailed = false;

  configure(preferences: VoiceTutorPreferences) {
    this.serverFailed = false;
    this.server.configure(preferences);
    this.browser.configure(preferences);
  }

  prefetch(text: string) {
    if (!this.serverFailed) this.server.prefetch(text);
  }

  async speak(text: string, options: SpeakOptions = {}): Promise<void> {
    if (!this.serverFailed) {
      try {
        await this.server.speak(text, options);
        return;
      } catch {
        this.serverFailed = true;
      }
    }
    await this.browser.speak(text, options);
  }

  stop() {
    this.server.stop();
    this.browser.stop();
  }
}

/* ─── Speech recognition ─── */

interface RecognitionAlternative {
  transcript: string;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternative;
}
interface RecognitionEvent {
  readonly results: { readonly length: number; [index: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export type ListenError = "unavailable" | "no-speech" | "failed";

/** The browser's recognizer, plus the microphone loudness for the mascot. */
export class VoiceTutorSpeechInput {
  private recognition: Recognition | null = null;
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private frame = 0;

  /** False when the browser has no speech recognition (e.g. Firefox). */
  static supported(): boolean {
    return recognitionConstructor() !== null;
  }

  /**
   * Starts listening. [onResult] gets the words so far and whether they are
   * final; [onEnd] fires when the recognizer stops on its own (pause).
   */
  listen({
    onResult,
    onEnd,
    onError,
    onLevel,
  }: {
    onResult: (words: string, isFinal: boolean) => void;
    onEnd: () => void;
    onError: (error: ListenError) => void;
    onLevel: (level: number) => void;
  }) {
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      onError("unavailable");
      return;
    }
    this.cancel();
    const recognition = new Constructor();
    this.recognition = recognition;
    recognition.lang = VOICE_TUTOR_LOCALE;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let words = "";
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        words += event.results[i][0]?.transcript ?? "";
        isFinal = event.results[i].isFinal;
      }
      onResult(words, isFinal);
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      onError(event.error === "not-allowed" || event.error === "service-not-allowed" || event.error === "audio-capture" ? "unavailable" : event.error === "no-speech" ? "no-speech" : "failed");
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.stopLevels();
      onEnd();
    };
    try {
      recognition.start();
    } catch {
      onError("failed");
      return;
    }
    void this.startLevels(onLevel);
  }

  /** Stops and lets the recognizer deliver its last words. */
  stop() {
    this.recognition?.stop();
    this.stopLevels();
  }

  cancel() {
    const recognition = this.recognition;
    this.recognition = null;
    recognition?.abort();
    this.stopLevels();
  }

  private async startLevels(onLevel: (level: number) => void) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!this.recognition) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      this.stream = stream;
      const context = new AudioContext();
      this.audioContext = context;
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let loudest = 0.05;
      const tick = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / samples.length);
        loudest = Math.max(loudest, rms);
        onLevel(Math.min(1, rms / loudest));
        this.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // The loudness is decoration; recognition goes on without it.
    }
  }

  private stopLevels() {
    cancelAnimationFrame(this.frame);
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = null;
    void this.audioContext?.close().catch(() => undefined);
    this.audioContext = null;
  }
}
