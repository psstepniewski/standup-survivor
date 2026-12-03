import type { Vec } from './math';

const held = new Set<string>();

window.addEventListener('keydown', (e) => {
  held.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

const any = (...codes: string[]) => codes.some((c) => held.has(c));

/** Touch / mouse drag acts as a floating joystick. */
export const stick = {
  active: false,
  ox: 0,
  oy: 0,
  x: 0,
  y: 0,
  id: -1,
};

const STICK_RANGE = 50;

export function bindPointer(canvas: HTMLCanvasElement) {
  canvas.addEventListener('pointerdown', (e) => {
    if (stick.active) return;
    stick.active = true;
    stick.id = e.pointerId;
    stick.ox = stick.x = e.clientX;
    stick.oy = stick.y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stick.active || e.pointerId !== stick.id) return;
    stick.x = e.clientX;
    stick.y = e.clientY;
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== stick.id) return;
    stick.active = false;
    stick.id = -1;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

/** Normalised movement direction from WASD / arrow keys, or the drag joystick. */
export function moveDir(): Vec {
  let x = 0;
  let y = 0;
  if (any('KeyA', 'ArrowLeft')) x -= 1;
  if (any('KeyD', 'ArrowRight')) x += 1;
  if (any('KeyW', 'ArrowUp')) y -= 1;
  if (any('KeyS', 'ArrowDown')) y += 1;
  if (x === 0 && y === 0 && stick.active) {
    const dx = stick.x - stick.ox;
    const dy = stick.y - stick.oy;
    const len = Math.hypot(dx, dy);
    if (len < 8) return { x: 0, y: 0 };
    const t = Math.min(1, len / STICK_RANGE);
    return { x: (dx / len) * t, y: (dy / len) * t };
  }
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function drawStick(ctx: CanvasRenderingContext2D) {
  if (!stick.active) return;
  const dx = stick.x - stick.ox;
  const dy = stick.y - stick.oy;
  const len = Math.hypot(dx, dy) || 1;
  const k = Math.min(len, STICK_RANGE) / len;
  ctx.fillStyle = 'rgba(253, 248, 239, 0.18)';
  ctx.strokeStyle = 'rgba(35, 28, 40, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(stick.ox, stick.oy, STICK_RANGE, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(253, 248, 239, 0.7)';
  ctx.beginPath();
  ctx.arc(stick.ox + dx * k, stick.oy + dy * k, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
