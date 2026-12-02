import type { Enemy } from './enemies';
import type { Game } from './game';

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** How many more enemies it can pass through. */
  pierce: number;
  life: number;
  spin: number;
  hit: Set<Enemy>;
}

export function nearestEnemy(game: Game, x: number, y: number, exclude?: Set<Enemy>, maxDist = Infinity): Enemy | null {
  let best: Enemy | null = null;
  let bestD = maxDist * maxDist;
  for (const e of game.enemies) {
    if (e.dead || exclude?.has(e)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

/** "Odrzuć" — fires a decline stamp at the nearest enemy. */
export class Decline {
  level = 1;
  cooldown = 0;

  stats(game: Game) {
    const l = this.level;
    return {
      interval: (0.95 - 0.08 * (l - 1)) * game.player.cooldownMul,
      damage: (12 + 4 * (l - 1)) * game.player.damageMul,
      count: 1 + Math.floor((l - 1) / 2),
      pierce: l >= 4 ? 1 : 0,
    };
  }

  update(dt: number, game: Game) {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    const p = game.player;
    const target = nearestEnemy(game, p.x, p.y, undefined, 650);
    if (!target) return;
    const s = this.stats(game);
    this.cooldown = s.interval;
    const base = Math.atan2(target.y - p.y, target.x - p.x);
    for (let i = 0; i < s.count; i++) {
      const a = base + (i - (s.count - 1) / 2) * 0.18;
      game.projectiles.push({
        x: p.x,
        y: p.y - 30,
        vx: Math.cos(a) * 540,
        vy: Math.sin(a) * 540,
        radius: 12,
        damage: s.damage,
        pierce: s.pierce,
        life: 1.4,
        spin: 0,
        hit: new Set(),
      });
    }
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, pr: Projectile, camX: number, camY: number) {
  ctx.save();
  ctx.translate(pr.x - camX, pr.y - camY);
  ctx.rotate(pr.spin);
  ctx.fillStyle = '#e8513a';
  ctx.strokeStyle = '#231c28';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const k = pr.radius * 0.45;
  ctx.beginPath();
  ctx.moveTo(-k, -k);
  ctx.lineTo(k, k);
  ctx.moveTo(k, -k);
  ctx.lineTo(-k, k);
  ctx.stroke();
  ctx.restore();
}
