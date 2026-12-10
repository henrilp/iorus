/**
 * Les mesures du prototype : le lac seul (calcul déterministe), les six cibles du calibrage de la fiche 0031, et les
 * faits stylisés du moteur transposés au lac et au grenier.
 *
 * Les seuils des cibles ne sont pas dans la fiche : ce sont des propositions, à confirmer ou corriger par Henri.
 * Ils sont écrits ici, une fois, à côté de chaque cible.
 */
import { mean } from '../../sim/metrics';
import type { Composition } from '../../sim/types';
import { EGOISTS, FREE_RIDERS, GENEROUS } from '../../checks/stylizedFacts';
import { FISHER_DEFAULTS, type FisherMetrics, type FisherParams, FisherVillage } from './model';

export const SIZE = 30;
export const MIXED: Composition = { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } };
export { EGOISTS, FREE_RIDERS, GENEROUS };

// --- Le lac seul ---

export interface LakeYield {
  /** Prise moyenne d'un pêcheur par saison, hiver compris, une fois le lac stabilisé. */
  perFisher: number;
  /** Lac moyen, en fraction de la capacité. */
  stock: number;
}

/**
 * Le lac seul : `fishers` pêcheurs au même effort, sans aléa ni enfants, pendant 300 ans ; moyenne des 20 dernières
 * années. La capacité est celle d'un village de départ de `SIZE`.
 */
export function lakeAlone(p: FisherParams, fishers: number, effort: number): LakeYield {
  const cap = p.lakeCapacityPerVillager * SIZE;
  let stock = cap;
  const catches: number[] = [];
  const stocks: number[] = [];
  const seasons = 300 * p.seasonsPerYear;
  for (let s = 0; s < seasons; s++) {
    const winter = s % p.seasonsPerYear === p.seasonsPerYear - 1;
    const factor = winter ? 1 - p.winterSeverity : 1;
    const total = Math.min(stock, fishers * p.maxCatch * effort * (stock / cap) * factor);
    stock -= total;
    if (s >= seasons - 20 * p.seasonsPerYear) {
      catches.push(fishers > 0 ? total / fishers : 0);
      stocks.push(stock / cap);
    }
    stock = Math.min(cap, stock + p.lakeGrowth * stock * (1 - stock / cap));
  }
  return { perFisher: mean(catches), stock: mean(stocks) };
}

/** Le meilleur effort commun pour `fishers` pêcheurs : celui qui donne la plus grande prise durable. */
export function bestEffort(p: FisherParams, fishers: number): { effort: number } & LakeYield {
  let best = { effort: 0, ...lakeAlone(p, fishers, 0) };
  for (let e = 0.01; e <= 1.0001; e += 0.01) {
    const y = lakeAlone(p, fishers, e);
    if (y.perFisher > best.perFisher) best = { effort: Math.round(e * 100) / 100, ...y };
  }
  return best;
}

/** Le plus petit effort commun qui vide le lac (sous le seuil d'épuisement) pour `fishers` pêcheurs ; 1,01 si aucun. */
export function collapseEffort(p: FisherParams, fishers: number): number {
  for (let e = 0.01; e <= 1.0001; e += 0.01) {
    if (lakeAlone(p, fishers, e).stock < p.lakeDepletedThreshold) return Math.round(e * 100) / 100;
  }
  return 1.01;
}

/** Le plus petit nombre de pêcheurs à effort plein qui vide le lac, en multiple du village de départ. */
export function collapseSize(p: FisherParams): number {
  for (let n = 1; n <= 10 * SIZE; n++) if (lakeAlone(p, n, 1).stock < p.lakeDepletedThreshold) return n / SIZE;
  return Infinity;
}

// --- Les cibles ---

export interface Target {
  id: string;
  title: string;
  /** Ce qui est mesuré, et le seuil proposé. */
  label: string;
  value: number;
  op: '>' | '<';
  threshold: number;
  /** Vrai : un indicateur montré sans seuil, pas une cible. */
  indicator?: boolean;
}
export const targetHolds = (t: Target) => t.indicator === true || (t.op === '>' ? t.value > t.threshold : t.value < t.threshold);

