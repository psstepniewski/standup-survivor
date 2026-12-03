import type { Game } from './game';
import { ICONS } from './icons';
import { Anc, Async, Decline, Dnd, type Weapon } from './weapons';

export interface UpgradeDef {
  id: string;
  name: string;
  /** Inline SVG shown on the card. */
  icon: string;
  kind: 'weapon' | 'passive';
  maxLevel: number;
  /** Description of what the *next* level gives. */
  describe: (nextLevel: number) => string;
  /** One-liner for the "new weapon" banner. */
  blurb?: string;
  apply: (game: Game, level: number) => void;
}

/** Adds the weapon on first pick, then just bumps its level. */
function weaponUpgrade(make: () => Weapon) {
  return (g: Game, level: number) => {
    const probe = make();
    const w = g.weapon(probe.id) ?? (g.weapons.push(probe), probe);
    w.level = level;
  };
}

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'decline',
    name: 'Odrzuć',
    icon: ICONS.decline,
    kind: 'weapon',
    maxLevel: 5,
    describe: (l) =>
      ({
        2: 'Szybsze odrzucanie i +4 obrażeń.',
        3: 'Odrzucasz dwa zaproszenia naraz.',
        4: 'Pieczątka przebija jednego wroga.',
        5: 'Trzy pieczątki. Kalendarz jest pusty.',
      })[l] ?? '',
    blurb: 'strzela w najbliższego wroga',
    apply: weaponUpgrade(() => new Decline()),
  },
  {
    id: 'anc',
    name: 'Słuchawki z ANC',
    icon: ICONS.anc,
    kind: 'weapon',
    maxLevel: 5,
    describe: (l) => (l === 1 ? 'Strefa ciszy wokół ciebie rani wszystko, co podejdzie.' : 'Większa strefa ciszy i więcej obrażeń.'),
    blurb: 'rani wszystko w strefie wokół ciebie',
    apply: weaponUpgrade(() => new Anc()),
  },
  {
    id: 'dnd',
    name: 'Do Not Disturb',
    icon: ICONS.dnd,
    kind: 'weapon',
    maxLevel: 5,
    describe: (l) => (l === 1 ? 'Blokuje jedno trafienie, potem ładuje się 8 sekund.' : 'Status ładuje się szybciej.'),
    blurb: 'blokuje jedno trafienie',
    apply: weaponUpgrade(() => new Dnd()),
  },
  {
    id: 'async',
    name: 'Odpiszę asynchronicznie',
    icon: ICONS.async,
    kind: 'weapon',
    maxLevel: 5,
    describe: (l) => (l === 1 ? 'Mail, który odbija się między trzema wrogami.' : 'Mocniejszy mail, odbija się o jednego wroga więcej.'),
    blurb: 'mail odbija się między wrogami',
    apply: weaponUpgrade(() => new Async()),
  },
  {
    id: 'keyboard',
    name: 'Mechaniczna klawiatura',
    icon: ICONS.keyboard,
    kind: 'passive',
    maxLevel: 5,
    describe: () => '+15% obrażeń. Wszyscy w open space słyszą, że pracujesz.',
    apply: (g) => (g.player.damageMul += 0.15),
  },
  {
    id: 'shortcuts',
    name: 'Skróty klawiszowe',
    icon: ICONS.shortcuts,
    kind: 'passive',
    maxLevel: 5,
    describe: () => 'Bronie ładują się 8% szybciej.',
    apply: (g) => (g.player.cooldownMul *= 0.92),
  },
  {
    id: 'magnet',
    name: 'Planning poker',
    icon: ICONS.magnet,
    kind: 'passive',
    maxLevel: 3,
    describe: () => 'Story pointy przyciągasz z 50% większej odległości.',
    apply: (g) => (g.player.magnet *= 1.5),
  },
  {
    id: 'coffee',
    name: 'Kawa z ekspresu',
    icon: ICONS.coffee,
    kind: 'passive',
    maxLevel: 5,
    describe: () => '+8% szybkości ruchu i powolna regeneracja Focusu.',
    apply: (g) => {
      g.player.speed *= 1.08;
      g.player.regen += 0.5;
    },
  },
  {
    id: 'monitor',
    name: 'Drugi monitor',
    icon: ICONS.monitor,
    kind: 'passive',
    maxLevel: 3,
    describe: () => '+20% zasięgu strefy ciszy i rozmiaru pocisków.',
    apply: (g) => (g.player.areaMul += 0.2),
  },
  {
    id: 'vacation',
    name: 'Długi weekend',
    icon: ICONS.vacation,
    kind: 'passive',
    maxLevel: 3,
    describe: () => '+20 maksymalnego Focusu i pełna regeneracja.',
    apply: (g) => {
      g.player.maxFocus += 20;
      g.player.focus = g.player.maxFocus;
    },
  },
];

export function upgradeById(id: string) {
  return UPGRADES.find((u) => u.id === id)!;
}

/** Up to three random upgrades that aren't maxed out yet. */
export function rollChoices(game: Game, count = 3): UpgradeDef[] {
  const available = UPGRADES.filter((u) => (game.levels[u.id] ?? 0) < u.maxLevel);
  const pool = [...available];
  const out: UpgradeDef[] = [];
  while (out.length < count && pool.length) {
    out.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  }
  return out;
}
