/**
 * Ce que la carte montre de l'état du village, sans tableau (fiche 0031, « La carte ») : les claies de séchage devant
 * chaque porte pour la réserve du foyer, les caisses du grenier, les poissons qui se raréfient dans le lac, les maisons
 * vides, la maison du chef. Le même calcul sert à la vie à pied et à l'observateur.
 *
 * Ce sont des échelles d'affichage : elles ne changent aucune règle et ne tirent rien dans le hasard du moteur.
 * Pas de Phaser ni de DOM ici.
 */
import { isAdult, type Simulation } from '../../sim';

/** Un foyer, vu de la carte : tous ceux qui vivent dans la même maison (un enfant prend la maison de son parent). */
export interface Household {
  home: number;
  people: number;
  adults: number;
  /** Réserves de tous les habitants de la maison. */
  wealth: number;
  /** Ce que mangent en une saison les foyers des adultes de la maison. */
  need: number;
  /** Vrai si le chef en place vit ici. */
  chief: boolean;
}

/** Les foyers par emplacement de maison. Un emplacement absent est une maison vide. */
export function households(sim: Simulation): Map<number, Household> {
  const s = sim.state;
  const deps = sim.dependents();
  const out = new Map<number, Household>();
  for (const v of s.villagers) {
    const h = out.get(v.home) ?? { home: v.home, people: 0, adults: 0, wealth: 0, need: 0, chief: false };
    h.people += 1;
    h.wealth += v.wealth;
    if (isAdult(v, s.params)) {
      h.adults += 1;
      h.need += sim.need(v, deps);
    }
    if (s.chief?.id === v.id) h.chief = true;
    out.set(v.home, h);
  }
  return out;
}

/** Ce que mange tout le village en une saison. */
export function villageNeed(sim: Simulation): number {
  const deps = sim.dependents();
  return sim.state.villagers.filter((v) => isAdult(v, sim.state.params)).reduce((a, v) => a + sim.need(v, deps), 0);
}

/** Au plus tant de poissons sur une claie. */
export const RACK_MAX = 6;

/** Poissons sur la claie d'une maison : un par saison de repas que la réserve du foyer peut couvrir, au plus `RACK_MAX`. */
export function rackFish(wealth: number, need: number): number {
  if (wealth <= 0) return 0;
  if (need <= 0) return RACK_MAX;
  return Math.max(1, Math.min(RACK_MAX, Math.floor(wealth / need)));
}

/** Au plus tant de caisses devant le grenier. */
export const CRATE_MAX = 12;

/**
 * Caisses devant le grenier : une par saison de repas de tout le village que le grenier pourrait couvrir,
 * au plus `CRATE_MAX` ; une seule dès qu'il garde quelque chose. Le nombre exact de poissons est écrit à côté.
 */
export function granaryCrates(granary: number, need: number): number {
  if (granary < 0.5) return 0;
  if (need <= 0) return CRATE_MAX;
  return Math.max(1, Math.min(CRATE_MAX, Math.floor(granary / need)));
}

/** Ombres de poissons dessinées dans le lac plein. */
export const LAKE_FISH = 30;

/**
 * Oiseaux pêcheurs au-dessus du lac plein. Ils suivent le poisson : leur nombre est proportionnel au niveau du lac
 * (fraction de la capacité), comme les ombres de poissons, et ils se voient de loin, même quand l'eau est gelée.
 */
export const LAKE_BIRDS = 12;

export function lakeBirds(level: number): number {
  return Math.round(LAKE_BIRDS * Math.max(0, Math.min(1, level)));
}

/** Ombres de poissons dans le lac : proportionnelles à son niveau (fraction de la capacité). */
export function lakeFish(level: number): number {
  return Math.round(LAKE_FISH * Math.max(0, Math.min(1, level)));
}

/**
 * Le niveau du grenier, vu de l'intérieur (fiche 0041), en saisons de repas de tout le village : vide, bas (moins d'une
 * saison), moyen (moins de `GRANARY_HIGH`), haut. Ces seuils ne servent qu'à l'affichage ; ils sont dits dans l'aide.
 */
export const GRANARY_HIGH = 3;
export type GranaryLevel = 'empty' | 'low' | 'medium' | 'high';

export function granaryLevel(granary: number, need: number): GranaryLevel {
  if (granary < 0.5) return 'empty';
  const seasons = need > 0 ? granary / need : Infinity;
  return seasons < 1 ? 'low' : seasons < GRANARY_HIGH ? 'medium' : 'high';
}

/** Claies remplies à l'intérieur du grenier, sur `slots` : proportionnelles aux saisons de repas, pleines à une de plus que « haut ». */
export function granarySlots(granary: number, need: number, slots: number): number {
  if (granary < 0.5) return 0;
  const seasons = need > 0 ? granary / need : Infinity;
  return Math.max(1, Math.min(slots, Math.round((slots * seasons) / (GRANARY_HIGH + 1))));
}
