// Best results, kept in this browser only.
const KEY = 'standup-survivor:records';

export interface Records {
  /** Longest time survived, in seconds of the workday. */
  bestElapsed: number;
  bestLevel: number;
  wins: number;
}

const EMPTY: Records = { bestElapsed: 0, bestLevel: 0, wins: 0 };

export function loadRecords(): Records {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

/** Saves the run and reports whether it beat the previous best time. */
export function saveRun(elapsed: number, level: number, won: boolean): boolean {
  const r = loadRecords();
  const isBest = elapsed > r.bestElapsed;
  const next: Records = {
    bestElapsed: Math.max(r.bestElapsed, elapsed),
    bestLevel: Math.max(r.bestLevel, level),
    wins: r.wins + (won ? 1 : 0),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode or storage disabled: records just won't stick
  }
  return isBest;
}
