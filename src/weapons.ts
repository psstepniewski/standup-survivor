import type { Enemy } from './enemies';
import type { Game } from './game';

export interface Projectile {
  kind: 'decline' | 'async';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** How many more enemies it can pass through. */
  pierce: number;
  /** For async replies: how many more times it hops to a new target. */
  bounces: number;
  life: number;
  spin: number;
  hit: Set<Enemy>;
}

export interface Weapon {
  id: string;
  level: number;
  update(dt: number, game: Game): void;
  /** Drawn below the actors (auras). */
  drawUnder?(ctx: CanvasRenderingContext2D, game: Game): void;
  /** Drawn above the actors (shields). */
  drawOver?(ctx: CanvasRenderingContext2D, game: Game): void;
}

/** Enemies' bodies sit above their feet; this is roughly the middle of the sprite. */
export const bodyY = (e: Enemy) => e.y - e.def.height * 0.45;

export function nearestEnemy(game: Game, x: number, y: number, exclude?: Set<Enemy>, maxDist = Infinity): Enemy | null {
  let best: Enemy | null = null;
  let bestD = maxDist * maxDist;
  for (const e of game.enemies) {
    if (e.dead || exclude?.has(e)) continue;
    const d = (e.x - x) ** 2 + (bodyY(e) - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function projectile(p: Partial<Projectile> & Pick<Projectile, 'kind' | 'x' | 'y' | 'vx' | 'vy' | 'damage'>): Projectile {
  return { radius: 12, pierce: 0, bounces: 0, life: 1.4, spin: 0, hit: new Set(), ...p };
}

/** "Odrzuć": fires a decline stamp at the nearest enemy. */
export class Decline implements Weapon {
  id = 'decline';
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
    const target = nearestEnemy(game, p.x, p.y - 30, undefined, 650);
    if (!target) return;
    const s = this.stats(game);
    this.cooldown = s.interval;
    const base = Math.atan2(bodyY(target) - (p.y - 30), target.x - p.x);
    for (let i = 0; i < s.count; i++) {
      const a = base + (i - (s.count - 1) / 2) * 0.18;
      game.projectiles.push(
        projectile({
          kind: 'decline',
          x: p.x,
          y: p.y - 30,
          vx: Math.cos(a) * 540,
          vy: Math.sin(a) * 540,
          radius: 12 * game.player.areaMul,
          damage: s.damage,
          pierce: s.pierce,
        }),
      );
    }
  }
}

/** "Słuchawki z ANC": a damaging bubble of silence around the player. */
export class Anc implements Weapon {
  id = 'anc';
  level = 1;
  tick = 0;
  pulse = 0;

  radius(game: Game) {
    return (75 + 14 * (this.level - 1)) * game.player.areaMul;
  }

  update(dt: number, game: Game) {
    this.pulse += dt;
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = 0.3;
    const p = game.player;
    const r = this.radius(game);
    const dmg = (4 + 2.5 * (this.level - 1)) * game.player.damageMul;
    for (const e of game.enemies) {
      if (e.dead) continue;
      const rr = r + e.def.radius * 0.5;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < rr * rr) game.damageEnemy(e, dmg, false);
    }
  }

  drawUnder(ctx: CanvasRenderingContext2D, game: Game) {
    const p = game.player;
    const x = p.x - game.camX;
    const y = p.y - game.camY;
    const r = this.radius(game);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.62); // lie flat on the carpet
    ctx.fillStyle = 'rgba(54, 194, 168, 0.16)';
    ctx.strokeStyle = 'rgba(54, 194, 168, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // sound waves travelling outwards
    for (let i = 0; i < 3; i++) {
      const t = (this.pulse * 0.8 + i / 3) % 1;
      ctx.globalAlpha = (1 - t) * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * t, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** "Do Not Disturb": blocks one hit, then recharges. */
export class Dnd implements Weapon {
  id = 'dnd';
  level = 1;
  recharge = 0;
  spin = 0;

  get ready() {
    return this.recharge <= 0;
  }

  consume(game: Game) {
    this.recharge = (8 - 1.2 * (this.level - 1)) * game.player.cooldownMul;
  }

  update(dt: number) {
    this.recharge = Math.max(0, this.recharge - dt);
    this.spin += dt;
  }

  drawOver(ctx: CanvasRenderingContext2D, game: Game) {
    if (!this.ready) return;
    const p = game.player;
    const x = p.x - game.camX;
    const y = p.y - game.camY - 34;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(232, 81, 58, 0.8)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -this.spin * 30;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // the little red "do not disturb" dot
    ctx.fillStyle = '#e8513a';
    ctx.strokeStyle = '#231c28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(26, -34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, -34);
    ctx.lineTo(30, -34);
    ctx.stroke();
    ctx.restore();
  }
}

/** "Odpiszę asynchronicznie": an email that hops between enemies. */
export class Async implements Weapon {
  id = 'async';
  level = 1;
  cooldown = 0.5;

  update(dt: number, game: Game) {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    const p = game.player;
    const target = nearestEnemy(game, p.x, p.y - 30, undefined, 500);
    if (!target) return;
    this.cooldown = (2.3 - 0.2 * (this.level - 1)) * game.player.cooldownMul;
    const a = Math.atan2(bodyY(target) - (p.y - 30), target.x - p.x);
    game.projectiles.push(
      projectile({
        kind: 'async',
        x: p.x,
        y: p.y - 30,
        vx: Math.cos(a) * 430,
        vy: Math.sin(a) * 430,
        radius: 13 * game.player.areaMul,
        damage: (16 + 6 * (this.level - 1)) * game.player.damageMul,
        bounces: 2 + this.level,
        life: 1.2,
      }),
    );
  }
}

/** Called by the game after a projectile hits something. */
export function retarget(game: Game, pr: Projectile) {
  if (pr.kind !== 'async' || pr.bounces <= 0) return false;
  const next = nearestEnemy(game, pr.x, pr.y, pr.hit, 320);
  if (!next) return false;
  pr.bounces--;
  const speed = Math.hypot(pr.vx, pr.vy);
  const a = Math.atan2(bodyY(next) - pr.y, next.x - pr.x);
  pr.vx = Math.cos(a) * speed;
  pr.vy = Math.sin(a) * speed;
  pr.life = 1.2;
  return true;
}

export function drawProjectile(ctx: CanvasRenderingContext2D, pr: Projectile, camX: number, camY: number) {
  ctx.save();
  ctx.translate(pr.x - camX, pr.y - camY);
  ctx.strokeStyle = '#231c28';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pr.kind === 'async') {
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    const w = pr.radius * 1.7;
    const h = pr.radius * 1.15;
    ctx.fillStyle = '#fdf8ef';
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(0, h * 0.1);
    ctx.lineTo(w / 2, -h / 2);
    ctx.stroke();
  } else {
    ctx.rotate(pr.spin);
    ctx.fillStyle = '#e8513a';
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3.5;
    const k = pr.radius * 0.45;
    ctx.beginPath();
    ctx.moveTo(-k, -k);
    ctx.lineTo(k, k);
    ctx.moveTo(k, -k);
    ctx.lineTo(-k, k);
    ctx.stroke();
  }
  ctx.restore();
}
