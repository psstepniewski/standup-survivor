// Small line icons for the upgrade cards (24×24, white stroke).
const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS: Record<string, string> = {
  decline: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>'),
  keyboard: svg('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  shortcuts: svg('<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>'),
  magnet: svg('<rect x="3" y="5" width="9" height="14" rx="1.5"/><rect x="12" y="3" width="9" height="14" rx="1.5" transform="rotate(12 16.5 10)"/>'),
  vacation: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  anc: svg('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'),
  dnd: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  async: svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
  coffee: svg('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3.5v2M12 3.5v2"/>'),
  monitor: svg('<rect x="2" y="5" width="9" height="8" rx="1"/><rect x="13" y="5" width="9" height="8" rx="1"/><path d="M6.5 13v4M17.5 13v4M4 19h5M15 19h5"/>'),
};

const images = new Map<string, HTMLImageElement>();

/** The same icon as an image, for drawing on the canvas HUD. */
export function iconImage(id: string): HTMLImageElement | undefined {
  if (!ICONS[id]) return undefined;
  let img = images.get(id);
  if (!img) {
    img = new Image();
    const markup = ICONS[id].replace('stroke="currentColor"', 'stroke="#ffffff"');
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`;
    images.set(id, img);
  }
  return img;
}
