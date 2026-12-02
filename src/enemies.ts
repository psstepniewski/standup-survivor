import { drawSprite, sprites, type SpriteName } from './assets';
import { rand } from './math';

export type EnemyKind = 'ping' | 'meeting' | 'colleague';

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
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  ping: { sprite: 'ping', height: 40, radius: 15, speed: 125, hp: 8, damage: 6, xp: 1, color: '#8a5ae0', noFlip: true },
  colleague: { sprite: 'colleague', height: 62, radius: 18, speed: 165, hp: 18, damage: 9, xp: 2, color: '#f5c63c' },
  meeting: { sprite: 'meeting', height: 70, radius: 26, speed: 55, hp: 45, damage: 14, xp: 3, color: '#3f8f4f', noFlip: true },
};

export class Enemy {
  hp: number;
  dead = false;
  flash = 0;
  phase = rand(0, Math.PI * 2);
  facingLeft = false;

  constructor(
    public kind: EnemyKind,
    public def: EnemyDef,
    public x: number,
    public y: number,
  ) {
    this.hp = def.hp;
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
    const bob = Math.sin(this.phase);
    drawSprite(ctx, sprites[this.def.sprite], sx, sy - Math.abs(bob) * 2.5, this.def.height, {
      flip: this.facingLeft && !this.def.noFlip,
      tilt: bob * 0.05,
      flash: this.flash > 0,
    });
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
