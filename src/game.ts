import { Enemy, ENEMIES, separate, spawnPoint, type EnemyKind } from './enemies';
import { drawFloor } from './floor';
import { pick } from './math';
import { Player } from './player';

const MAX_ENEMIES = 320;

export class Game {
  player = new Player();
  enemies: Enemy[] = [];
  camX = 0;
  camY = 0;
  width = 0;
  height = 0;
  elapsed = 0;
  spawnTimer = 0;

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
  }

  spawn(kind: EnemyKind) {
    if (this.enemies.length >= MAX_ENEMIES) return;
    const p = spawnPoint(this.player.x, this.player.y, this.width, this.height);
    this.enemies.push(new Enemy(kind, ENEMIES[kind], p.x, p.y));
  }

  update(dt: number) {
    this.elapsed += dt;
    this.player.update(dt);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.25, 1.2 - this.elapsed / 60);
      const pool: EnemyKind[] = ['ping', 'ping', 'ping', 'colleague', 'meeting'];
      this.spawn(pick(pool));
    }

    for (const e of this.enemies) e.update(dt, this.player.x, this.player.y);
    separate(this.enemies);
    this.enemies = this.enemies.filter((e) => !e.dead);

    this.camX = this.player.x - this.width / 2;
    this.camY = this.player.y - this.height / 2;
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawFloor(ctx, this.camX, this.camY, this.width, this.height);

    // painter's order: things lower on screen are drawn on top
    const actors: { y: number; draw: () => void }[] = this.enemies.map((e) => ({
      y: e.y,
      draw: () => e.draw(ctx, this.camX, this.camY),
    }));
    actors.push({ y: this.player.y, draw: () => this.player.draw(ctx, this.camX, this.camY) });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();
  }
}
