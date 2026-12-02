import { Enemy, ENEMIES, separate, spawnPoint, type EnemyKind } from './enemies';
import { drawFloor } from './floor';
import { Fx } from './fx';
import { drawHud } from './hud';
import { pick, rand } from './math';
import { Player } from './player';
import { Decline, drawProjectile, type Projectile } from './weapons';

const MAX_ENEMIES = 320;

export type GameState = 'playing' | 'over';

export class Game {
  state: GameState = 'playing';
  player = new Player();
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  weapons = [new Decline()];
  fx = new Fx();
  kills: Record<string, number> = {};
  camX = 0;
  camY = 0;
  width = 0;
  height = 0;
  elapsed = 0;
  spawnTimer = 0;
  shake = 0;

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
  }

  spawn(kind: EnemyKind) {
    if (this.enemies.length >= MAX_ENEMIES) return;
    const p = spawnPoint(this.player.x, this.player.y, this.width, this.height);
    this.enemies.push(new Enemy(kind, ENEMIES[kind], p.x, p.y));
  }

  damageEnemy(e: Enemy, amount: number) {
    if (e.dead) return;
    const dmg = Math.round(amount);
    e.hp -= dmg;
    e.flash = 0.08;
    this.fx.text(e.x, e.y - e.def.height, String(dmg));
    if (e.hp <= 0) this.kill(e);
  }

  kill(e: Enemy) {
    e.dead = true;
    this.kills[e.kind] = (this.kills[e.kind] ?? 0) + 1;
    this.fx.burst(e.x, e.y - e.def.height / 2, e.def.color, 12);
  }

  update(dt: number) {
    if (this.state !== 'playing') return;
    this.elapsed += dt;
    const p = this.player;
    p.update(dt);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.25, 1.2 - this.elapsed / 60);
      const pool: EnemyKind[] = ['ping', 'ping', 'ping', 'colleague', 'meeting'];
      this.spawn(pick(pool));
    }

    for (const w of this.weapons) w.update(dt, this);
    this.updateProjectiles(dt);

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.update(dt, p.x, p.y);
      const reach = p.radius + e.def.radius * 0.8;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy < reach * reach && p.hit(e.def.damage)) {
        this.shake = 0.25;
        // shove the attacker back a little so hits don't chain instantly
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * 40;
        e.y += (dy / d) * 40;
      }
    }
    separate(this.enemies);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.fx.update(dt);

    if (p.focus <= 0) this.state = 'over';

    this.shake = Math.max(0, this.shake - dt);
    this.camX = p.x - this.width / 2;
    this.camY = p.y - this.height / 2;
  }

  updateProjectiles(dt: number) {
    for (const pr of this.projectiles) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.spin += dt * 10;
      pr.life -= dt;
      for (const e of this.enemies) {
        if (e.dead || pr.hit.has(e) || pr.life <= 0) continue;
        // enemies' bodies sit above their feet, so test against the body centre
        const ey = e.y - e.def.height * 0.45;
        const r = pr.radius + e.def.radius;
        if ((e.x - pr.x) ** 2 + (ey - pr.y) ** 2 > r * r) continue;
        pr.hit.add(e);
        this.damageEnemy(e, pr.damage);
        if (pr.pierce-- <= 0) pr.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    if (this.shake > 0) {
      const s = this.shake * 24;
      ctx.translate(rand(-s, s), rand(-s, s));
    }
    drawFloor(ctx, this.camX, this.camY, this.width, this.height);

    // painter's order: things lower on screen are drawn on top
    const actors: { y: number; draw: () => void }[] = this.enemies.map((e) => ({
      y: e.y,
      draw: () => e.draw(ctx, this.camX, this.camY),
    }));
    actors.push({ y: this.player.y, draw: () => this.player.draw(ctx, this.camX, this.camY) });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();

    for (const pr of this.projectiles) drawProjectile(ctx, pr, this.camX, this.camY);
    this.fx.draw(ctx, this.camX, this.camY);
    ctx.restore();

    drawHud(ctx, this);
  }
}
