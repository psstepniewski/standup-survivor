import { clockLabel, DAY_SECONDS } from './clock';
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

  // the office clock
  const cx = game.width / 2;
  const narrow = game.width < 560;
  const clockY = narrow ? 104 : 46;
  label(ctx, clockLabel(game.elapsed), cx, clockY, 34, 'center');
  const dayW = 120;
  bar(ctx, cx - dayW / 2, clockY + 20, dayW, 8, Math.min(1, game.elapsed / DAY_SECONDS), '#fdf8ef');

  // boss health bar along the bottom
  const boss = game.boss?.boss;
  if (boss && !boss.dead) {
    const w = Math.min(560, game.width - 32);
    const x = (game.width - w) / 2;
    const y = game.height - 46;
    label(ctx, 'PLANOWANIE KWARTALNE', game.width / 2, y - 16, 20, 'center');
    bar(ctx, x, y, w, 18, boss.hp / boss.maxHp, '#f08a3c');
  }

  // event banners
  game.toasts.forEach((t, i) => {
    const a = Math.min(1, t.life * 2, (3.2 - t.life) * 6);
    ctx.globalAlpha = a;
    const y = clockY + 66 + i * 40 - (1 - Math.min(1, (3.2 - t.life) * 6)) * 12;
    ctx.font = '800 22px "Baloo 2", sans-serif';
    const w = Math.min(game.width - 32, ctx.measureText(t.text).width + 36);
    roundRect(ctx, cx - w / 2, y - 18, w, 36, 18);
    ctx.fillStyle = '#fdf8ef';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text, cx, y + 1, w - 24);
    ctx.globalAlpha = 1;
  });
}