export const SEEDS = [1, 2, 3, 4, 5];

export function runs(params: Partial<FisherParams>, composition: Composition, years: number, seeds = SEEDS): FisherMetrics[][] {
  return seeds.map((seed) => new FisherVillage({ seed, size: SIZE, composition, params }).runYears(years));
}

const span = (h: FisherMetrics[], fromYear: number, toYear: number) => h.filter((m) => m.year >= fromYear && m.year < toYear);
export const avg = (rs: FisherMetrics[][], f: (m: FisherMetrics) => number, fromYear: number, toYear: number) =>
  mean(rs.map((h) => mean(span(h, fromYear, toYear).map(f))));

/** Les cibles calculées sur le lac seul (cibles 1, 2, 4) : rapides, elles servent de premier tri. */
export function lakeTargets(params: Partial<FisherParams>): Target[] {
  const p = { ...FISHER_DEFAULTS, ...params };
  const best = bestEffort(p, SIZE);
  const full = lakeAlone(p, SIZE, 1);
  return [
    {
      id: 'C1',
      title: 'au départ, au meilleur effort commun, un adulte prend plus qu’il ne mange, avec de quoi élever un enfant',
      label: `prise par saison au meilleur effort (${best.effort.toFixed(2)}), hiver compris − (repas + un enfant)`,
      value: best.perFisher - (p.consumption + p.childConsumption),
      op: '>',
      threshold: 0,
    },
    {
      id: 'C2',
      title: 'le dilemme du lac existe dès le départ : le plein effort de tous donne nettement moins que le meilleur effort commun',
      label: 'prise au plein effort ÷ prise au meilleur effort (seuil proposé : 0,9)',
      value: best.perFisher > 0 ? full.perFisher / best.perFisher : 1,
      op: '<',
      threshold: 0.9,
    },
    {
      id: 'C4a',
      title: 'la surpêche appauvrit avant de tuer : au départ, même au plein effort de tous, chacun mange',
      label: 'prise par saison au plein effort de tous, hiver compris − repas',
      value: full.perFisher - p.consumption,
      op: '>',
      threshold: 0,
    },
    {
      id: 'C4b',
      title: 'la surpêche ne vide le lac qu’une fois le village grandi',
      label: 'pêcheurs à plein effort qui vident le lac, en multiple du village de départ (seuil proposé : 1,2)',
      value: collapseSize(p),
      op: '>',
      threshold: 1.2,
    },
  ];
}

/**
 * Cible 3 : un villageois qui ne verse rien et pêche comme les autres passe l'hiver sur sa propre réserve.
 * Mesuré dans le village mélangé, années 1 à 20 : parmi les hivers des adultes sans enfant qui n'ont rien versé de
 * l'année, la part où il a fallu du secours. Le village est rejoué saison par saison pour suivre chacun.
 */
function freeRiderWinter(params: Partial<FisherParams>, seeds = SEEDS): number {
  let winters = 0;
  let needed = 0;
  for (const seed of seeds) {
    const v = new FisherVillage({ seed, size: SIZE, composition: MIXED, params });
    const deposited = new Map<number, number>();
    for (let s = 0; s < 20 * v.params.seasonsPerYear && !v.extinct; s++) {
      const m = v.step();
      for (const f of v.villagers) deposited.set(f.id, (deposited.get(f.id) ?? 0) + f.last.deposited);
      if (!m.winter) continue;
      const deps = v.dependents();
      for (const f of v.villagers) {
        if (!f.last.actor || (deps.get(f.id)?.length ?? 0) > 0 || (deposited.get(f.id) ?? 0) > 0) continue;
        winters += 1;
        if (f.last.relief > 0 || f.last.hungry) needed += 1;
      }
      deposited.clear();
    }
  }
  return winters > 0 ? needed / winters : 0;
}

