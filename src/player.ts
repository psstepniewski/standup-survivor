import { drawSprite, sprites } from './assets';
import { moveDir } from './input';

export class Player {
  x = 0;
  y = 0;
  radius = 18;
  speed = 220;
  facingLeft = false;
  moving = false;
  walkTime = 0;

  update(dt: number) {
    const dir = moveDir();
    this.moving = dir.x !== 0 || dir.y !== 0;
    this.x += dir.x * this.speed * dt;
    this.y += dir.y * this.speed * dt;
    if (dir.x < 0) this.facingLeft = true;
    if (dir.x > 0) this.facingLeft = false;
    if (this.moving) this.walkTime += dt;
  }

  draw(ctx: CanvasRenderingContext2D, camX: number, camY: number) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    // shadow
    ctx.fillStyle = 'rgba(35, 28, 40, 0.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = this.moving ? Math.sin(this.walkTime * 14) : 0;
    // source art faces right
    drawSprite(ctx, sprites.player, sx, sy - Math.abs(bob) * 3, 72, {
      flip: this.facingLeft,
      tilt: bob * 0.06,
    });
  }
}
