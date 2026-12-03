import { drawSprite, sprites } from './assets';
import { moveDir } from './input';

export class Player {
  x = 0;
  y = 0;
  radius = 18;
  speed = 220;
  maxFocus = 100;
  focus = 100;
  /** Seconds of invulnerability left after a hit. */
  invuln = 0;
  facingLeft = false;
  moving = false;
  walkTime = 0;

  level = 1;
  xp = 0;
  /** Story point pickup radius. */
  magnet = 125;
  damageMul = 1;
  cooldownMul = 1;
  /** Radius multiplier for auras and projectiles. */
  areaMul = 1;
  /** Focus regained per second. */
  regen = 0;

  get xpToNext() {
    return 3 + this.level * 3 + Math.floor(this.level ** 1.6);
  }

  update(dt: number) {
    const dir = moveDir();
    this.moving = dir.x !== 0 || dir.y !== 0;
    this.x += dir.x * this.speed * dt;
    this.y += dir.y * this.speed * dt;
    if (dir.x < 0) this.facingLeft = true;
    if (dir.x > 0) this.facingLeft = false;
    if (this.moving) this.walkTime += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.focus = Math.min(this.maxFocus, this.focus + this.regen * dt);
  }

  /** Returns true if the hit landed. */
  hit(amount: number): boolean {
    if (this.invuln > 0) return false;
    this.focus = Math.max(0, this.focus - amount);
    this.invuln = 0.8;
    return true;
  }

  draw(ctx: CanvasRenderingContext2D, camX: number, camY: number) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    ctx.fillStyle = 'rgba(35, 28, 40, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // blink while invulnerable
    if (this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0) return;

    const bob = this.moving ? Math.sin(this.walkTime * 14) : 0;
    // source art faces right
    drawSprite(ctx, sprites.player, sx, sy - Math.abs(bob) * 3, 72, {
      flip: this.facingLeft,
      tilt: bob * 0.06,
      flash: this.invuln > 0.45,
    });
  }
}