export function simTargets(params: Partial<FisherParams>, seeds = SEEDS): Target[] {
  const mixed = runs(params, MIXED, 150, seeds);
  const winterUncovered = mean(
    mixed.map((h) => {
      const w = span(h, 0, 20).filter((m) => m.winter);
      return w.length > 0 ? w.filter((m) => m.reliefUncovered > 0).length / w.length : 0;
    }),
  );
  // Cible 6, allégée (décision d'Henri, 2026-12-10) : le jeu est un bac à sable, une partie n'a pas à être stable.
  // Seule cible : le village peut grandir. Disparitions, chutes et morts de faim sont des indicateurs.
  const worstDrop = Math.max(
    ...mixed.map((h) => {
      let peak = 0;
      let drop = 0;
      for (const m of h) {
        peak = Math.max(peak, m.population);
        drop = Math.max(drop, peak > 0 ? 1 - m.population / peak : 0);
      }
      return drop;
    }),
  );
  const starvedShare = mean(mixed.map((h) => h.reduce((a, m) => a + m.starved, 0) / Math.max(1, h.reduce((a, m) => a + m.deaths, 0))));
  const growth = mean(mixed.map((h) => Math.max(...h.map((m) => m.population)))) / SIZE;
  const extinct = mixed.filter((h) => (h.at(-1)?.population ?? 0) === 0 || h.length < 150 * 4).length / mixed.length;
  const starvedPerRun = mean(mixed.map((h) => h.reduce((a, m) => a + m.starved, 0)));
  return [
    {
      id: 'C3',
      title: 'un villageois qui ne verse rien et pêche comme les autres passe l’hiver sur sa propre réserve',
      label: 'village mélangé, années 1-20 : part des hivers d’adultes sans enfant qui n’ont rien versé où il a fallu du secours (seuil proposé : 0,1)',
      value: freeRiderWinter(params, seeds),
      op: '<',
      threshold: 0.1,
    },
    {
      id: 'C5',
      title: 'dans un village mélangé, avec un dû modéré, le grenier couvre le secours d’un hiver ordinaire sans se vider',
      label: `village mélangé, dû ${(params.dueRate ?? FISHER_DEFAULTS.dueRate).toFixed(1)}, années 1-20 : part des hivers où le grenier n’a pas couvert tout le secours (seuil proposé : 0,1)`,
      value: winterUncovered,
      op: '<',
      threshold: 0.1,
    },
    {
      id: 'C6a',
      title: 'le village peut grandir',
      label: 'village mélangé, 150 ans : plus haute population ÷ départ, moyenne des graines (seuil proposé : 1,5)',
      value: growth,
      op: '>',
      threshold: 1.5,
    },
    {
      id: 'I0',
      title: 'indicateur : villages disparus',
      label: 'village mélangé, 150 ans : part des graines où le village disparaît',
      value: extinct,
      op: '<',
      threshold: 0,
      indicator: true,
    },
    {
      id: 'I1',
      title: 'indicateur : ampleur des famines',
      label: 'village mélangé, 150 ans : plus forte chute depuis le plus haut, pire graine',
      value: worstDrop,
      op: '<',
      threshold: 0,
      indicator: true,
    },
    {
      id: 'I2',
      title: 'indicateur : morts de faim',
      label: 'village mélangé, 150 ans : morts de faim par partie',
      value: starvedPerRun,
      op: '<',
      threshold: 0,
      indicator: true,
    },
    {
      id: 'I3',
      title: 'indicateur : part des morts dues à la faim',
      label: 'village mélangé, 150 ans : morts de faim ÷ morts',
      value: starvedShare,
      op: '<',
      threshold: 0,
      indicator: true,
    },
  ];
}

// --- Les faits stylisés du moteur, transposés ---

