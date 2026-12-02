import type { Game } from './game';

const INK = '#231c28';
const PAPER = '#fdf8ef';
const FOCUS = '#36c2a8';
const DANGER = '#e8513a';
const XP = '#f2b632';

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, color: string) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(35, 28, 40, 0.55)';
  ctx.fill();
  if (t > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * t), h - 4, (h - 4) / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, align: CanvasTextAlign = 'left') {
  ctx.font = `800 ${size}px "Baloo 2", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = PAPER;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx: CanvasRenderingContext2D, game: Game) {
  const p = game.player;
  const left = 16;

  // story points: thin bar across the very top
  bar(ctx, 8, 6, game.width - 16, 12, p.xp / p.xpToNext, XP);

  const t = p.focus / p.maxFocus;
  label(ctx, 'FOCUS', left, 38, 18);
  bar(ctx, left + 70, 28, Math.min(220, game.width - 110), 20, t, t < 0.3 ? DANGER : FOCUS);
  label(ctx, `POZ. ${p.level}`, left, 66, 18);
}
