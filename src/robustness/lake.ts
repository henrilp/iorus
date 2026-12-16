/**
 * Le lac et le village mélangé (fiche 0031).
 *
 * 1. Le lac seul : ce que le lac peut donner ne dépend que de ses paramètres. La grille montre la fenêtre étroite du
 *    dilemme : le rapport pêche maximale ÷ capacité par villageois doit valoir environ 0,20 avec un hiver à 0,5.
 * 2. Le village mélangé : famines, disparitions et secours sont des indicateurs, sans seuil (le jeu est un bac à
 *    sable). Ils sont mesurés pour les tailles de lac proposées au joueur et autour de la natalité par défaut.
 * 3. Les profiteurs au grenier : celui qui ne verse rien passe-t-il l'hiver sur sa propre réserve (ancienne cible 3
 *    de la fiche 0031) ? Mesuré par profil, dans le village à 15 % de profiteurs.
 * 4. Le voisinage de la configuration du jeu : la question ouverte de la fiche 0029, combien de voisins on observe.
 */
import { FREE_RIDERS, MIXED, SIZE } from '../checks/compositions';
import { bestEffort, collapseSize, lakeAlone } from '../checks/lake';
import { Simulation } from '../sim/engine';
import { mean } from '../sim/metrics';
import { DEFAULT_PARAMS, type SimParams } from '../sim/params';

// --- 1. Le lac seul ---

export const LAKE_WINTERS = [0, 0.25, 0.5];
export const LAKE_CAPACITIES = [150, 200, 300];
export const LAKE_RATIOS = [0.13, 0.15, 0.18, 0.2, 0.22, 0.25];

export interface LakeCell {
  winterSeverity: number;
  capacity: number;
  maxCatch: number;
  /** Meilleur effort commun du village de départ. */
  bestEffort: number;
  /** Prise par saison au meilleur effort − (repas + un enfant). */
  feeds: number;
  /** Prise au plein effort ÷ prise au meilleur effort. */
  dilemma: number;
  /** Prise par saison au plein effort de tous − repas. */
  fullFeeds: number;
  /** Pêcheurs à plein effort qui vident le lac, en multiple du village de départ. */
  collapse: number;
}

export function lakeCell(params: Partial<SimParams>): LakeCell {
  const p = { ...DEFAULT_PARAMS, ...params };
  const best = bestEffort(p, SIZE, SIZE);
  const full = lakeAlone(p, SIZE, SIZE, 1);
  return {
    winterSeverity: p.winterSeverity,
    capacity: p.lakeCapacityPerVillager,
    maxCatch: p.maxCatch,
    bestEffort: best.effort,
    feeds: best.perFisher - (p.consumption + p.childConsumption),
    dilemma: best.perFisher > 0 ? full.perFisher / best.perFisher : 1,
    fullFeeds: full.perFisher - p.consumption,
    collapse: collapseSize(p, SIZE),
  };
}

// --- 2. Le village mélangé : indicateurs ---

export const VILLAGE_YEARS = 150;

export interface VillageIndicators {
  /** Plus haute population ÷ départ, moyenne des graines. */
  growth: number;
  /** Graines où le village disparaît. */
  extinct: number;
  seeds: number;
  /** Morts de faim par partie. */
  starved: number;
  /** Plus forte chute depuis le plus haut, pire graine. */
  worstDrop: number;
  /** Lac moyen sur toute la partie. */
  lake: number;
  /** Part des hivers où le grenier n'a pas couvert tout le secours (ancienne cible 5). */
  winterUncovered: number;
}

