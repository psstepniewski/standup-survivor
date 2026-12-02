import type { Game } from './game';
import { ICONS } from './icons';
import { Decline } from './weapons';

export interface UpgradeDef {
  id: string;
  name: string;
  /** Inline SVG shown on the card. */
  icon: string;
  kind: 'weapon' | 'passive';
  maxLevel: number;
  /** Description of what the *next* level gives. */
  describe: (nextLevel: number) => string;
  apply: (game: Game, level: number) => void;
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
    apply: (g, l) => {
      const w = g.weapons.find((x) => x instanceof Decline);
      if (w) w.level = l;
    },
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
