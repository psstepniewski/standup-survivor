// Remembers which intro cards and hints this browser has already seen,
// so returning players aren't stopped by the same explanations every run.
const KEY = 'standup-survivor:seen';

const memory = new Set<string>(read());

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function seen(id: string) {
  return memory.has(id);
}

/** Marks an explanation as shown. Returns true the first time only. */
export function firstTime(id: string) {
  if (memory.has(id)) return false;
  memory.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...memory]));
  } catch {
    // storage blocked: it'll just show again next session
  }
  return true;
}
