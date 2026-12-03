import { drawSprite, sprites, type SpriteName } from './assets';
import { rand } from './math';

export type EnemyKind = 'ping' | 'meeting' | 'colleague' | 'ticket' | 'subtask' | 'incident' | 'boss';

export interface EnemyDef {
  sprite: SpriteName;
  /** Drawn height in px. */
  height: number;
  radius: number;
  speed: number;
  hp: number;
  /** Focus lost when it touches the player. */
  damage: number;
  /** Story points dropped (Fibonacci, obviously). */
  xp: number;
  /** Particle colour when it pops. */
  color: string;
  /** Sprites with text on them (badge, clock) must not be mirrored. */
  noFlip?: boolean;
  /** Elites get a pulsing glow and a health bar. */
  elite?: boolean;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  ping: { sprite: 'ping', height: 42, radius: 15, speed: 120, hp: 8, damage: 5, xp: 1, color: '#7a3a7e', noFlip: true },
  colleague: { sprite: 'colleague', height: 62, radius: 18, speed: 165, hp: 18, damage: 9, xp: 2, color: '#f5c63c' },
  meeting: { sprite: 'meeting', height: 70, radius: 26, speed: 55, hp: 45, damage: 14, xp: 3, color: '#3f8f4f', noFlip: true },
  ticket: { sprite: 'ticket', height: 66, radius: 22, speed: 80, hp: 34, damage: 10, xp: 2, color: '#0052cc', noFlip: true },
  subtask: { sprite: 'ticket', height: 34, radius: 12, speed: 150, hp: 7, damage: 5, xp: 1, color: '#0052cc', noFlip: true },
  incident: { sprite: 'incident', height: 84, radius: 28, speed: 92, hp: 300, damage: 22, xp: 8, color: '#e8513a', elite: true },
  boss: { sprite: 'boss', height: 230, radius: 78, speed: 72, hp: 4200, damage: 30, xp: 13, color: '#f08a3c', noFlip: true },
};

/** Shown the first time each enemy type turns up. */
export const INTROS: Partial<Record<EnemyKind, { name: string; desc: string; tip: string; boss?: boolean }>> = {
  ping: {
    name: 'Ping na Slacku',
    desc: 'Mały i szybki. Przychodzi stadami, a po @channel całą chmarą.',
    tip: 'Pojedynczy nie boli, ale tłum potrafi zjeść cały Focus.',
  },
  colleague: {
    name: '„Masz chwilkę?”',
    desc: 'Kolega z pytaniem. Biega szybciej niż reszta i nie odpuszcza.',
    tip: 'Ucieczka rzadko działa. Lepiej go odrzucić.',
  },
  meeting: {
    name: 'Spotkanie',
    desc: 'Wolne, ale wytrzymałe. Kontakt z nim boli bardziej niż ping.',
    tip: 'Trzymaj dystans i pozwól broniom zrobić swoje.',
  },
  ticket: {
    name: 'Ticket',
    desc: 'Po zamknięciu rozpada się na trzy szybkie subtaski.',
    tip: 'Nie zamykaj go tuż obok siebie.',
  },
  incident: {
    name: 'Incydent na produkcji',
    desc: 'Elitarny przeciwnik z paskiem zdrowia. Od 14:00 wraca regularnie.',
    tip: 'Twardy, ale zostawia 8 story pointów.',
  },
  boss: {
    name: 'Planowanie kwartalne',
    desc: 'Rzuca agendą na wszystkie strony i woła spotkania na „krótki sync”.',
    tip: 'Pokonaj go, żeby wyjść wcześniej, albo po prostu dotrwaj do 17:00.',
    boss: true,
  },
};

export class Enemy {
  hp: number;
  maxHp: number;
  dead = false;
  flash = 0;
  phase = rand(0, Math.PI * 2);
  facingLeft = false;

  constructor(
    public kind: EnemyKind,
    public def: EnemyDef,
    public x: number,
    public y: number,
    hpMul = 1,
  ) {
    this.hp = Math.round(def.hp * hpMul);
    this.maxHp = this.hp;
  }

  update(dt: number, tx: number, ty: number) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.x += (dx / len) * this.def.speed * dt;
    this.y += (dy / len) * this.def.speed * dt;
    this.facingLeft = dx < 0;
    this.phase += dt * (6 + this.def.speed / 40);
    this.flash = Math.max(0, this.flash - dt);
  }

  draw(ctx: CanvasRenderingContext2D, camX: number, camY: number) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    ctx.fillStyle = 'rgba(35, 28, 40, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, this.def.radius, this.def.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    if (this.def.elite) {
      const glow = 0.35 + Math.sin(this.phase * 0.7) * 0.15;
      ctx.fillStyle = `rgba(232, 81, 58, ${glow})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, this.def.radius * 1.6, this.def.radius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const bob = Math.sin(this.phase);
    drawSprite(ctx, sprites[this.def.sprite], sx, sy - Math.abs(bob) * 2.5, this.def.height, {
      flip: this.facingLeft && !this.def.noFlip,
      tilt: bob * 0.05,
      flash: this.flash > 0,
    });
    if (this.def.elite && this.hp < this.maxHp) {
      const w = 56;
      const top = sy - this.def.height - 14;
      ctx.fillStyle = 'rgba(35, 28, 40, 0.7)';
      ctx.fillRect(sx - w / 2, top, w, 7);
      ctx.fillStyle = '#e8513a';
      ctx.fillRect(sx - w / 2 + 1, top + 1, (w - 2) * (this.hp / this.maxHp), 5);
    }
  }
}

/** Keeps enemies from stacking into one blob. O(n²) but n stays small. */
export function separate(enemies: Enemy[]) {
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = (a.def.radius + b.def.radius) * 0.85;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      // heavier enemies get pushed less
      const wa = b.def.radius / (a.def.radius + b.def.radius);
      const nx = dx / d;
      const ny = dy / d;
      a.x -= nx * push * wa * 2;
      a.y -= ny * push * wa * 2;
      b.x += nx * push * (1 - wa) * 2;
      b.y += ny * push * (1 - wa) * 2;
    }
  }
}

/** A point just outside the visible area, so enemies walk in from off-screen. */
export function spawnPoint(cx: number, cy: number, w: number, h: number) {
  const angle = rand(0, Math.PI * 2);
  const r = Math.hypot(w, h) / 2 + 60;
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
}
