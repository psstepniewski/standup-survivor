import './style.css';
import { loadSprites } from './assets';
import { clockLabel } from './clock';
import { ENEMIES, INTROS } from './enemies';
import { Game } from './game';
import { bindPointer, drawStick } from './input';
import { loadRecords, saveRun } from './records';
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
  game.state = 'playing';
  shownState = game.state;
}

function toTitle() {
  game = new Game();
  game.resize(window.innerWidth, window.innerHeight);
  shownState = game.state;
  showTitle();
}

const sprite = (name: string) => `${import.meta.env.BASE_URL}sprites/${name}.png`;

function showTitle() {
  const r = loadRecords();
  const record =
    r.bestElapsed > 0
      ? `<p class="record">Twój rekord: do ${clockLabel(r.bestElapsed)}, poziom ${r.bestLevel}${
          r.wins ? `, fajrant zaliczony ${r.wins}×` : ''
        }</p>`
      : '';
  showScreen(
    'title',
    `<div class="lineup" aria-hidden="true">
       <img src="${sprite('ping')}" alt="" class="s-ping" />
       <img src="${sprite('meeting')}" alt="" class="s-meeting" />
       <img src="${sprite('player')}" alt="" class="s-player" />
       <img src="${sprite('colleague')}" alt="" class="s-colleague" />
       <img src="${sprite('ticket')}" alt="" class="s-ticket" />
     </div>
     <h1>Standup Survivor</h1>
     <p>Przetrwaj dzień pracy od 9:00 do 17:00. Pingi, spotkania i&nbsp;„masz chwilkę?” nadciągają ze wszystkich stron.</p>
     <ul class="controls">
       <li><kbd>WASD</kbd> albo strzałki: ruch (na telefonie przeciągnij palcem)</li>
       <li>Atakujesz automatycznie</li>
       <li><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>: wybór ulepszenia</li>
       <li><kbd>Esc</kbd>: pauza</li>
     </ul>
     ${record}`,
    [{ label: 'Zacznij dzień', key: 'Enter', primary: true, onClick: newGame }],
  );
}

function pause() {
  if (game.state !== 'playing') return;
  game.state = 'paused';
}

function showPause() {
  showScreen(
    'paused',
    `<h2>Przerwa na kawę</h2><p class="sub">Jest ${clockLabel(game.elapsed)}. Slack poczeka.</p>`,
    [
      { label: 'Wróć do pracy', key: 'Esc', primary: true, onClick: resume },
      { label: 'Wyjdź do menu', onClick: toTitle },
    ],
  );
}

function resume() {
  hideScreen();
  game.state = 'playing';
  shownState = game.state;
}