export function villageIndicators(params: Partial<SimParams>, seeds: number[]): VillageIndicators {
  const growth: number[] = [];
  const drops: number[] = [];
  const starved: number[] = [];
  const lake: number[] = [];
  const uncovered: number[] = [];
  let extinct = 0;
  for (const seed of seeds) {
    const sim = new Simulation({ seed, size: SIZE, composition: MIXED, params });
    const spy = sim.state.params.seasonsPerYear;
    let peak = 0;
    let drop = 0;
    for (let s = 0; s < VILLAGE_YEARS * spy && !sim.state.extinct; s++) {
      const m = sim.step();
      peak = Math.max(peak, m.population);
      drop = Math.max(drop, peak > 0 ? 1 - m.population / peak : 0);
    }
    const h = sim.state.history;
    if (sim.state.extinct) extinct += 1;
    growth.push(Math.max(...h.map((m) => m.population)) / SIZE);
    drops.push(drop);
    starved.push(h.reduce((a, m) => a + m.starved, 0));
    lake.push(mean(h.map((m) => m.lake)));
    const w = h.filter((m) => m.winter);
    uncovered.push(w.length > 0 ? w.filter((m) => m.reliefUncovered > 0).length / w.length : 0);
  }
  return {
    growth: mean(growth),
    extinct,
    seeds: seeds.length,
    starved: mean(starved),
    worstDrop: Math.max(...drops),
    lake: mean(lake),
    winterUncovered: mean(uncovered),
  };
}

// --- 3. Les profiteurs au grenier ---

/** Ce que vivent un profil de villageois : les hivers où il a fallu du secours, et la part du dû payée. */
export interface ProfileIndicators {
  /** Hivers d'adultes sans enfant à charge, toutes graines confondues. */
  winters: number;
  /** Part de ces hivers où il leur a fallu du secours, ou où ils ont eu faim. */
  helped: number;
  /** Poissons du dû payés ÷ poissons dus, sur toute la partie. */
  paidShare: number;
}

/**
 * Le village à 15 % de profiteurs (disposition 0, insensibles aux autres), sur toute la partie : les profiteurs de
 * départ comparés aux autres pêcheurs. Les enfants des profiteurs héritent d'une disposition qui varie un peu : ils
 * comptent parmi les autres. On ne regarde que les adultes sans enfant à charge, pour comparer des foyers semblables.
 */
export function freeRiderIndicators(params: Partial<SimParams>, seeds: number[]): { riders: ProfileIndicators; others: ProfileIndicators } {
  const acc = () => ({ winters: 0, helped: 0, paid: 0, owed: 0 });
  const riders = acc();
  const others = acc();
  for (const seed of seeds) {
    const sim = new Simulation({ seed, size: SIZE, composition: FREE_RIDERS, params });
    const founders = new Set(sim.state.villagers.filter((v) => v.disposition === 0 && v.influence === 0).map((v) => v.id));
    const spy = sim.state.params.seasonsPerYear;
    for (let s = 0; s < VILLAGE_YEARS * spy && !sim.state.extinct; s++) {
      const m = sim.step();
      const deps = sim.dependents();
      for (const v of sim.state.villagers) {
        if (!v.last.actor || (deps.get(v.id)?.length ?? 0) > 0) continue;
        const a = founders.has(v.id) ? riders : others;
        a.paid += v.last.paid;
        a.owed += v.last.owed;
        if (!m.winter) continue;
        a.winters += 1;
        if (v.last.relief > 0 || v.last.hungry) a.helped += 1;
      }
    }
  }
  const done = (a: ReturnType<typeof acc>): ProfileIndicators => ({
    winters: a.winters,
    helped: a.winters > 0 ? a.helped / a.winters : 0,
    paidShare: a.owed > 0 ? a.paid / a.owed : 0,
  });
  return { riders: done(riders), others: done(others) };
}

/** Les réglages du village mélangé mesurés : les tailles de lac proposées au joueur, la natalité autour du défaut. */
export const VILLAGE_LAKES = [150, 200, 300];
export const VILLAGE_BIRTHS = [0.04, 0.05, 0.06];

// --- 3. Le voisinage ---

export const NEIGHBOR_COUNTS = [0, 2, 4, 6, 10];
