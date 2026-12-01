import './style.css';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function draw() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.fillStyle = '#231c28';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fdf8ef';
  ctx.font = '48px "Lilita One", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Standup Survivor', w / 2, h / 2);
}

window.addEventListener('resize', resize);
resize();
document.fonts?.ready.then(draw);
