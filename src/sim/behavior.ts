import type { SimParams } from './params';
import type { Rng } from './rng';
import type { Villager } from './types';

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/**
 * Le cœur du modèle : un mélange entre ce que le villageois ferait seul (sa disposition)
 * et ce qu'il croit que font les autres, dosé par son influençabilité.
 * La pente < 1 traduit le biais observé : on rend un peu moins que ce qu'on voit.
 *
 * À influençabilité égale, une disposition plus haute donne toujours au moins autant
 * (le coefficient de la disposition, 1 − influençabilité, n'est jamais négatif).
 */
export function conditionalChoice(
  disposition: number,
  influence: number,
  belief: number,
  params: Pick<SimParams, 'conditionalSlope'>,
): number {
  return (1 - influence) * disposition + influence * params.conditionalSlope * belief;
}

/**
 * La peur d'être sanctionné pousse vers la norme du domaine (jamais à faire moins bien) :
 * le dû au grenier, la modération qu'on croit être celle des autres au lac.
 */
function deter(base: number, norm: number, fear: number, params: SimParams): number {
  const fearFactor = Math.min(1, fear / params.fearSaturation);
  return base + Math.max(0, norm - base) * fearFactor;
}

/**
 * L'envie de donner au grenier (fiche 0035) : sa disposition et ce qu'il croit que les autres paient du dû, dosés par
 * son influençabilité, avec un peu d'imprévu. C'est la part de son surplus qu'il donnerait de lui-même.
 */
export function granaryWillingness(v: Villager, params: SimParams, rng: Rng): number {
  return clamp01(conditionalChoice(v.disposition, v.influence, v.beliefShare, params) + rng.normal(0, params.behaviorNoise));
}

/**
 * La part du dû qu'il paie. De lui-même, il en paie son envie fois ce qui lui reste une fois les repas de la saison
 * assurés (le surplus, puis la réserve), au plus le dû ; la peur des sanctions du grenier le pousse vers le dû entier.
 */
export function dueCompliance(willingness: number, capacity: number, due: number, fear: number, params: SimParams): number {
  const own = due > 0 ? Math.min(1, (willingness * capacity) / due) : 0;
  return clamp01(deter(own, 1, fear, params));
}

/**
 * Le don le plus haut, pris sur ce qui reste du surplus une fois le dû payé. Le joueur porte des poissons entiers :
 * il peut toujours en donner un s'il lui en reste un, même quand `giftShare` du reste fait moins d'un poisson.
 */
export function giftCap(left: number, params: SimParams, player: boolean): number {
  if (params.giftShare <= 0 || left <= 0) return 0;
  const cap = params.giftShare * left;
  return player ? Math.max(cap, Math.min(1, left)) : cap;
}

/** Modération au lac : 1 = ne pêche que le besoin de son foyer, 0 = pêche le plus possible. */
export function lakeRestraint(v: Villager, params: SimParams, rng: Rng): number {
  const base = conditionalChoice(v.disposition, v.influence, v.beliefRestraint, params);
  return clamp01(deter(base, v.beliefRestraint, v.fearLake, params) + rng.normal(0, params.behaviorNoise));
}

/**
 * L'effort de pêche : on pêche d'abord de quoi nourrir son foyer, la modération ne porte que sur l'effort au-delà
 * (fiche 0031, décision d'Henri du 2026-12-10). `needEffort` est l'effort qu'il faut, au niveau actuel du lac et
 * pour la saison, pour pêcher les repas du foyer (au plus 1).
 */
export function fishingEffort(restraint: number, needEffort: number): number {
  const need = clamp01(needEffort);
  return need + (1 - clamp01(restraint)) * (1 - need);
}

/** Probabilité de sanctionner un villageois en faute. */
export function sanctionProbability(v: Villager, params: SimParams): number {
  return v.disposition * params.sanctionPropensity;
}
