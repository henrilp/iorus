/**
 * Le lac seul, calculé sans le moteur (fiche 0031, « Ce que l'arithmétique du lac impose ») : des pêcheurs au même
 * effort, sans aléa, sans enfants ni naissances, pendant 300 ans, avec l'hiver et la croissance logistique du moteur.
 * Il sert aux hypothèses sur le lac : ce que le lac peut donner ne dépend que de ses paramètres, pas des comportements.
 */
import { mean } from '../sim/metrics';
import type { SimParams } from '../sim/params';

export interface LakeYield {
  /** Prise moyenne d'un pêcheur par saison, hiver compris, une fois le lac stabilisé. */
  perFisher: number;
  /** Lac moyen, en fraction de la capacité. */
  stock: number;
}

/** `fishers` pêcheurs au même effort, sur un lac fait pour un village de départ de `size` ; moyenne des 20 dernières années. */
export function lakeAlone(p: SimParams, size: number, fishers: number, effort: number): LakeYield {
  const cap = p.lakeCapacityPerVillager * size;
  let stock = cap;
  const catches: number[] = [];
  const stocks: number[] = [];
  const seasons = 300 * p.seasonsPerYear;
  for (let s = 0; s < seasons; s++) {
    const winter = s % p.seasonsPerYear === p.seasonsPerYear - 1;
    const factor = winter ? 1 - p.winterSeverity : 1;
    const total = cap > 0 ? Math.min(stock, fishers * p.maxCatch * effort * (stock / cap) * factor) : 0;
    stock -= total;
    if (s >= seasons - 20 * p.seasonsPerYear) {
      catches.push(fishers > 0 ? total / fishers : 0);
      stocks.push(cap > 0 ? stock / cap : 0);
    }
    if (cap > 0) stock = Math.min(cap, stock + p.lakeGrowth * stock * (1 - stock / cap));
  }
  return { perFisher: mean(catches), stock: mean(stocks) };
}

/** Le meilleur effort commun pour `fishers` pêcheurs : celui qui donne la plus grande prise durable (par centièmes). */
export function bestEffort(p: SimParams, size: number, fishers: number): { effort: number } & LakeYield {
  let best = { effort: 0, ...lakeAlone(p, size, fishers, 0) };
  for (let i = 1; i <= 100; i++) {
    const y = lakeAlone(p, size, fishers, i / 100);
    if (y.perFisher > best.perFisher) best = { effort: i / 100, ...y };
  }
  return best;
}

/** Le plus petit nombre de pêcheurs à plein effort qui vide le lac (sous le seuil d'épuisement), en multiple du village de départ. */
export function collapseSize(p: SimParams, size: number): number {
  for (let n = 1; n <= 10 * size; n++) if (lakeAlone(p, size, n, 1).stock < p.lakeDepletedThreshold) return n / size;
  return 10;
}
