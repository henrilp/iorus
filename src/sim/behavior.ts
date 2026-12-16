import type { SimParams } from './params';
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
 * L'envie de donner au grenier (fiche 0035) : sa disposition et ce qu'il croit de la générosité des autres, dosés par
 * son influençabilité. Sans imprévu (fiche 0036) : deux villageois aux mêmes traits et aux mêmes croyances font pareil.
 */
export function granaryWillingness(v: Villager, params: SimParams): number {
  return clamp01(conditionalChoice(v.disposition, v.influence, v.beliefShare, params));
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
 * Ce qui manque à sa réserve pour passer l'hiver (fiche 0040) : `winterReserve` saisons de repas de son foyer, moins ce
 * qu'il a déjà. On pêche pour la compléter, et on ne donne qu'une fois qu'elle l'est.
 */
export function reserveGap(need: number, wealth: number, params: Pick<SimParams, 'winterReserve'>): number {
  return Math.max(0, params.winterReserve * need - wealth);
}

/**
 * Le don le plus haut (fiche 0040) : `giftShare` des repas de son foyer, pris sur ce qui reste de la prise une fois les
 * repas, le dû payé et la réserve d'hiver assurés. Le joueur porte des poissons entiers : il peut toujours en donner un
 * s'il lui en reste un.
 */
export function giftCap(left: number, need: number, params: Pick<SimParams, 'giftShare'>, player: boolean): number {
  if (params.giftShare <= 0 || left <= 0) return 0;
  const cap = params.giftShare * need;
  return Math.min(left, player ? Math.max(cap, Math.min(1, left)) : cap);
}

/** Modération au lac : 1 = ne pêche que ce qu'il lui faut, 0 = pêche en plus jusqu'à `excessShare` de son besoin. */
export function lakeRestraint(v: Villager, params: SimParams): number {
  const base = conditionalChoice(v.disposition, v.influence, v.beliefRestraint, params);
  return clamp01(deter(base, v.beliefRestraint, v.fearLake, params));
}

/**
 * Ce qu'un foyer vise à pêcher dans la saison, en poissons (fiche 0040) : ce qu'il lui faut (ses repas, le dû, ce qui
 * manque à sa réserve d'hiver), plus un excès que sa modération retient, au plus `excessShare` de ses repas. Personne
 * ne pêche plus sans raison : l'excès est ce que l'on garde pour soi, ou que l'on donne.
 */
export function fishingTarget(
  need: number,
  due: number,
  wealth: number,
  restraint: number,
  params: Pick<SimParams, 'winterReserve' | 'excessShare'>,
): number {
  return need + due + reserveGap(need, wealth, params) + (1 - clamp01(restraint)) * params.excessShare * need;
}

/**
 * L'effort de pêche : celui qu'il faut pour pêcher sa prise visée au niveau actuel du lac (la prise par effort suit le
 * stock, modèle de Schaefer), au plus 1. Quand le lac baisse, il faut plus d'effort pour la même prise, jusqu'à ne
 * plus y arriver.
 */
export function fishingEffort(target: number, perEffort: number): number {
  return perEffort > 0 ? Math.min(1, Math.max(0, target) / perEffort) : 1;
}

/** Probabilité de sanctionner un villageois en faute. */
export function sanctionProbability(v: Villager, params: SimParams): number {
  return v.disposition * params.sanctionPropensity;
}