window.addEventListener('keydown', (e) => {
  if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && game.state === 'playing') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

function showLevelUp() {
  const g = game;
  const cards = g.choices
    .map((u, i) => {
      const next = (g.levels[u.id] ?? 0) + 1;
      const weapon = u.kind === 'weapon';
      const tag =
        next === 1 ? (weapon ? 'NOWA BROŃ' : 'PASYWNE') : `${weapon ? 'BROŃ' : 'PASYWNE'} · POZ. ${next}`;
      return `<button class="card ${u.kind}" data-id="${u.id}">
        <span class="icon" aria-hidden="true">${u.icon}</span>
        <span class="text">
          <span class="name">${escapeHtml(u.name)} <em class="${next === 1 && weapon ? 'new' : ''}">${tag}</em></span>
          <span class="desc">${escapeHtml(u.describe(next))}</span>
        </span>
        <kbd>${i + 1}</kbd>
      </button>`;
    })
    .join('');
  const panel = showScreen(
    'level-up',
    `<h2>Awans!</h2>
     <p class="sub">Wybierz jedno ulepszenie. Bronie się sumują: nowa działa razem z tymi, które już masz.</p>
     <div class="cards">${cards}</div>`,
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

function showIntro() {
  const kind = game.introKind!;
  const intro = INTROS[kind]!;
  showScreen(
    `intro${intro.boss ? ' boss' : ''}`,
    `<p class="eyebrow">${intro.boss ? 'Boss' : 'Nowy przeciwnik'}</p>
     <img class="intro-sprite" src="${sprite(ENEMIES[kind].sprite)}" alt="" />
     <h2>${escapeHtml(intro.name)}</h2>
     <p>${escapeHtml(intro.desc)}</p>
     <p class="tip">${escapeHtml(intro.tip)}</p>`,
    [{ label: 'Dalej', key: 'Enter', primary: true, onClick: resume }],
  );
}

function onStateChange() {
  if (game.state === 'intro') showIntro();
  if (game.state === 'levelup') showLevelUp();
  if (game.state === 'paused') showPause();
  if (game.state === 'over') {
    const best = saveRun(game.elapsed, game.player.level, false);
    showScreen(
      'game-over',
      `<h2>Zostałeś wciągnięty w&nbsp;spotkanie</h2>
       <p class="sub">Focus spadł do zera o ${clockLabel(game.elapsed)}. Kalendarz wygrał tę rundę.</p>
       ${best ? '<p class="badge">Nowy rekord!</p>' : ''}
       ${statsHtml()}`,
      [
        { label: 'Jeszcze raz', key: 'Enter', primary: true, onClick: newGame },
        { label: 'Menu', onClick: toTitle },
      ],
    );
  }
  if (game.state === 'won') {
    saveRun(game.elapsed, game.player.level, true);
    const boss = game.winReason === 'boss';
    showScreen(
      'victory',
      `<h1>${boss ? 'Planowanie przełożone!' : 'Fajrant!'}</h1>
       <p class="sub">${
         boss
           ? `Pokonałeś Planowanie kwartalne o ${clockLabel(game.elapsed)} i wyszedłeś wcześniej.`
           : 'Jest 17:00. Zamykasz laptopa i nikt już nie ma „chwilki”.'
       }</p>
       ${statsHtml()}`,
      [
        { label: 'Kolejny dzień', key: 'Enter', primary: true, onClick: newGame },
        { label: 'Menu', onClick: toTitle },
      ],
    );
  }
}

/** End-of-day report. */
function statsHtml() {
  const k = (kind: string) => game.kills[kind] ?? 0;
  const rows: [string, number][] = [
    ['Zignorowane pingi', k('ping')],
    ['Spławieni koledzy', k('colleague')],
    ['Odrzucone spotkania', k('meeting')],
    ['Zamknięte tickety', k('ticket')],
    ['Subtaski', k('subtask')],
    ['Ugaszone incydenty', k('incident')],
    ['Przełożone planowania', k('boss')],
  ];
  const cells = rows
    .filter(([, n]) => n > 0)
    .map(([name, n]) => `<div><dt>${name}</dt><dd>${n}</dd></div>`)
    .join('');
  return `<dl class="stats">${cells}<div><dt>Poziom</dt><dd>${game.player.level}</dd></div></dl>`;
}

let last = performance.now();
function frame(now: number) {
  // clamp dt so a background tab doesn't teleport everything
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  game.update(dt);
  game.draw(ctx);
  drawStick(ctx);
  if (game.state !== shownState) {
    shownState = game.state;
    onStateChange();
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
bindPointer(canvas);

// handy for poking at the game from the devtools console during development
if (import.meta.env.DEV) Object.defineProperty(window, 'game', { get: () => game });

loadSprites()
  .then(() => {
    showTitle();
    last = performance.now();
    requestAnimationFrame(frame);
  })
  .catch((err: Error) => {
    showScreen('error', `<h2>Coś poszło nie tak</h2><p>${escapeHtml(err.message)}</p>`, [
      { label: 'Odśwież', primary: true, onClick: () => location.reload() },
    ]);
  });
