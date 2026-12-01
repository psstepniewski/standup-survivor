import './style.css';
import { loadSprites } from './assets';
import { Game } from './game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const game = new Game();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  game.resize(window.innerWidth, window.innerHeight);
}

let last = performance.now();
function frame(now: number) {
  // clamp dt so a background tab doesn't teleport everything
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  game.update(dt);
  game.draw(ctx);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();

loadSprites().then(() => {
  last = performance.now();
  requestAnimationFrame(frame);
});
