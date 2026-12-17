"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/src/lib/firebase";
import { MATCH_SYNC_TIMING } from "@/src/modules/multiplayer/controller/multiplayer-room-sync";
import { handedOffRoom } from "@/src/modules/multiplayer/controller/multiplayer-room-handoff";
import { showMultiplayerToast } from "@/src/modules/multiplayer/controller/multiplayer-toast";
import { useRoomExitGuard, type RoomExitRequest } from "@/src/modules/multiplayer/controller/use-room-exit-guard";
import { useRoomSync } from "@/src/modules/multiplayer/controller/use-room-sync";
import { fetchMultiplayerRoom, leaveMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-api";
import {
  MULTIPLAYER_REQUEST_ERRORS,
  humanizeMultiplayerError,
  isRoomNotFoundError,
} from "@/src/modules/multiplayer/model/multiplayer-errors";
import { MULTIPLAYER_EXIT_HREF } from "@/src/modules/multiplayer/model/multiplayer-routes";
import {
  MULTIPLAYER_ROUND_SECONDS,
  MULTIPLAYER_TEXT,
  isRoomHost,
  isRoomParticipant,
  participantScore,
  roundDeadline,
  secondsLeft,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";
import { fetchQuestionsByIds } from "@/src/modules/training/model/training-api";
import type { QuestionItem } from "@/src/modules/training/model/training-types";

/** Forced room reads when the local clock hits zero (`_handleMatchRoundTimeout`). */
const TIMEOUT_REFRESH_TRIES = 3;
const TIMEOUT_REFRESH_GAP_MS = 900;
const TIMEOUT_REFRESH_THROTTLE_MS = 2_000;

/** The player's side of the current round; a new round (index or start time) starts it over. */
interface RoundState {
  key: string;
  /** Local epoch ms when the round ends. */
  deadline: number;
  selected: string | null;
  submitting: boolean;
  submitted: boolean;
  isCorrect: boolean | null;
  correctLetter: string | null;
}

interface MatchState {
  room: MultiplayerRoom | null;
  score: number;
  round: RoundState;
}

interface QuestionsState {
  key: string;
  items: QuestionItem[];
  error: string | null;
}

function roundKey(room: MultiplayerRoom): string {
  return `${room.currentQuestionIndex}|${room.roundStartedAt ?? ""}`;
}

function freshRound(room: MultiplayerRoom | null, receivedAt: number): RoundState {
  return {
    key: room ? roundKey(room) : "",
    deadline: room ? roundDeadline(room, receivedAt) : 0,
    selected: null,
    submitting: false,
    submitted: false,
    isCorrect: null,
    correctLetter: null,
  };
}

function initialState(roomId: number): MatchState {
  const received = handedOffRoom(roomId);
  const room = received?.room ?? null;
  return {
    room,
    score: (room && participantScore(room, auth.currentUser?.uid)) ?? 0,
    round: freshRound(room, received?.receivedAt ?? 0),
  };
}

function delay(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, ms);
  return promise;
}

/**
 * Live match (pages/multiplayer/match): loads the room by id (a reload works), follows the
 * server's rounds with a local countdown, sends answers, and ends on the final ranking, on
 * leaving, or when the room closes or drops the player.
 */
export function useMultiplayerMatch(roomId: number) {
  const router = useRouter();
  const [state, setState] = useState<MatchState>(() => initialState(roomId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [questions, setQuestions] = useState<QuestionsState | null>(null);
  const [questionsAttempt, setQuestionsAttempt] = useState(0);
  const [now, setNow] = useState(0);
  const [exitRequest, setExitRequest] = useState<RoomExitRequest | null>(null);
  const [leaving, setLeaving] = useState(false);
  /** The page is done with the room (left, closed, removed or connection lost): sync stops. */
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const leavingRef = useRef(false);
  const isHostRef = useRef(false);
  const roundKeyRef = useRef(state.round.key);
  const resolvingRef = useRef(false);
  const lastTimeoutRefreshRef = useRef(0);

  const { room, round } = state;
  const uid = auth.currentUser?.uid ?? null;

  const navigateAway = useRoomExitGuard({
    roomId: room?.status === "in_progress" && !done ? room.id : null,
    doneRef,
    onExitRequest: (href) => {
      if (!leaving) setExitRequest({ href });
    },
  });

  /** Ends the match screen; `href` is the link the player was heading to, else the default exit. */
  const finish = useCallback(
    (message: string | null, href: string | null = null) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setDone(true);
      if (message) showMultiplayerToast(message, "error");
      navigateAway(() => (href ? router.push(href) : router.replace(MULTIPLAYER_EXIT_HREF)));
    },
    [navigateAway, router],
  );

  /** The host never hears that the host closed the room; they just leave. */
  const closedByHost = useCallback(
    () => finish(isHostRef.current ? null : MULTIPLAYER_TEXT.hostClosedMatch),
    [finish],
  );

  const applyRoom = useCallback(
    (next: MultiplayerRoom) => {
      const currentUid = auth.currentUser?.uid;
      const receivedAt = Date.now();
      isHostRef.current = isRoomHost(next, currentUid);
      roundKeyRef.current = roundKey(next);
      setState((previous) => ({
        room: next,
        score: participantScore(next, currentUid) ?? previous.score,
        round: previous.round.key === roundKey(next) ? previous.round : freshRound(next, receivedAt),
      }));
      if (leavingRef.current) return;
      if (!isRoomParticipant(next, currentUid)) {
        finish(MULTIPLAYER_TEXT.removedFromMatch);
        return;
      }
      const hostPresent = next.participants.some((participant) => participant.firebaseUid === next.hostFirebaseUid);
      if (!hostPresent && !isHostRef.current) closedByHost();
    },
    [closedByHost, finish],
  );

  // The room by id: fresh state even when the lobby handed one over, and the only source after a reload.
  useEffect(() => {
    let cancelled = false;
    fetchMultiplayerRoom(roomId).then(
      (loaded) => {
        if (cancelled) return;
        setLoadError(null);
        applyRoom(loaded);
      },
      (error: unknown) => {
        if (cancelled) return;
        if (isRoomNotFoundError(error)) closedByHost();
        else setLoadError(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.refresh));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [roomId, loadAttempt, applyRoom, closedByHost]);

  const finished = room?.status === "finished";
  const { syncRef, interrupted, graceSeconds } = useRoomSync({
    room,
    enabled: !done && !finished,
    timing: MATCH_SYNC_TIMING,
    reconnectMessage: MULTIPLAYER_TEXT.reconnectSuccess,
    onRoom: applyRoom,
    onClosed: closedByHost,
    onExpired: () => finish(null),
  });

  // Questions of the match, again whenever the room's list changes.
  const questionKey = room?.questionIds.join(",") ?? "";
  useEffect(() => {
    if (!questionKey) return;
    let cancelled = false;
    const ids = questionKey.split(",").map(Number);
    fetchQuestionsByIds(ids, "", "").then(
      (items) => {
        if (cancelled) return;
        const byId = new Map(items.map((item) => [item.id, item]));
        const ordered = ids.flatMap((id) => byId.get(id) ?? []);
        setQuestions({
          key: questionKey,
          items: ordered,
          error: ordered.length ? null : "Não encontrei questões disponíveis.",
        });
      },
      (error: unknown) => {
        if (cancelled) return;
        setQuestions({
          key: questionKey,
          items: [],
          error: humanizeMultiplayerError(error, "Não consegui carregar as questões da partida."),
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [questionKey, questionsAttempt]);

  const inProgress = room?.status === "in_progress";
  const roundSeconds = room?.roundDurationSeconds ?? MULTIPLAYER_ROUND_SECONDS;
  const remainingSeconds = inProgress ? secondsLeft(round.deadline, now, roundSeconds) : roundSeconds;

  /** Clock at zero: read the room up to 3 times so the next round shows up (the server has no timer). */
  async function resolveRoundTimeout() {
    const timedOutRound = roundKeyRef.current;
    resolvingRef.current = true;
    lastTimeoutRefreshRef.current = Date.now();
    try {
      for (let attempt = 0; attempt < TIMEOUT_REFRESH_TRIES; attempt++) {
        const next = await syncRef.current?.refresh();
        if (next === undefined || doneRef.current) break;
        if (next && (roundKey(next) !== timedOutRound || next.status !== "in_progress")) break;
        await delay(TIMEOUT_REFRESH_GAP_MS);
      }
    } finally {
      resolvingRef.current = false;
    }
  }

  const tick = useEffectEvent(() => {
    const at = Date.now();
    setNow(at);
    if (
      inProgress &&
      secondsLeft(round.deadline, at, roundSeconds) === 0 &&
      !resolvingRef.current &&
      at - lastTimeoutRefreshRef.current >= TIMEOUT_REFRESH_THROTTLE_MS
    ) {
      void resolveRoundTimeout();
    }
  });

  useEffect(() => {
    if (!inProgress) return;
    const id = window.setInterval(() => tick(), 250);
    return () => window.clearInterval(id);
  }, [inProgress]);

  const loadedQuestions = questions?.key === questionKey ? questions : null;
  const questionList = loadedQuestions?.items ?? [];
  const questionIndex = room?.currentQuestionIndex ?? 0;
  const currentQuestion = questionList[Math.min(Math.max(questionIndex, 0), questionList.length - 1)] ?? null;
  const timeUp = inProgress && remainingSeconds <= 0;

  function select(letter: string) {
    if (round.submitted || round.submitting || timeUp) return;
    setState((previous) => ({ ...previous, round: { ...previous.round, selected: letter } }));
  }

  async function submit() {
    const sync = syncRef.current;
    const letter = round.selected;
    if (!sync || !currentQuestion || !letter || round.submitted || round.submitting || timeUp) return;
    const key = round.key;
    setState((previous) =>
      previous.round.key === key ? { ...previous, round: { ...previous.round, submitting: true } } : previous,
    );
    try {
      const result = await sync.submitAnswer(currentQuestion.id, letter);
      setState((previous) => {
        const score = result.score ?? participantScore(result.room, auth.currentUser?.uid) ?? previous.score;
        // The round moved on while the answer travelled: its feedback no longer applies.
        if (previous.round.key !== key) return { ...previous, score };
        return {
          ...previous,
          score,
          round: {
            ...previous.round,
            submitting: false,
            submitted: true,
            isCorrect: result.isCorrect,
            correctLetter: result.correctLetter,
          },
        };
      });
    } catch (error) {
      showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.answer), "error");
      setState((previous) =>
        previous.round.key === key ? { ...previous, round: { ...previous.round, submitting: false } } : previous,
      );
    }
  }

  /** Close (×) or "Voltar para o início": a match in progress asks first. */
  function requestExit() {
    if (leaving) return;
    if (inProgress) setExitRequest({ href: null });
    else void exit();
  }

  async function exit() {
    const href = exitRequest?.href ?? null;
    leavingRef.current = true;
    setLeaving(true);
    if (room && !finished) {
      try {
        const sync = syncRef.current;
        if (sync) await sync.leave();
        else await leaveMultiplayerRoom(room.id);
      } catch (error) {
        if (!isRoomNotFoundError(error)) {
          leavingRef.current = false;
          setLeaving(false);
          setExitRequest(null);
          showMultiplayerToast(humanizeMultiplayerError(error, MULTIPLAYER_REQUEST_ERRORS.leave), "error");
          return;
        }
      }
    }
    finish(null, href);
  }

  return {
    room,
    uid,
    isHost: room ? isRoomHost(room, uid) : false,
    loadError,
    retryLoad: () => {
      setLoadError(null);
      setLoadAttempt((attempt) => attempt + 1);
    },
    questions: questionList,
    questionsLoading: !loadedQuestions,
    questionsError: loadedQuestions?.error ?? null,
    retryQuestions: () => {
      setQuestions(null);
      setQuestionsAttempt((attempt) => attempt + 1);
    },
    questionIndex,
    currentQuestion,
    score: state.score,
    remainingSeconds,
    round,
    finished,
    confirmingExit: exitRequest !== null,
    leaving,
    showConnectionOverlay: interrupted && !leaving && !finished,
    graceSeconds,
    select,
    submit,
    requestExit,
    confirmExit: () => void exit(),
    cancelExit: () => setExitRequest(null),
  };
}
