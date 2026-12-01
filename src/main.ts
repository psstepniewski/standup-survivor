import './style.css';
import { loadSprites } from './assets';
import { Game } from './game';
import { hideScreen, showScreen } from './ui';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
let game = new Game();
let shownState = game.state;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  game.resize(window.innerWidth, window.innerHeight);
}

function newGame() {
  hideScreen();
  game = new Game();
  game.resize(window.innerWidth, window.innerHeight);
  shownState = game.state;
}

function onStateChange() {
  if (game.state === 'over') {
    const mins = Math.floor(game.elapsed / 60);
    const secs = Math.floor(game.elapsed % 60).toString().padStart(2, '0');
    showScreen(
      'game-over',
      `<h2>Zostałeś wciągnięty w&nbsp;spotkanie</h2>
       <p class="sub">Wytrzymałeś ${mins}:${secs}. Focus spadł do zera.</p>`,
      [{ label: 'Jeszcze raz', key: 'Enter', primary: true, onClick: newGame }],
    );
  }
}

let last = performance.now();
function frame(now: number) {
  // clamp dt so a background tab doesn't teleport everything
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  game.update(dt);
  game.draw(ctx);
  if (game.state !== shownState) {
    shownState = game.state;
    onStateChange();
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();

loadSprites().then(() => {
  last = performance.now();
  requestAnimationFrame(frame);
});
