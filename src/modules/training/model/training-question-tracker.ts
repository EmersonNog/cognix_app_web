/** What gets reported with an answer (app's TrainingQuestionTracking). */
export interface QuestionTracking {
  usedHint: boolean;
  usedTutor: boolean;
  timeSeconds: number;
}

const MAX_TIME_SECONDS = 3600;

/**
 * Per question of a session: whether the hint or the voice tutor was used
 * and the time spent on it (app's TrainingQuestionTracker). Times are
 * session-clock seconds passed in by the caller; switching question banks
 * the time spent on the previous one.
 */
export class TrainingQuestionTracker {
  private readonly tracks = new Map<number, { usedHint: boolean; usedTutor: boolean; seconds: number }>();
  private focusedId: number | null = null;
  private focusedSince = 0;

  focus(questionId: number, now: number) {
    if (this.focusedId === questionId) return;
    this.bankFocused(now);
    this.focusedId = questionId;
    this.focusedSince = now;
  }

  markHint(questionId: number) {
    this.track(questionId).usedHint = true;
  }

  markTutor(questionId: number) {
    this.track(questionId).usedTutor = true;
  }

  snapshot(questionId: number, now: number): QuestionTracking {
    const track = this.tracks.get(questionId);
    let seconds = track?.seconds ?? 0;
    if (this.focusedId === questionId) seconds += now - this.focusedSince;
    return {
      usedHint: track?.usedHint ?? false,
      usedTutor: track?.usedTutor ?? false,
      timeSeconds: Math.min(Math.max(Math.floor(seconds), 0), MAX_TIME_SECONDS),
    };
  }

  /** After an answer is saved: a later re-answer starts from scratch. */
  reset(questionId: number, now: number) {
    this.tracks.delete(questionId);
    if (this.focusedId === questionId) this.focusedSince = now;
  }

  private bankFocused(now: number) {
    if (this.focusedId === null) return;
    const spent = now - this.focusedSince;
    if (spent > 0) this.track(this.focusedId).seconds += spent;
  }

  private track(questionId: number) {
    let track = this.tracks.get(questionId);
    if (!track) {
      track = { usedHint: false, usedTutor: false, seconds: 0 };
      this.tracks.set(questionId, track);
    }
    return track;
  }
}
