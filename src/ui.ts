const overlay = document.getElementById('overlay')!;

export interface Action {
  label: string;
  /** Keyboard shortcut shown on the button. */
  key?: string;
  onClick: () => void;
  primary?: boolean;
}

let keyHandler: ((e: KeyboardEvent) => void) | null = null;

export function hideScreen() {
  overlay.innerHTML = '';
  overlay.classList.remove('active');
  if (keyHandler) window.removeEventListener('keydown', keyHandler);
  keyHandler = null;
}

/** Renders a centred panel with HTML content and a row of buttons. */
export function showScreen(className: string, html: string, actions: Action[]) {
  hideScreen();
  const panel = document.createElement('div');
  panel.className = `panel ${className}`;
  panel.innerHTML = html;

  const row = document.createElement('div');
  row.className = 'actions';
  for (const a of actions) {
    const b = document.createElement('button');
    b.className = a.primary ? 'btn primary' : 'btn';
    b.innerHTML = a.key ? `${a.label} <kbd>${a.key}</kbd>` : a.label;
    b.addEventListener('click', () => a.onClick());
    row.append(b);
  }
  if (actions.length) panel.append(row);
  overlay.append(panel);
  overlay.classList.add('active');

  keyHandler = (e: KeyboardEvent) => {
    const hit = actions.find(
      (a) => a.key && (e.key.toLowerCase() === a.key.toLowerCase() || (a.key === 'Esc' && e.key === 'Escape')),
    );
    if (hit) {
      e.preventDefault();
      hit.onClick();
    }
  };
  window.addEventListener('keydown', keyHandler);
  (row.querySelector('.primary') as HTMLButtonElement | null)?.focus();
  return panel;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
