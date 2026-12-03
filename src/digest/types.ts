// Plan morning-digest § 1. The contract every part of § 2 builds against: commit this first.

/** A run log line's status, as the night's JSONL writes it. */
export type RunStatus = 'ok' | 'retry' | 'fail';

/** One line of `runs/<night>.jsonl`, once parsed. */
export type RunLine = {
  at: string;
  job: string;
  status: RunStatus;
  owner: string | null;
  error?: string;
};

/** One job's night, folded from all of its lines. */
export type DigestRow = {
  job: string;
  /** `null` when the log says so; views render it as `—`. */
  owner: string | null;
  /** Lines logged for this job. */
  runs: number;
  /** Lines with status `retry`. */
  retries: number;
  lastStatus: RunStatus;
  /** Error of the last line, `null` when it has none. */
  lastError: string | null;
  /** `at` of the first and last line, offset kept as logged (never converted to UTC). */
  firstAt: string;
  lastAt: string;
};

/** A night read from disk. `null` from `readNight` means there is no file for that night. */
export type Night = {
  night: string;
  /** Sorted by job. Empty when the file is empty: the page says "nothing ran". */
  rows: DigestRow[];
  /** Parsed lines by status, for the board's ok / retry / fail counts. */
  counts: Record<RunStatus, number>;
  /** Lines that did not parse. Counted, never thrown. */
  badLines: number;
};

/** Reads `<runsDir>/<night>.jsonl`. Returns `null` when the file does not exist. */
export type ReadNight = (runsDir: string, night: string) => Night | null;
