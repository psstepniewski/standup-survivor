import { Enemy, ENEMIES, separate, spawnPoint, type EnemyKind } from './enemies';
import { drawFloor } from './floor';
import { Fx } from './fx';
import { drawHud } from './hud';
import { pick, rand } from './math';
import { drawPickup, type Pickup } from './pickups';
import { Player } from './player';
import { rollChoices, upgradeById, type UpgradeDef } from './upgrades';
import { bodyY, Decline, Dnd, drawProjectile, retarget, type Projectile, type Weapon } from './weapons';

const MAX_ENEMIES = 320;

export type GameState = 'playing' | 'levelup' | 'over';

export class Game {
  state: GameState = 'playing';
  player = new Player();
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  /** Upgrade id -> current level. */
  levels: Record<string, number> = { decline: 1 };
  choices: UpgradeDef[] = [];
  pendingLevels = 0;
  weapons: Weapon[] = [new Decline()];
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

  weapon<T extends Weapon>(id: string): T | undefined {
    return this.weapons.find((w) => w.id === id) as T | undefined;
  }

  damageEnemy(e: Enemy, amount: number, showNumber = true) {
    if (e.dead) return;
    const dmg = Math.max(1, Math.round(amount));
    e.hp -= dmg;
    e.flash = 0.08;
    if (showNumber) this.fx.text(e.x, e.y - e.def.height, String(dmg));
    if (e.hp <= 0) this.kill(e);
  }

  kill(e: Enemy) {
    e.dead = true;
    this.kills[e.kind] = (this.kills[e.kind] ?? 0) + 1;
    this.fx.burst(e.x, e.y - e.def.height / 2, e.def.color, 12);
    this.pickups.push({ x: e.x, y: e.y - 10, value: e.def.xp, attracted: false, age: 0 });
  }

  gainXp(amount: number) {
    const p = this.player;
    p.xp += amount;
    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level++;
      this.pendingLevels++;
    }
  }

  /** Opens the level-up picker if there is a level waiting. */
  offerLevelUp() {
    if (this.pendingLevels <= 0) return;
    this.choices = rollChoices(this);
    if (!this.choices.length) {
      // everything maxed: just top up Focus
      this.pendingLevels = 0;
      this.player.focus = this.player.maxFocus;
      return;
    }
    this.state = 'levelup';
  }

  chooseUpgrade(id: string) {
    const u = upgradeById(id);
    const next = (this.levels[id] ?? 0) + 1;
    this.levels[id] = next;
    u.apply(this, next);
    this.pendingLevels--;
    this.state = 'playing';
    this.offerLevelUp();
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
    this.updatePickups(dt);

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.update(dt, p.x, p.y);
      const reach = p.radius + e.def.radius * 0.8;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy < reach * reach && p.invuln <= 0) {
        const dnd = this.weapon<Dnd>('dnd');
        if (dnd?.ready) {
          dnd.consume(this);
          p.invuln = 0.6;
          this.fx.text(p.x, p.y - 90, 'Nie przeszkadzać!', '#ffb3a6');
        } else {
          p.hit(e.def.damage);
          this.shake = 0.25;
        }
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
    else this.offerLevelUp();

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
        const r = pr.radius + e.def.radius;
        if ((e.x - pr.x) ** 2 + (bodyY(e) - pr.y) ** 2 > r * r) continue;
        pr.hit.add(e);
        this.damageEnemy(e, pr.damage);
        if (retarget(this, pr)) break;
        if (pr.pierce-- <= 0) pr.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  updatePickups(dt: number) {
    const p = this.player;
    for (const k of this.pickups) {
      k.age += dt;
      const dx = p.x - k.x;
      const dy = p.y - 30 - k.y;
      const d = Math.hypot(dx, dy);
      if (d < p.magnet) k.attracted = true;
      if (k.attracted) {
        const speed = Math.min(900, 300 + k.age * 200);
        k.x += (dx / (d || 1)) * speed * dt;
        k.y += (dy / (d || 1)) * speed * dt;
      }
      if (d < 24) {
        k.value = -k.value; // mark collected
        this.gainXp(-k.value);
      }
    }
    this.pickups = this.pickups.filter((k) => k.value > 0);
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    if (this.shake > 0) {
      const s = this.shake * 24;
      ctx.translate(rand(-s, s), rand(-s, s));
    }
    drawFloor(ctx, this.camX, this.camY, this.width, this.height);
    for (const k of this.pickups) drawPickup(ctx, k, this.camX, this.camY);
    for (const w of this.weapons) w.drawUnder?.(ctx, this);

    // painter's order: things lower on screen are drawn on top
    const actors: { y: number; draw: () => void }[] = this.enemies.map((e) => ({
      y: e.y,
      draw: () => e.draw(ctx, this.camX, this.camY),
    }));
    actors.push({ y: this.player.y, draw: () => this.player.draw(ctx, this.camX, this.camY) });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();

    for (const w of this.weapons) w.drawOver?.(ctx, this);
    for (const pr of this.projectiles) drawProjectile(ctx, pr, this.camX, this.camY);
    this.fx.draw(ctx, this.camX, this.camY);
    ctx.restore();

    drawHud(ctx, this);
  }
}
