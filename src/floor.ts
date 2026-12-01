import { hash2 } from './math';

const TILE = 96;
const CARPET_A = '#8f9a98';
const CARPET_B = '#87918f';
const SEAM = 'rgba(35, 28, 40, 0.12)';

/** Office carpet tiles with the occasional coffee stain, sticky note or cable. */
export function drawFloor(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number) {
  const x0 = Math.floor(camX / TILE) - 1;
  const y0 = Math.floor(camY / TILE) - 1;
  const x1 = Math.ceil((camX + w) / TILE) + 1;
  const y1 = Math.ceil((camY + h) / TILE) + 1;

  for (let ty = y0; ty < y1; ty++) {
    for (let tx = x0; tx < x1; tx++) {
      const px = tx * TILE - camX;
      const py = ty * TILE - camY;
      ctx.fillStyle = (tx + ty) % 2 === 0 ? CARPET_A : CARPET_B;
      ctx.fillRect(px, py, TILE, TILE);

      // carpet weave direction alternates per tile
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 12; i < TILE; i += 12) {
        if ((tx + ty) % 2 === 0) {
          ctx.moveTo(px + i, py + 4);
          ctx.lineTo(px + i, py + TILE - 4);
        } else {
          ctx.moveTo(px + 4, py + i);
          ctx.lineTo(px + TILE - 4, py + i);
        }
      }
      ctx.stroke();

      ctx.strokeStyle = SEAM;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);

      decorate(ctx, tx, ty, px, py);
    }
  }
}

function decorate(ctx: CanvasRenderingContext2D, tx: number, ty: number, px: number, py: number) {
  const r = hash2(tx, ty);
  const ox = px + 20 + hash2(ty, tx) * (TILE - 40);
  const oy = py + 20 + hash2(tx + 7, ty - 3) * (TILE - 40);

  if (r < 0.035) {
    // coffee stain
    ctx.strokeStyle = 'rgba(92, 58, 32, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ox, oy, 11, 0.3, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = 'rgba(92, 58, 32, 0.12)';
    ctx.beginPath();
    ctx.arc(ox, oy, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (r < 0.055) {
    // lost sticky note
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate((hash2(tx * 3, ty) - 0.5) * 1.2);
    ctx.fillStyle = '#f5d94a';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.fillStyle = 'rgba(35, 28, 40, 0.35)';
    ctx.fillRect(-6, -4, 12, 1.5);
    ctx.fillRect(-6, 0, 9, 1.5);
    ctx.restore();
  } else if (r < 0.07) {
    // cable
    ctx.strokeStyle = 'rgba(35, 28, 40, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, oy);
    ctx.bezierCurveTo(px + 30, oy - 25, px + 60, oy + 25, px + TILE, oy);
    ctx.stroke();
  }
}
