import type { EnemyKind } from './enemies';
import type { Game } from './game';

/** One in-game hour lasts one real minute. */
export const SECONDS_PER_HOUR = 60;
export const DAY_START = 9;
export const DAY_END = 17;
export const DAY_SECONDS = (DAY_END - DAY_START) * SECONDS_PER_HOUR;

export const hourAt = (elapsed: number) => DAY_START + elapsed / SECONDS_PER_HOUR;

export function clockLabel(elapsed: number) {
  const h = hourAt(Math.min(elapsed, DAY_SECONDS));
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${hh}:${mm.toString().padStart(2, '0')}`;
}

/** Which enemies show up during each hour of the day, by weight. */
const MIX: Record<number, Partial<Record<EnemyKind, number>>> = {
  9: { ping: 1 },
  10: { ping: 4, colleague: 1 },
  11: { ping: 4, colleague: 2, meeting: 1 },
  12: { ping: 4, colleague: 2, meeting: 1 },
  13: { ping: 4, colleague: 2, meeting: 1, ticket: 2 },
  14: { ping: 5, colleague: 2, meeting: 2, ticket: 2 },
  15: { ping: 6, colleague: 3, meeting: 2, ticket: 3 },
  16: { ping: 6, colleague: 3, meeting: 2, ticket: 3 },
};

interface DayEvent {
  at: number; // in-game hour
  toast: string;
  run: (game: Game) => void;
}

const EVENTS: DayEvent[] = [
  { at: 9, toast: '9:00 – Dzień dobry! Slack już mruga.', run: () => {} },
  { at: 10, toast: 'Daily standup!', run: (g) => g.spawnRing('ping', 10) },
  { at: 11, toast: 'Spotkanie, które mogło być mailem', run: (g) => g.spawnRing('meeting', 5) },
  { at: 12, toast: 'Przerwa obiadowa. Trochę ciszej…', run: () => {} },
  { at: 13, toast: 'Sprint planning: nowe tickety!', run: (g) => g.spawnRing('ticket', 6) },
  { at: 14, toast: 'INCYDENT NA PRODUKCJI!', run: (g) => g.spawnRing('incident', 1) },
  { at: 15, toast: 'Ktoś napisał @channel', run: (g) => g.spawnRing('ping', 32) },
  { at: 16, toast: 'PLANOWANIE KWARTALNE', run: (g) => g.spawnBoss() },
  { at: 16.75, toast: 'Jeszcze 15 minut do fajrantu!', run: () => {} },
];

/** Decides what spawns when, based on the time of day. */
export class Director {
  spawnTimer = 0.5;
  incidentTimer = 0;
  nextEvent = 0;

  update(dt: number, game: Game) {
    const t = game.elapsed;
    const hour = hourAt(t);

    while (this.nextEvent < EVENTS.length && hour >= EVENTS[this.nextEvent].at) {
      const ev = EVENTS[this.nextEvent++];
      game.toast(ev.toast);
      ev.run(game);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const progress = Math.min(1, t / DAY_SECONDS);
      let interval = 1.0 - 0.82 * Math.sqrt(progress);
      if (hour >= 12 && hour < 12.5) interval *= 2.5; // lunch
      this.spawnTimer = interval;
      game.spawn(weighted(MIX[Math.min(16, Math.floor(hour))]));
    }

    // a fresh production incident every so often in the afternoon
    if (hour >= 14) {
      this.incidentTimer -= dt;
      if (this.incidentTimer <= 0) {
        this.incidentTimer = hour >= 15 ? 28 : 40;
        if (hour > 14.05) game.spawn('incident');
      }
    }
  }

  /** Enemies get tougher as the day drags on. */
  static hpMul(elapsed: number) {
    return 1 + (elapsed / DAY_SECONDS) * 1.6;
  }
}

function weighted(mix: Partial<Record<EnemyKind, number>>): EnemyKind {
  const entries = Object.entries(mix) as [EnemyKind, number][];
  let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) {
    if ((r -= w) <= 0) return k;
  }
  return entries[0][0];
}