/**
 * Les sept faits et l'hypothèse H1 du moteur (src/checks/), mêmes scénarios et mêmes seuils, lus dans le modèle de
 * la fiche : la part versée devient la part du surplus, l'étang devient le lac. Ce n'est pas encore une décision
 * sur leur place (fait ou hypothèse) : c'est la mesure qui doit l'éclairer.
 */
export function facts(params: Partial<FisherParams>, seeds = SEEDS): Target[] {
  const share = (m: FisherMetrics) => m.meanShare;
  const lake = (m: FisherMetrics) => m.lake;
  const generous = runs(params, GENEROUS, 100, seeds);
  const egoists = runs(params, EGOISTS, 100, seeds);
  const free = runs(params, FREE_RIDERS, 200, seeds);
  const freeG = runs({ ...params, sanctionsEnabled: true }, FREE_RIDERS, 10, seeds);
  const freeL = runs({ ...params, lakeSanctionsEnabled: true }, FREE_RIDERS, 60, seeds);
  const freeGL = runs({ ...params, sanctionsEnabled: true, lakeSanctionsEnabled: true }, FREE_RIDERS, 200, seeds);
  const disp = (m: FisherMetrics) => m.meanDisposition;
  const finalPop = (rs: FisherMetrics[][]) => Math.min(...rs.map((h) => (h.length >= 400 ? (h.at(-1)?.population ?? 0) : 0)));
  return [
    { id: 'F1', title: 'village généreux : part versée élevée', label: 'part du surplus versée, années 40-50', value: avg(generous, share, 40, 50), op: '>', threshold: 0.7 },
    { id: 'F1b', title: 'village généreux : le lac tient', label: 'lac, années 40-50', value: avg(generous, lake, 40, 50), op: '>', threshold: 0.5 },
    { id: 'F2', title: 'passager clandestin : sans sanction, la contribution décline', label: 'part versée : année 10 − année 1', value: avg(free, share, 9, 10) - avg(free, share, 0, 1), op: '<', threshold: -0.1 },
    { id: 'F3', title: 'sanctions : la contribution se maintient mieux', label: 'part versée en année 10 : avec − sans sanctions', value: avg(freeG, share, 9, 10) - avg(free, share, 9, 10), op: '>', threshold: 0.1 },
    { id: 'F4a', title: 'tragédie des communs : les égoïstes surexploitent', label: 'plus haut, sur les graines, du minimum du lac chez les égoïstes', value: Math.max(...egoists.map((h) => Math.min(...h.map(lake)))), op: '<', threshold: 0.5 },
    { id: 'F4b', title: 'tragédie des communs : écart avec les généreux', label: 'lac, années 40-60 : généreux − égoïstes', value: avg(generous, lake, 40, 60) - avg(egoists, lake, 40, 60), op: '>', threshold: 0.2 },
    { id: 'F5', title: 'sanctions de la surpêche : le lac est mieux préservé', label: 'lac, années 40-60 : avec − sans sanctions', value: avg(freeL, lake, 40, 60) - avg(free, lake, 40, 60), op: '>', threshold: 0.05 },
    { id: 'F6', title: 'invasion : sans sanction, les profiteurs gagnent', label: 'disposition moyenne : années 190-200 − départ', value: avg(free, disp, 190, 200) - mean(free.map((h) => h[0]?.meanDisposition ?? 0)), op: '<', threshold: -0.2 },
    { id: 'F7', title: 'invasion contenue avec les sanctions', label: 'disposition, années 190-200 : avec − sans sanctions', value: avg(freeGL, disp, 190, 200) - avg(free, disp, 190, 200), op: '>', threshold: 0.2 },
    { id: 'H1a', title: 'un village d’égoïstes survit', label: 'plus petite population finale des égoïstes (100 ans)', value: finalPop(egoists), op: '>', threshold: 0 },
    { id: 'H1b', title: 'plus petit qu’un village généreux', label: 'population, années 90-100 : généreux − égoïstes', value: avg(generous, (m) => m.population, 90, 100) - avg(egoists, (m) => m.population, 90, 100), op: '>', threshold: 0 },
  ];
}
