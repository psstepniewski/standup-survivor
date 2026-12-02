import { roundRect } from './hud';

/** A story point card dropped by a defeated enemy. */
export interface Pickup {
  x: number;
  y: number;
  value: number;
  /** Once caught by the magnet it flies to the player and never lets go. */
  attracted: boolean;
  age: number;
}

export function drawPickup(ctx: CanvasRenderingContext2D, p: Pickup, camX: number, camY: number) {
  const x = p.x - camX;
  const y = p.y - camY + Math.sin(p.age * 5) * 2;
  const big = p.value >= 5;
  const w = big ? 22 : 16;
  const h = big ? 28 : 21;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(p.age * 3) * 0.12);
  roundRect(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fillStyle = big ? '#ff6b3d' : '#f2b632';
  ctx.fill();
  ctx.strokeStyle = '#231c28';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#231c28';
  ctx.font = `800 ${big ? 15 : 12}px "Baloo 2", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.value), 0, 1);
  ctx.restore();
}
