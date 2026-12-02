import './style.css';
import { loadSprites } from './assets';
import { Game } from './game';
import { escapeHtml, hideScreen, showScreen } from './ui';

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

function showLevelUp() {
  const g = game;
  const cards = g.choices
    .map((u, i) => {
      const next = (g.levels[u.id] ?? 0) + 1;
      const tag = next === 1 ? 'NOWE' : `POZ. ${next}`;
      return `<button class="card ${u.kind}" data-id="${u.id}">
        <span class="icon" aria-hidden="true">${u.icon}</span>
        <span class="text">
          <span class="name">${escapeHtml(u.name)} <em>${tag}</em></span>
          <span class="desc">${escapeHtml(u.describe(next))}</span>
        </span>
        <kbd>${i + 1}</kbd>
      </button>`;
    })
    .join('');
  const panel = showScreen(
    'level-up',
    `<h2>Awans!</h2><p class="sub">Wybierz jedno ulepszenie</p><div class="cards">${cards}</div>`,
    g.choices.map((u, i) => ({ label: '', key: String(i + 1), onClick: () => pick(u.id) })),
  );
  // the number keys are handled by showScreen; the visible UI is the cards
  panel.querySelector('.actions')?.remove();
  panel.querySelectorAll<HTMLButtonElement>('.card').forEach((b) => b.addEventListener('click', () => pick(b.dataset.id!)));
  panel.querySelector<HTMLButtonElement>('.card')?.focus();

  function pick(id: string) {
    hideScreen();
    g.chooseUpgrade(id);
  }
}

function onStateChange() {
  if (game.state === 'levelup') showLevelUp();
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

// handy for poking at the game from the devtools console during development
if (import.meta.env.DEV) Object.defineProperty(window, 'game', { get: () => game });

loadSprites().then(() => {
  last = performance.now();
  requestAnimationFrame(frame);
});
