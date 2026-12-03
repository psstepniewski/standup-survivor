export interface Sprite {
  img: HTMLImageElement;
  /** White silhouette used for hit flashes. */
  flash: HTMLCanvasElement;
}

const NAMES = ['player', 'ping', 'meeting', 'colleague', 'ticket', 'incident', 'boss'] as const;
export type SpriteName = (typeof NAMES)[number];

export const sprites = {} as Record<SpriteName, Sprite>;

function load(name: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Nie udało się wczytać grafiki: ${name}`));
    img.src = `${import.meta.env.BASE_URL}sprites/${name}.png`;
  });
}

function silhouette(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

export async function loadSprites() {
  await Promise.all(
    NAMES.map(async (n) => {
      const img = await load(n);
      sprites[n] = { img, flash: silhouette(img) };
    }),
  );
}

/** Draws a sprite with its feet at (x, y), scaled to the given height. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  s: Sprite,
  x: number,
  y: number,
  height: number,
  opts: { flip?: boolean; flash?: boolean; tilt?: number; squash?: number } = {},
) {
  const scale = height / s.img.height;
  const w = s.img.width * scale;
  const sq = opts.squash ?? 1;
  ctx.save();
  ctx.translate(x, y);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.scale(opts.flip ? -1 : 1, 1);
  ctx.drawImage(opts.flash ? s.flash : s.img, -w / 2, -height * sq, w, height * sq);
  ctx.restore();
}
