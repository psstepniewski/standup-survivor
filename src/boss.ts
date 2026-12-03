import type { Enemy } from './enemies';
import type { Game } from './game';
import { roundRect } from './hud';

/** Agenda items thrown by the boss. They hurt the player, not enemies. */
export interface Agenda {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  spin: number;
}

export const AGENDA_DAMAGE = 12;

/** "Planowanie kwartalne": sprays agenda items and calls people into quick syncs. */
export class BossBrain {
  fireTimer = 2.5;
  summonTimer = 6;
  volley = 0;

  constructor(public boss: Enemy) {}

  update(dt: number, game: Game) {
    const b = this.boss;
    if (b.dead) return;

    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      const enraged = b.hp < b.maxHp * 0.4;
      this.fireTimer = enraged ? 2.2 : 3.2;
      const count = enraged ? 16 : 12;
      const offset = (this.volley++ % 2) * (Math.PI / count);
      const cy = b.y - b.def.height * 0.5;
      for (let i = 0; i < count; i++) {
        const a = offset + (i / count) * Math.PI * 2;
        game.agenda.push({ x: b.x, y: cy, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, life: 5, spin: 0 });
      }
    }

    this.summonTimer -= dt;
    if (this.summonTimer <= 0) {
      this.summonTimer = 9;
      game.fx.text(b.x, b.y - b.def.height - 20, 'Krótki sync?', '#ffd28a');
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        game.spawn('meeting', { x: b.x + Math.cos(a) * 120, y: b.y + Math.sin(a) * 120 });
      }
    }
  }
}

export function drawAgenda(ctx: CanvasRenderingContext2D, a: Agenda, camX: number, camY: number) {
  ctx.save();
  ctx.translate(a.x - camX, a.y - camY);
  ctx.rotate(a.spin);
  roundRect(ctx, -9, -11, 18, 22, 3);
  ctx.fillStyle = '#f08a3c';
  ctx.fill();
  ctx.strokeStyle = '#231c28';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf8ef';
  ctx.fillRect(-5, -6, 10, 2);
  ctx.fillRect(-5, -1, 10, 2);
  ctx.fillRect(-5, 4, 6, 2);
  ctx.restore();
}
