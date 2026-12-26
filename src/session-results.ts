/**
 * This project's own view of a finalized Session's results.
 *
 * Deliberately NOT derived from DriverLink's wire format: the formatter is
 * defined against this type so that formatting work can proceed while
 * DriverLink's integration surface is still being confirmed (ticket 06).
 * The adapter's job is to map DriverLink's payload onto this.
 *
 * This type grows as tickets land. It holds only what a shipped test needs.
 */

export type SessionType = "race" | "qualifying" | "practice";

export interface Event {
  /** The race weekend, e.g. "EMRA Spring Sprints". */
  name: string;
  /** The circuit, e.g. "Lime Rock Park". */
  track: string;
}

export interface Session {
  /** The session as the schedule names it, e.g. "Race 1". */
  name: string;
  type: SessionType;
}

export interface Driver {
  name: string;
  /** As it appears on the car, e.g. "07". Not numeric: leading zeros matter. */
  carNumber: string;
}

/**
 * Whether an entry was classified as a finisher. Non-finishers are never
 * dropped from a post: they are listed after the classified entries.
 */
export type EntryStatus = "classified" | "DNF" | "DNS" | "DQ";

export interface SessionEntry {
  /** Finishing position for a race; 1-based. */
  position: number;
  driver: Driver;
  /** The competitive category the entry ran in, e.g. "GT2". */
  class: string;
  status: EntryStatus;
  lapsCompleted: number;
  /**
   * Elapsed time to complete `lapsCompleted` laps, in milliseconds. Gaps are
   * derived from this. Absent when the entry never took the start.
   */
  totalTimeMs?: number;
  /** The entry's fastest lap of the Session, in milliseconds. */
  bestLapMs?: number;
}

export interface SessionResults {
  event: Event;
  session: Session;
  /**
   * Entries as the timing system supplied them, in no guaranteed order.
   * Ordering for display is the formatter's job.
   */
  entries: SessionEntry[];
}
