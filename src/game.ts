import { AGENDA_DAMAGE, BossBrain, drawAgenda, type Agenda } from './boss';
import { DAY_SECONDS, Director } from './clock';
import { Enemy, ENEMIES, INTROS, separate, spawnPoint, type EnemyKind } from './enemies';
import { drawFloor } from './floor';
import { Fx } from './fx';
import { drawHud } from './hud';
import { rand } from './math';
import { drawPickup, type Pickup } from './pickups';
import { Player } from './player';
import { firstTime, seen } from './tutorial';
import { rollChoices, upgradeById, type UpgradeDef } from './upgrades';
import { bodyY, Decline, Dnd, drawProjectile, retarget, type Projectile, type Weapon } from './weapons';

const MAX_ENEMIES = 320;

export type GameState = 'title' | 'playing' | 'paused' | 'levelup' | 'intro' | 'over' | 'won';

export class Game {
  state: GameState = 'title';
  winReason: 'fajrant' | 'boss' = 'fajrant';
  boss?: BossBrain;
  agenda: Agenda[] = [];
  /** New enemy types waiting to be introduced. */
  introQueue: EnemyKind[] = [];
  introKind?: EnemyKind;
  /** Kinds already queued this run, so each card is shown once. */
  private queued = new Set<EnemyKind>();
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
  director = new Director();
  toasts: { text: string; life: number }[] = [];
  /** One-time tips; only the first is on screen. */
  hints: { text: string; life: number }[] = [];
  shake = 0;

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
  }

  spawn(kind: EnemyKind, at?: { x: number; y: number }, hpMul = Director.hpMul(this.elapsed)) {
    if (this.enemies.length >= MAX_ENEMIES && kind !== 'boss') return;
    const p = at ?? spawnPoint(this.player.x, this.player.y, this.width, this.height);
    const e = new Enemy(kind, ENEMIES[kind], p.x, p.y, hpMul);
    this.enemies.push(e);
    // only marked as seen once the card is actually on screen (see update),
    // so a run that ends or reloads first doesn't swallow the explanation
    if (INTROS[kind] && !seen(`enemy:${kind}`) && !this.queued.has(kind)) {
      this.queued.add(kind);
      this.introQueue.push(kind);
    }
    return e;
  }

  spawnBoss() {
    const e = this.spawn('boss', undefined, 1)!;
    this.boss = new BossBrain(e);
  }

  /** All player damage goes through here so Do Not Disturb can block it. */
  hurtPlayer(amount: number) {
    const p = this.player;
    if (p.invuln > 0) return false;
    const dnd = this.weapon<Dnd>('dnd');
    if (dnd?.ready) {
      dnd.consume(this);
      p.invuln = 0.6;
      this.fx.text(p.x, p.y - 90, 'Nie przeszkadzać!', '#ffb3a6');
      this.hint('dnd', 'Do Not Disturb zablokował trafienie. Odnowi się za kilka sekund.');
      return true;
    }
    p.hit(amount);
    this.shake = 0.25;
    if (p.focus < p.maxFocus / 2) this.hint('focus', 'Focus to twoje życie. Każdy kontakt z wrogiem go zjada, więc trzymaj dystans.');
    return true;
  }

  /** Surrounds the player with a circle of enemies. */
  spawnRing(kind: EnemyKind, count: number) {
    const r = Math.hypot(this.width, this.height) / 2 + 40;
    const offset = rand(0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      this.spawn(kind, { x: this.player.x + Math.cos(a) * r, y: this.player.y + Math.sin(a) * r });
    }
  }

  toast(text: string) {
    this.toasts.push({ text, life: 3.2 });
  }

  /** Shows a tip once per browser. */
  hint(id: string, text: string) {
    if (firstTime(`hint:${id}`)) this.hints.push({ text, life: 6 });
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
    this.hint('xp', 'Żółte karty to story pointy. Podejdź do nich, żeby je zebrać i awansować.');
    if (e.kind === 'boss') {
      this.fx.burst(e.x, e.y - 100, '#f08a3c', 60, 420);
      this.winReason = 'boss';
      this.state = 'won';
    }
    if (e.kind === 'ticket') {
      // closing a ticket just reveals its subtasks
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        this.spawn('subtask', { x: e.x + Math.cos(a) * 24, y: e.y + Math.sin(a) * 24 });
      }
    }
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
    if (u.kind === 'weapon' && next === 1) this.toast(`Nowa broń: ${u.name}, ${u.blurb}`);
    this.pendingLevels--;
    this.state = 'playing';
    this.offerLevelUp();
  }

  update(dt: number) {
    if (this.state !== 'playing') return;
    this.elapsed += dt;
    const p = this.player;
    p.update(dt);

    this.director.update(dt, this);
    this.boss?.update(dt, this);
    this.updateAgenda(dt);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (this.hints.length && (this.hints[0].life -= dt) <= 0) this.hints.shift();

    for (const w of this.weapons) w.update(dt, this);
    this.updateProjectiles(dt);
    this.updatePickups(dt);

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.update(dt, p.x, p.y);
      const reach = p.radius + e.def.radius * 0.8;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy < reach * reach && this.hurtPlayer(e.def.damage)) {
        // shove them apart a little so hits don't chain instantly
        const d = Math.hypot(dx, dy) || 1;
        if (e.kind === 'boss') {
          p.x -= (dx / d) * 60;
          p.y -= (dy / d) * 60;
        } else {
          e.x += (dx / d) * 40;
          e.y += (dy / d) * 40;
        }
      }
    }
    separate(this.enemies);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.fx.update(dt);

    if (p.focus <= 0) this.state = 'over';
    else if (this.state === 'playing' && this.elapsed >= DAY_SECONDS) {
      this.winReason = 'fajrant';
      this.state = 'won';
    } else if (this.state === 'playing' && this.introQueue.length) {
      this.introKind = this.introQueue.shift()!;
      firstTime(`enemy:${this.introKind}`);
      this.state = 'intro';
    } else if (this.state === 'playing') this.offerLevelUp();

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

  updateAgenda(dt: number) {
    const p = this.player;
    for (const a of this.agenda) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.spin += dt * 4;
      a.life -= dt;
      if ((a.x - p.x) ** 2 + (a.y - (p.y - 30)) ** 2 < 26 * 26 && this.hurtPlayer(AGENDA_DAMAGE)) a.life = 0;
    }
    this.agenda = this.agenda.filter((a) => a.life > 0);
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
    for (const a of this.agenda) drawAgenda(ctx, a, this.camX, this.camY);
    this.fx.draw(ctx, this.camX, this.camY);
    ctx.restore();

    if (this.state !== 'title') drawHud(ctx, this);
  }
}
