import { clockLabel, DAY_SECONDS } from './clock';
import type { Game } from './game';
import { iconImage } from './icons';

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

  // owned weapons, so it's clear what is doing the shooting
  game.weapons.forEach((w, i) => {
    const x = left + i * 42;
    const y = game.width < 560 ? 140 : 84; // below the clock on phones
    roundRect(ctx, x, y, 36, 36, 9);
    ctx.fillStyle = '#ff6b3d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    const img = iconImage(w.id);
    if (img?.complete) ctx.drawImage(img, x + 6, y + 6, 24, 24);
    roundRect(ctx, x + 23, y + 23, 17, 17, 8.5);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '800 11px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(w.level), x + 31.5, y + 32.5);
  });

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

  // event banners, wrapped instead of squeezed on narrow screens
  const size = narrow ? 18 : 22;
  const lineH = size + 4;
  let y = narrow ? 196 : clockY + 48;
  ctx.font = `800 ${size}px "Baloo 2", sans-serif`;
  for (const t of game.toasts) {
    const lines = wrap(ctx, t.text, game.width - 64);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 36;
    const h = lines.length * lineH + 12;
    const enter = Math.min(1, (3.2 - t.life) * 6);
    ctx.globalAlpha = Math.min(1, t.life * 2, enter);
    const top = y - (1 - enter) * 12;
    roundRect(ctx, cx - w / 2, top, w, h, Math.min(18, h / 2));
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, cx, top + 6 + lineH * (i + 0.5) + 1));
    ctx.globalAlpha = 1;
    y += h + 8;
  }

  // one-time tip near the bottom, styled differently from event banners
  const hint = game.hints[0];
  if (hint) {
    const hs = narrow ? 15 : 17;
    ctx.font = `800 ${hs}px "Nunito", sans-serif`;
    const lines = wrap(ctx, hint.text, Math.min(520, game.width - 72));
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40;
    const h = lines.length * (hs + 6) + 34;
    const bottom = game.height - (boss && !boss.dead ? 110 : 40);
    const top = bottom - h;
    ctx.globalAlpha = Math.min(1, hint.life * 2, (6 - hint.life) * 5);
    roundRect(ctx, cx - w / 2, top, w, h, 14);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = XP;
    ctx.font = `800 11px "Nunito", sans-serif`;
    ctx.fillText('PODPOWIEDŹ', cx, top + 14);
    ctx.fillStyle = PAPER;
    ctx.font = `800 ${hs}px "Nunito", sans-serif`;
    lines.forEach((l, i) => ctx.fillText(l, cx, top + 30 + (hs + 6) * (i + 0.5)));
    ctx.globalAlpha = 1;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
