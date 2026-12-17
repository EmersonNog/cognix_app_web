import { auth } from "@/src/lib/firebase";
import { isJsonObject } from "@/src/lib/json";
import {
  fetchMultiplayerRoom,
  leaveMultiplayerRoom,
  multiplayerSocketUrl,
  removeMultiplayerParticipant,
  startMultiplayerRoom,
  submitMultiplayerAnswer,
} from "@/src/modules/multiplayer/model/multiplayer-api";
import { MultiplayerCommandError, isRoomNotFoundError } from "@/src/modules/multiplayer/model/multiplayer-errors";
import { parseMultiplayerAnswerResult, parseMultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-parsers";
import type { MultiplayerAnswerResult, MultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-types";

export interface RoomSyncTiming {
  /** `GET /multiplayer/rooms/{id}` period, kept up even while the socket is open. */
  pollMs: number;
  /** Socket ping period; also what keeps a host's room alive (closed after 60 s of silence). */
  heartbeatMs: number;
  /** Socket silence after which it is treated as dead. */
  heartbeatTimeoutMs: number;
  /** Reconnect delay, multiplied by the attempt (up to 6×). */
  reconnectMs: number;
}

/** Lobbies (sync.dart defaults). */
export const LOBBY_SYNC_TIMING: RoomSyncTiming = {
  pollMs: 3_000,
  heartbeatMs: 15_000,
  heartbeatTimeoutMs: 45_000,
  reconnectMs: 5_000,
};

/** Match (multiplayer_match_screen.dart overrides). */
export const MATCH_SYNC_TIMING: RoomSyncTiming = {
  pollMs: 1_000,
  heartbeatMs: 5_000,
  heartbeatTimeoutMs: 12_000,
  reconnectMs: 2_000,
};

const COMMAND_TIMEOUT_MS = 12_000;
const MAX_RECONNECT_MULTIPLIER = 6;

export interface RoomSyncHandlers {
  /** A newer snapshot of the room, from the socket, polling or an action. */
  onRoom: (room: MultiplayerRoom) => void;
  /** The room is gone (`room.closed`, a `closed` snapshot or 404); the sync has stopped. */
  onClosed: () => void;
  /** False while neither the socket nor polling reaches the room. */
  onOnlineChange: (online: boolean) => void;
}

/** The socket can't carry a command (not open, closed meanwhile or no answer in time): go over REST. */
class SocketUnavailableError extends Error {}

interface PendingCommand {
  resolve: (result: unknown) => void;
  reject: (error: unknown) => void;
  timer: number;
}

/**
 * Live link to one room (MultiplayerRoomSyncSession, lib/services/multiplayer/sync.dart):
 * WebSocket with ping heartbeat and reconnect backoff, plus REST polling that never stops,
 * because the API runs several workers with in-memory sockets and only moves a timed-out
 * round when someone reads the room. Actions go over the socket (`command` + `request_id`)
 * and fall back to REST when it can't carry them. Older snapshots (by `server_time`) are
 * dropped, so polling and the socket never step the room back.
 */
export class MultiplayerRoomSync {
  private socket: WebSocket | null = null;
  private socketOpen = false;
  private connecting = false;
  private restOk = true;
  private online = true;
  private stopped = false;
  /** Own leave in flight: the broadcasts it causes are not news to this player. */
  private leaving = false;
  private pollTimer: number | undefined;
  private heartbeatTimer: number | undefined;
  private reconnectTimer: number | undefined;
  private reconnectAttempts = 0;
  private lastSocketActivity = 0;
  private refreshing: Promise<MultiplayerRoom | null> | null = null;
  private latestServerTime: number | null = null;
  private commandSequence = 0;
  private readonly pending = new Map<string, PendingCommand>();

  constructor(
    private readonly roomId: number,
    private readonly timing: RoomSyncTiming,
    private readonly handlers: RoomSyncHandlers,
  ) {}

  start(room: MultiplayerRoom) {
    this.latestServerTime = room.serverTime;
    this.pollTimer = window.setInterval(() => void this.refresh(), this.timing.pollMs);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    void this.connect();
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    window.clearInterval(this.pollTimer);
    window.clearTimeout(this.reconnectTimer);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.dropSocket();
  }

  /** Reads the room now; concurrent calls share the request. Null when it failed. */
  refresh(): Promise<MultiplayerRoom | null> {
    if (this.stopped) return Promise.resolve(null);
    this.refreshing ??= fetchMultiplayerRoom(this.roomId)
      .then(
        (room) => {
          this.restOk = true;
          this.updateOnline();
          this.accept(room);
          return room;
        },
        (error: unknown) => {
          if (isRoomNotFoundError(error)) this.close();
          else {
            this.restOk = false;
            this.updateOnline();
          }
          return null;
        },
      )
      .finally(() => {
        this.refreshing = null;
      });
    return this.refreshing;
  }

  async startMatch(): Promise<MultiplayerRoom> {
    const room = await this.run("start_match", {}, parseMultiplayerRoom, () => startMultiplayerRoom(this.roomId));
    this.accept(room);
    return room;
  }

  async removeParticipant(participantId: number): Promise<MultiplayerRoom> {
    const room = await this.run("remove_participant", { participant_id: participantId }, parseMultiplayerRoom, () =>
      removeMultiplayerParticipant(this.roomId, participantId),
    );
    this.accept(room);
    return room;
  }

  async submitAnswer(questionId: number, selectedLetter: string): Promise<MultiplayerAnswerResult> {
    const result = await this.run(
      "submit_answer",
      { question_id: questionId, selected_letter: selectedLetter },
      parseMultiplayerAnswerResult,
      () => submitMultiplayerAnswer(this.roomId, questionId, selectedLetter),
    );
    this.accept(result.room);
    return result;
  }

  /** Leaves the room (a host closes it for everyone); room updates stop unless it fails. */
  async leave(): Promise<void> {
    this.leaving = true;
    try {
      await this.run("leave_room", {}, () => undefined, () => leaveMultiplayerRoom(this.roomId));
    } catch (error) {
      this.leaving = false;
      throw error;
    }
  }

  private readonly onVisibilityChange = () => {
    if (document.visibilityState !== "visible" || this.stopped) return;
    // Back on the tab: background timers may have been throttled, so catch up at once.
    void this.refresh();
    if (!this.socket && !this.connecting) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
      void this.connect();
    }
  };

  private accept(room: MultiplayerRoom) {
    if (this.stopped || this.leaving) return;
    if (room.status === "closed") {
      this.close();
      return;
    }
    if (room.serverTime !== null) {
      if (this.latestServerTime !== null && room.serverTime < this.latestServerTime) return;
      this.latestServerTime = room.serverTime;
    }
    this.handlers.onRoom(room);
  }

  private close() {
    if (this.stopped || this.leaving) return;
    this.stop();
    this.handlers.onClosed();
  }

  private updateOnline() {
    const online = this.socketOpen || this.restOk;
    if (this.stopped || online === this.online) return;
    this.online = online;
    this.handlers.onOnlineChange(online);
  }

  private async connect() {
    if (this.stopped || this.socket || this.connecting) return;
    this.connecting = true;
    let token: string | null = null;
    try {
      token = (await auth.currentUser?.getIdToken()) ?? null;
    } catch {
      token = null;
    } finally {
      this.connecting = false;
    }
    if (this.stopped || this.socket) return;
    if (!token) {
      this.scheduleReconnect();
      return;
    }

    const socket = new WebSocket(multiplayerSocketUrl(this.roomId, token));
    this.socket = socket;
    socket.onopen = () => {
      this.socketOpen = true;
      this.reconnectAttempts = 0;
      this.lastSocketActivity = Date.now();
      this.heartbeatTimer = window.setInterval(() => this.heartbeat(), this.timing.heartbeatMs);
      this.updateOnline();
    };
    socket.onmessage = (event: MessageEvent) => {
      this.lastSocketActivity = Date.now();
      this.handleMessage(event.data);
    };
    // A refused handshake (not a participant, room gone) also lands here, as close code 1006.
    socket.onclose = () => this.dropSocket();
  }

  private heartbeat() {
    if (!this.socket || !this.socketOpen) return;
    if (Date.now() - this.lastSocketActivity > this.timing.heartbeatTimeoutMs) {
      this.dropSocket();
      return;
    }
    try {
      this.socket.send(JSON.stringify({ type: "ping" }));
    } catch {
      this.dropSocket();
    }
  }

  /** Lets go of the socket; unless stopped, polls at once and schedules a reconnect. */
  private dropSocket() {
    const socket = this.socket;
    this.socket = null;
    this.socketOpen = false;
    window.clearInterval(this.heartbeatTimer);
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) socket.close();
    }
    for (const command of this.pending.values()) {
      window.clearTimeout(command.timer);
      command.reject(new SocketUnavailableError());
    }
    this.pending.clear();
    if (this.stopped || !socket) return;
    this.updateOnline();
    void this.refresh();
    this.scheduleReconnect();
  }

  private scheduleReconnect() {
    if (this.stopped || this.reconnectTimer !== undefined) return;
    this.reconnectAttempts += 1;
    const delay = this.timing.reconnectMs * Math.min(this.reconnectAttempts, MAX_RECONNECT_MULTIPLIER);
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.connect();
    }, delay);
  }

  private handleMessage(data: unknown) {
    let payload: unknown;
    try {
      payload = JSON.parse(String(data));
    } catch {
      return;
    }
    if (!isJsonObject(payload)) return;

    if (payload.event === "command.result" || payload.event === "command.error") {
      const command = this.pending.get(String(payload.request_id ?? ""));
      if (!command) return;
      this.pending.delete(String(payload.request_id));
      window.clearTimeout(command.timer);
      if (payload.event === "command.result") command.resolve(payload.result ?? {});
      else {
        const status = Number(payload.status_code);
        command.reject(
          new MultiplayerCommandError(
            String(payload.message ?? "").trim() || "Falha no comando multiplayer.",
            Number.isInteger(status) ? status : null,
          ),
        );
      }
      return;
    }
    if (payload.event === "room.closed") {
      this.close();
      return;
    }
    if (isJsonObject(payload.room)) this.accept(parseMultiplayerRoom(payload.room));
  }

  /** The action over the socket, or over REST when the socket can't carry it. */
  private async run<T>(
    action: string,
    payload: Record<string, unknown>,
    parse: (result: unknown) => T,
    overRest: () => Promise<T>,
  ): Promise<T> {
    try {
      return parse(await this.command(action, payload));
    } catch (error) {
      if (!(error instanceof SocketUnavailableError)) throw error;
      return overRest();
    }
  }

  private command(action: string, payload: Record<string, unknown>): Promise<unknown> {
    const socket = this.socket;
    if (!socket || !this.socketOpen) return Promise.reject(new SocketUnavailableError());
    const requestId = `cmd_${Date.now()}_${this.commandSequence++}`;
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    const timer = window.setTimeout(() => {
      this.pending.delete(requestId);
      reject(new SocketUnavailableError());
    }, COMMAND_TIMEOUT_MS);
    this.pending.set(requestId, { resolve, reject, timer });
    try {
      socket.send(JSON.stringify({ type: "command", request_id: requestId, action, payload }));
    } catch {
      window.clearTimeout(timer);
      this.pending.delete(requestId);
      reject(new SocketUnavailableError());
    }
    return promise;
  }
}
