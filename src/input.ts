import type { Vec } from './math';

const held = new Set<string>();

window.addEventListener('keydown', (e) => {
  held.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

const any = (...codes: string[]) => codes.some((c) => held.has(c));

/** Normalised movement direction from WASD / arrow keys. */
export function moveDir(): Vec {
  let x = 0;
  let y = 0;
  if (any('KeyA', 'ArrowLeft')) x -= 1;
  if (any('KeyD', 'ArrowRight')) x += 1;
  if (any('KeyW', 'ArrowUp')) y -= 1;
  if (any('KeyS', 'ArrowDown')) y += 1;
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
