/**
 * Prototype de mesure du village de pêcheurs (fiche 0031, étape 1 de l'ordre de construction).
 *
 * Ce module est à part du moteur publié (`src/sim/`), qu'il ne modifie pas : il sert à mesurer le modèle de la
 * fiche et à proposer des valeurs avant toute implémentation dans le moteur. Il n'est lu ni par le labo, ni par le
 * prototype d'une vie, ni par le jeu. Il n'y a pas de joueur.
 *
 * Il reprend du moteur ce que la fiche garde tel quel : le générateur à graine, le choix conditionnel, les
 * sanctions graduées, les croyances, l'imitation du revenu, le chef. Ce qui change suit la fiche, dans l'ordre
 * d'une saison : saison et hiver, pêche, dépôt sur le surplus, sanctions, repas et secours, puis le reste.
 *
 * Une règle sort de la fiche : `restraintAboveNeed` (voir sa note), retenue par Henri le 2026-12-10 parce que
 * l'effort à 1 − modération affamait les généreux. Elle reste désactivable pour comparer. L'âge adulte est
 * passé à 15 ans à la demande d'Henri.
 */
import { clamp01, conditionalChoice } from '../../sim/behavior';
import { gini, mean } from '../../sim/metrics';
import { Rng } from '../../sim/rng';
import type { ChiefPath, Composition, Traits } from '../../sim/types';

export interface FisherParams {
  seasonsPerYear: number;

  // Le lac et la nourriture
  /** Pêche maximale d'un adulte par saison, effort plein et lac plein. */
  maxCatch: number;
  /** Variation aléatoire de la prise (écart relatif) ; remplace `harvestNoise`. */
  catchNoise: number;
  /** Capacité du lac, en poissons par villageois de départ. */
  lakeCapacityPerVillager: number;
  /** Taux de croissance logistique du lac, par saison. */
  lakeGrowth: number;
  /** En dessous de cette fraction de la capacité, le lac est épuisé (indicateur seulement). */
  lakeDepletedThreshold: number;
  /** Nourriture mangée par un adulte chaque saison. */
  consumption: number;
  /** Nourriture d'un enfant par saison, prise sur la réserve de son parent. */
  childConsumption: number;
  startingWealth: number;
  initialMaxAge: number;
  /** Part de la prise perdue pendant la dernière saison de l'année, l'hiver. */
  winterSeverity: number;
  /** Probabilité, au début de chaque année, qu'une mauvaise année commence ; 0 = jamais. */
  leanYearProbability: number;
  leanYearSeasons: number;
  /** Part de la prise perdue pendant une mauvaise année. */
  leanYearSeverity: number;

  // Le grenier
  /** Le dû : part du surplus que chacun est censé porter au grenier, quand il n'y a pas de chef. */
  dueRate: number;
  /** Le dû le plus haut qu'un chef peut fixer. */
  dueRateMax: number;

  // Comportement
  conditionalSlope: number;
  beliefLearningRate: number;
  behaviorNoise: number;
  /** Nombre de voisins observés le long de la rive ; 0 = tout le village. */
  observedNeighbors: number;
  /**
   * Variante hors fiche. Faux (la fiche) : l'effort vaut 1 − modération, comme aujourd'hui.
   * Vrai : on pêche d'abord de quoi nourrir son foyer, et la modération ne porte que sur l'effort au-delà,
   * comme le dépôt ne porte que sur le surplus.
   */
  restraintAboveNeed: boolean;

  // Sanctions
  sanctionsEnabled: boolean;
  lakeSanctionsEnabled: boolean;
  sanctionCost: number;
  sanctionFine: number;
  sanctionGap: number;
  sanctionPropensity: number;
  fearDecay: number;
  fearSaturation: number;

  // Générations
  adultAge: number;
  lifeExpectancy: number;
  lifeExpectancySd: number;
  starvationSeasons: number;
  fertileAgeMin: number;
  fertileAgeMax: number;
  /** Probabilité annuelle d'avoir un enfant en âge fertile, sans condition de réserve. */
  birthProbability: number;
  inheritanceNoise: number;
  imitationProbability: number;
  imitationRate: number;
  arrivalProbability: number;
  arrivalSize: number;
  chiefEnabled: boolean;
  chiefTermYears: number;
  chiefCandidates: number;
}

/**
 * Valeurs de départ du prototype : celles du moteur pour ce qui ne change pas, l'exemple de la fiche pour le lac
 * (24 et 150, donnés « pour fixer les idées »), et des valeurs d'essai pour le reste. Aucune n'est une proposition :
 * le rapport dit lesquelles atteignent les cibles.
 */
export const FISHER_DEFAULTS: FisherParams = {
  seasonsPerYear: 4,

  maxCatch: 24,
  catchNoise: 0.15,
  lakeCapacityPerVillager: 150,
  lakeGrowth: 0.3,
  lakeDepletedThreshold: 0.05,
  consumption: 8,
  childConsumption: 3,
  startingWealth: 20,
  initialMaxAge: 50,
  winterSeverity: 0.5,
  leanYearProbability: 0,
  leanYearSeasons: 4,
  leanYearSeverity: 0.5,

  dueRate: 0.3,
  dueRateMax: 0.6,

  conditionalSlope: 0.9,
  beliefLearningRate: 0.4,
  behaviorNoise: 0.04,
  observedNeighbors: 0,
  /** Retenue par Henri le 2026-12-10 : on pêche d'abord le besoin du foyer. */
  restraintAboveNeed: true,

  sanctionsEnabled: false,
  lakeSanctionsEnabled: false,
  sanctionCost: 1,
  sanctionFine: 3,
  sanctionGap: 0.1,
  sanctionPropensity: 0.3,
  fearDecay: 0.8,
  fearSaturation: 3,

  /** 15 ans : on commence à pêcher à 15 ans (décision d'Henri, 2026-12-10) ; 16 dans le moteur. */
  adultAge: 15,
  lifeExpectancy: 60,
  lifeExpectancySd: 8,
  starvationSeasons: 4,
  fertileAgeMin: 18,
  fertileAgeMax: 45,
  birthProbability: 0.25,
  inheritanceNoise: 0.05,
  imitationProbability: 0.1,
  imitationRate: 0.3,
  arrivalProbability: 0,
  arrivalSize: 5,
  chiefEnabled: false,
  chiefTermYears: 10,
  chiefCandidates: 3,
};

export interface FisherLast {
  /** Vrai s'il a pêché et déposé cette saison (adulte et pas chef). */
  actor: boolean;
  restraint: number;
  effort: number;
  caught: number;
  /** Ce qui reste de la prise une fois le foyer nourri pour la saison. */
  surplus: number;
  /** Part du surplus choisie. */
  share: number;
  deposited: number;
  /** Secours reçu du grenier pour son foyer. */
  relief: number;
  /** Ce que le grenier a donné au foyer du chef. */
  chiefTake: number;
  sanctionsGiven: number;
  sanctionsReceived: number;
  lakeSanctionsReceived: number;
  /** Vrai s'il lui a manqué de quoi manger après le secours. */
  hungry: boolean;
}

export interface Fisher {
  id: number;
  disposition: number;
  influence: number;
  /** Part de son surplus que le villageois croit que les autres portent au grenier. */
  beliefShare: number;
  beliefRestraint: number;
  fearGranary: number;
  fearLake: number;
  wealth: number;
  ageSeasons: number;
  lifespanYears: number;
  hungerSeasons: number;
  yearIncome: number;
  yearSeasons: number;
  /** Parts versées dans l'année, aux saisons où il avait un surplus, et le nombre de ces saisons. */
  yearShare: number;
  yearShareSeasons: number;
  parentId: number | null;
  /** Place de sa maison le long de la rive (un entier, qui peut être négatif pour les maisons ajoutées à gauche). */
  home: number;
  last: FisherLast;
}

export interface FisherMetrics {
  season: number;
  year: number;
  winter: boolean;
  leanYear: boolean;
  population: number;
  adults: number;
  /** Lac en fraction de sa capacité. */
  lake: number;
  lakeDepleted: boolean;
  granary: number;
  /** Prise moyenne d'un adulte qui pêche. */
  meanCatch: number;
  meanEffort: number;
  meanRestraint: number;
  /** Part de ceux qui pêchent qui ont un surplus. */
  withSurplus: number;
  /** Part moyenne du surplus portée au grenier, chez ceux qui en ont un. */
  meanShare: number;
  deposited: number;
  relief: number;
  chiefTake: number;
  /** Personnes à qui il a manqué de quoi manger après le secours. */
  hungry: number;
  /** Ménages qui ont demandé du secours, et part de leur besoin que le grenier n'a pas couverte. */
  reliefHouseholds: number;
  reliefUncovered: number;
  meanDisposition: number;
  meanWealth: number;
  wealthGini: number;
  due: number;
  hasChief: boolean;
  sanctions: number;
  lakeSanctions: number;
  births: number;
  deaths: number;
  starved: number;
  arrivals: number;
}

export interface FisherConfig {
  seed: number;
  size: number;
  composition: Composition;
  params?: Partial<FisherParams>;
}

interface Chief {
  id: number;
  path: ChiefPath;
  until: number;
}

const emptyLast = (): FisherLast => ({
  actor: false,
  restraint: 0,
  effort: 0,
  caught: 0,
  surplus: 0,
  share: 0,
  deposited: 0,
  relief: 0,
  chiefTake: 0,
  sanctionsGiven: 0,
  sanctionsReceived: 0,
  lakeSanctionsReceived: 0,
  hungry: false,
});

/** La peur d'une sanction pousse vers une cible (le dû au grenier, la modération des autres au lac), jamais en dessous. */
function deter(base: number, target: number, fear: number, p: FisherParams): number {
  return base + Math.max(0, target - base) * Math.min(1, fear / p.fearSaturation);
}

export class FisherVillage {
  readonly params: FisherParams;
  readonly rng: Rng;
  season = 0;
  villagers: Fisher[] = [];
  lakeStock: number;
  readonly lakeCapacity: number;
  granary = 0;
  due: number;
  rules: { granary: boolean; lake: boolean };
  chief: Chief | null = null;
  leanLeft = 0;
  extinct = false;
  history: FisherMetrics[] = [];
  private nextId = 0;
  private readonly composition: Composition;
  private nextLeft = -1;
  private nextRight: number;
  private arrivalsRight = true;
  /** Totaux de la saison, comptés avant le retrait des morts. */
  private counts = { sanctions: 0, lakeSanctions: 0, reliefHouseholds: 0, reliefUncovered: 0, deposited: 0, relief: 0, chiefTake: 0 };

  constructor(config: FisherConfig) {
    const p: FisherParams = { ...FISHER_DEFAULTS, ...config.params };
    this.params = p;
    this.rng = new Rng(config.seed);
    this.composition = config.composition;
    this.lakeCapacity = p.lakeCapacityPerVillager * config.size;
    this.lakeStock = this.lakeCapacity;
    this.due = p.dueRate;
    this.rules = { granary: p.sanctionsEnabled, lake: p.lakeSanctionsEnabled };
    this.nextRight = config.size;
    initialTraits(config.composition, config.size, this.rng).forEach((tr, i) => {
      const v = this.create(tr, null, i);
      v.ageSeasons = Math.floor(this.rng.range(p.adultAge, p.initialMaxAge) * p.seasonsPerYear);
      v.wealth = p.startingWealth;
      this.villagers.push(v);
    });
  }

  isAdult(v: Fisher): boolean {
    return v.ageSeasons >= this.params.adultAge * this.params.seasonsPerYear;
  }

  /** Enfants à la charge de chaque adulte : ses enfants vivants qui ne sont pas encore adultes. */
  dependents(): Map<number, Fisher[]> {
    const byId = new Map(this.villagers.map((v) => [v.id, v]));
    const out = new Map<number, Fisher[]>();
    for (const v of this.villagers) {
      if (this.isAdult(v) || v.parentId === null) continue;
      const parent = byId.get(v.parentId);
      if (!parent || !this.isAdult(parent)) continue;
      const list = out.get(parent.id) ?? [];
      list.push(v);
      out.set(parent.id, list);
    }
    return out;
  }

  /** Ce que mange le foyer d'un adulte en une saison. */
  need(v: Fisher, deps: Map<number, Fisher[]>): number {
    return this.params.consumption + this.params.childConsumption * (deps.get(v.id)?.length ?? 0);
  }

  /**
   * Les k adultes les plus proches le long de la rive, alternativement d'un côté et de l'autre.
   * Au bout de la rive, ils sont tous du même côté ; les deux bouts ne sont pas voisins.
   */
  neighbors(v: Fisher, among: Fisher[], k: number): Fisher[] {
    const line = [...among.filter((o) => o.id !== v.id), v].sort((a, b) => a.home - b.home || a.id - b.id);
    const j = line.indexOf(v);
    const want = Math.min(k, line.length - 1);
    const out: Fisher[] = [];
    for (let d = 1; out.length < want; d++) {
      const after = line[j + d];
      if (after) out.push(after);
      if (out.length >= want) break;
      const before = line[j - d];
      if (before) out.push(before);
    }
    return out;
  }

  get chiefVillager(): Fisher | undefined {
    const id = this.chief?.id;
    return id === undefined ? undefined : this.villagers.find((v) => v.id === id);
  }

  step(): FisherMetrics {
    const p = this.params;
    this.season += 1;
    for (const v of this.villagers) v.last = emptyLast();
    this.counts = { sanctions: 0, lakeSanctions: 0, reliefHouseholds: 0, reliefUncovered: 0, deposited: 0, relief: 0, chiefTake: 0 };

    // 1. La saison : l'hiver est la dernière saison de l'année ; une mauvaise année peut commencer avec l'année.
    const inYear = (this.season - 1) % p.seasonsPerYear;
    if (p.leanYearProbability > 0 && inYear === 0 && this.leanLeft === 0 && this.rng.chance(p.leanYearProbability)) {
      this.leanLeft = p.leanYearSeasons;
    }
    const winter = inYear === p.seasonsPerYear - 1;
    const lean = this.leanLeft > 0;
    const factor = (winter ? 1 - p.winterSeverity : 1) * (lean ? 1 - p.leanYearSeverity : 1);

    const adults = this.villagers.filter((v) => this.isAdult(v));
    const chief = this.chiefVillager;
    const actors = adults.filter((v) => v.id !== chief?.id);
    const deps = this.dependents();

    if (actors.length > 0) {
      this.fish(actors, factor, deps);
      this.deposit(actors, deps);
      if (this.rules.granary) this.counts.sanctions += this.sanctionGranary(adults, actors);
      if (this.rules.lake) this.counts.lakeSanctions += this.sanctionLake(adults, actors);
    }
    this.eat(deps, chief);
    for (const v of adults) {
      const l = v.last;
      v.yearIncome +=
        l.caught - l.deposited + l.relief + l.chiefTake -
        l.sanctionsGiven * p.sanctionCost -
        (l.sanctionsReceived + l.lakeSanctionsReceived) * p.sanctionFine;
      v.yearSeasons += 1;
      if (l.actor && l.surplus > 0) {
        v.yearShare += l.share;
        v.yearShareSeasons += 1;
      }
    }
    this.updateBeliefs(actors);
    for (const v of this.villagers) {
      v.fearGranary = v.fearGranary * p.fearDecay + v.last.sanctionsReceived * p.sanctionFine;
      v.fearLake = v.fearLake * p.fearDecay + v.last.lakeSanctionsReceived * p.sanctionFine;
    }
    if (this.leanLeft > 0) this.leanLeft -= 1;

    // 6. Le lac se repeuple, on vieillit, on meurt.
    const growth = p.lakeGrowth * this.lakeStock * (1 - this.lakeStock / this.lakeCapacity);
    this.lakeStock = Math.min(this.lakeCapacity, this.lakeStock + growth);
    for (const v of this.villagers) v.ageSeasons += 1;
    const { deaths, starved } = this.removeDead();

    let births = 0;
    let arrivals = 0;
    if (this.season % p.seasonsPerYear === 0) {
      births = this.reproduce();
      this.chooseChief();
      this.imitate();
      arrivals = this.arrive();
    }
    this.extinct = this.villagers.length === 0;
    const m = this.measure({ winter, lean, births, deaths, starved, arrivals });
    this.history.push(m);
    return m;
  }

  run(seasons: number): FisherMetrics[] {
    for (let i = 0; i < seasons && !this.extinct; i++) this.step();
    return this.history;
  }

  runYears(years: number): FisherMetrics[] {
    return this.run(years * this.params.seasonsPerYear);
  }

  /** 2. La pêche, selon Schaefer. Les tirages ne dépendent pas des choix : chacun tire sa modération et son aléa. */
  private fish(actors: Fisher[], factor: number, deps: Map<number, Fisher[]>): void {
    const p = this.params;
    const density = this.lakeCapacity > 0 ? this.lakeStock / this.lakeCapacity : 0;
    const raw = actors.map((v) => {
      const base = conditionalChoice(v.disposition, v.influence, v.beliefRestraint, p);
      const restraint = clamp01(deter(base, v.beliefRestraint, v.fearLake, p) + this.rng.normal(0, p.behaviorNoise));
      const noise = this.rng.normal(0, p.catchNoise);
      let effort = 1 - restraint;
      if (p.restraintAboveNeed) {
        const perEffort = p.maxCatch * density * factor;
        const needEffort = perEffort > 0 ? Math.min(1, this.need(v, deps) / perEffort) : 1;
        effort = needEffort + (1 - restraint) * (1 - needEffort);
      }
      v.last.actor = true;
      v.last.restraint = restraint;
      v.last.effort = effort;
      return Math.max(0, p.maxCatch * effort * density * factor * (1 + noise));
    });
    const total = raw.reduce((a, b) => a + b, 0);
    const scale = total > this.lakeStock && total > 0 ? this.lakeStock / total : 1;
    actors.forEach((v, i) => {
      v.last.caught = (raw[i] ?? 0) * scale;
      this.lakeStock -= v.last.caught;
    });
    this.lakeStock = Math.max(0, this.lakeStock);
  }

  /** 3. Le dépôt : on mange d'abord ; une part du surplus va au grenier. La peur d'une sanction pousse vers le dû. */
  private deposit(actors: Fisher[], deps: Map<number, Fisher[]>): void {
    const p = this.params;
    for (const v of actors) {
      const base = conditionalChoice(v.disposition, v.influence, v.beliefShare, p);
      const share = clamp01(deter(base, this.due, v.fearGranary, p) + this.rng.normal(0, p.behaviorNoise));
      const surplus = Math.max(0, v.last.caught - this.need(v, deps));
      v.last.share = share;
      v.last.surplus = surplus;
      v.last.deposited = share * surplus;
      this.granary += v.last.deposited;
      this.counts.deposited += v.last.deposited;
      v.wealth += v.last.caught - v.last.deposited;
    }
  }

  /** 4. Au grenier, le fautif a un surplus et en verse nettement moins que le dû. */
  private sanctionGranary(adults: Fisher[], actors: Fisher[]): number {
    const p = this.params;
    const targets = actors.filter((v) => v.last.surplus > 0 && v.last.share < this.due - p.sanctionGap);
    const fines = new Map(targets.map((t) => [t.id, Math.floor((this.due - t.last.share) / p.sanctionGap)]));
    return this.punish(adults, targets, fines, (t) => (t.last.sanctionsReceived += 1));
  }

  /** Au lac, rien ne change : le fautif se modère nettement moins que la moyenne. */
  private sanctionLake(adults: Fisher[], actors: Fisher[]): number {
    const p = this.params;
    const avg = mean(actors.map((v) => v.last.restraint));
    const targets = actors.filter((v) => v.last.restraint < avg - p.sanctionGap);
    const fines = new Map(targets.map((t) => [t.id, Math.floor((avg - t.last.restraint) / p.sanctionGap)]));
    return this.punish(adults, targets, fines, (t) => (t.last.lakeSanctionsReceived += 1));
  }

  /** Les sanctions graduées du moteur (fiche 0021) : au plus une par sanctionneur, réparties tour par tour. */
  private punish(adults: Fisher[], targets: Fisher[], remaining: Map<number, number>, mark: (t: Fisher) => void): number {
    const p = this.params;
    if (targets.length === 0) return 0;
    const willing = adults.filter(
      (w) =>
        w.wealth >= p.sanctionCost &&
        targets.some((t) => t.id !== w.id) &&
        this.rng.chance(w.disposition * p.sanctionPropensity),
    );
    let count = 0;
    let progress = true;
    while (progress && willing.length > 0) {
      progress = false;
      for (const target of targets) {
        if ((remaining.get(target.id) ?? 0) <= 0) continue;
        const candidates = willing.filter((w) => w.id !== target.id);
        if (candidates.length === 0) continue;
        const punisher = this.rng.pick(candidates);
        willing.splice(willing.indexOf(punisher), 1);
        remaining.set(target.id, (remaining.get(target.id) ?? 0) - 1);
        punisher.wealth -= p.sanctionCost;
        target.wealth -= p.sanctionFine;
        punisher.last.sanctionsGiven += 1;
        mark(target);
        count += 1;
        progress = true;
      }
    }
    return count;
  }

  /**
   * 5. Les repas et le secours. Le grenier nourrit d'abord le foyer du chef. Puis chaque foyer (un adulte et ses
   * enfants, ou un orphelin seul) à qui sa réserve ne suffit pas reçoit ce qui lui manque, au prorata si le grenier
   * ne suffit pas pour tous. Ensuite chacun mange : l'adulte d'abord, puis ses enfants, qui mangent sur leur propre
   * réserve si celle du parent est vide. Une saison de faim est comptée à qui n'a pas eu sa part.
   */
  private eat(deps: Map<number, Fisher[]>, chief: Fisher | undefined): void {
    const p = this.params;
    const households: { head: Fisher; kids: Fisher[]; need: number }[] = [];
    const inHousehold = new Set<number>();
    for (const v of this.villagers) {
      if (!this.isAdult(v)) continue;
      const kids = deps.get(v.id) ?? [];
      kids.forEach((k) => inHousehold.add(k.id));
      households.push({ head: v, kids, need: this.need(v, deps) });
    }
    for (const v of this.villagers) {
      if (!this.isAdult(v) && !inHousehold.has(v.id)) households.push({ head: v, kids: [], need: p.childConsumption });
    }

    if (chief && this.isAdult(chief)) {
      const take = Math.min(this.granary, this.need(chief, deps));
      this.granary -= take;
      chief.wealth += take;
      chief.last.chiefTake = take;
      this.counts.chiefTake += take;
    }
    const others = households.filter((h) => h.head.id !== chief?.id);
    const shortfalls = others.map((h) => Math.max(0, h.need - Math.max(0, h.head.wealth)));
    const total = shortfalls.reduce((a, b) => a + b, 0);
    const ratio = total > 0 ? Math.min(1, this.granary / total) : 0;
    others.forEach((h, i) => {
      const short = shortfalls[i] ?? 0;
      if (short <= 0) return;
      const relief = short * ratio;
      this.counts.reliefHouseholds += 1;
      this.counts.reliefUncovered += short - relief;
      h.head.wealth += relief;
      h.head.last.relief = relief;
      this.counts.relief += relief;
      this.granary -= relief;
    });
    this.granary = Math.max(0, this.granary);

    const feed = (v: Fisher, from: Fisher, ration: number) => {
      if (from.wealth >= ration) {
        from.wealth -= ration;
      } else {
        from.wealth = 0;
        v.last.hungry = true;
      }
    };
    for (const h of households) {
      feed(h.head, h.head, this.isAdult(h.head) ? p.consumption : p.childConsumption);
      for (const kid of h.kids) feed(kid, h.head.wealth >= p.childConsumption ? h.head : kid, p.childConsumption);
    }
    for (const v of this.villagers) {
      if (v.wealth < 0) {
        v.wealth = 0;
        v.last.hungry = true;
      }
      v.hungerSeasons = v.last.hungry ? v.hungerSeasons + 1 : 0;
    }
  }

  /** Chacun observe ce que versent ses voisins qui avaient un surplus, et la modération de ses voisins au lac. */
  private updateBeliefs(actors: Fisher[]): void {
    const p = this.params;
    const n = actors.length;
    if (n < 2) return;
    const lr = p.beliefLearningRate;
    const local = p.observedNeighbors > 0 && p.observedNeighbors < n - 1;
    for (const v of actors) {
      const seen = local ? this.neighbors(v, actors, p.observedNeighbors) : actors.filter((o) => o.id !== v.id);
      const givers = seen.filter((o) => o.last.surplus > 0);
      if (givers.length > 0) v.beliefShare = (1 - lr) * v.beliefShare + lr * mean(givers.map((o) => o.last.share));
      v.beliefRestraint = (1 - lr) * v.beliefRestraint + lr * mean(seen.map((o) => o.last.restraint));
    }
  }

  private removeDead(): { deaths: number; starved: number } {
    const p = this.params;
    const starvedIds = new Set(this.villagers.filter((v) => v.hungerSeasons >= p.starvationSeasons).map((v) => v.id));
    const dead = this.villagers.filter((v) => starvedIds.has(v.id) || v.ageSeasons / p.seasonsPerYear >= v.lifespanYears);
    if (dead.length === 0) return { deaths: 0, starved: 0 };
    const deadIds = new Set(dead.map((v) => v.id));
    this.villagers = this.villagers.filter((v) => !deadIds.has(v.id));
    if (this.chief && deadIds.has(this.chief.id)) {
      this.chief = null;
      this.due = p.dueRate;
    }
    for (const d of dead) {
      const heirs = this.villagers.filter((v) => v.parentId === d.id);
      for (const h of heirs) h.wealth += d.wealth / heirs.length;
    }
    return { deaths: dead.length, starved: starvedIds.size };
  }

  /** Les naissances ne demandent plus de réserve ; l'enfant naît sans rien. */
  private reproduce(): number {
    const p = this.params;
    const parents = this.villagers.filter((v) => {
      const age = v.ageSeasons / p.seasonsPerYear;
      return age >= p.fertileAgeMin && age <= p.fertileAgeMax;
    });
    let births = 0;
    for (const parent of parents) {
      if (!this.rng.chance(p.birthProbability)) continue;
      this.villagers.push(this.create(this.inherit(parent), parent.id, parent.home));
      births += 1;
    }
    return births;
  }

  /** Le chef, comme dans le moteur ; en plus, il fixe le dû pour son mandat. */
  private chooseChief(): void {
    const p = this.params;
    if (!p.chiefEnabled) return;
    if (this.chief && this.chief.until > this.season) return;
    const adults = this.villagers.filter((v) => this.isAdult(v));
    if (adults.length === 0) {
      this.chief = null;
      this.due = p.dueRate;
      return;
    }
    const best = (score: (v: Fisher) => number, pool: Fisher[]) => {
      const ranked = [...pool].sort((a, b) => score(b) - score(a) || a.id - b.id);
      return this.rng.pick(ranked.slice(0, Math.max(1, p.chiefCandidates)));
    };
    const measured = adults.filter((v) => v.yearSeasons > 0);
    const pool = measured.length > 0 ? measured : adults;
    const paths: { path: ChiefPath; pick: () => Fisher }[] = [
      { path: 'eldest', pick: () => best((v) => v.ageSeasons, adults) },
      { path: 'highestIncome', pick: () => best((v) => (v.yearSeasons > 0 ? v.yearIncome / v.yearSeasons : 0), pool) },
      { path: 'mostGenerous', pick: () => best((v) => (v.yearShareSeasons > 0 ? v.yearShare / v.yearShareSeasons : 0), pool) },
    ];
    const chosen = this.rng.pick(paths);
    const chief = chosen.pick();
    this.chief = { id: chief.id, path: chosen.path, until: this.season + p.chiefTermYears * p.seasonsPerYear };
    this.rules = { granary: this.rng.chance(chief.disposition), lake: this.rng.chance(chief.disposition) };
    this.due = Math.round(chief.disposition * p.dueRateMax * 10) / 10;
  }

  private imitate(): void {
    const p = this.params;
    const adults = this.villagers.filter((v) => this.isAdult(v));
    if (adults.length >= 2) {
      const income = (v: Fisher) => (v.yearSeasons > 0 ? v.yearIncome / v.yearSeasons : undefined);
      const before = new Map(adults.map((v) => [v.id, { d: v.disposition, income: income(v) }]));
      for (const v of adults) {
        if (!this.rng.chance(p.imitationProbability)) continue;
        const model = this.rng.pick(adults);
        const m = before.get(model.id);
        const own = before.get(v.id)?.income;
        if (!m || model.id === v.id || m.income === undefined || own === undefined || m.income <= own) continue;
        v.disposition = clamp01(v.disposition + p.imitationRate * (m.d - v.disposition));
      }
    }
    for (const v of this.villagers) {
      v.yearIncome = 0;
      v.yearSeasons = 0;
      v.yearShare = 0;
      v.yearShareSeasons = 0;
    }
  }

  /** Les nouveaux venus s'installent aux deux bouts de la rive, un groupe à un bout, le suivant à l'autre. */
  private arrive(): number {
    const p = this.params;
    if (p.arrivalProbability <= 0 || this.villagers.length === 0 || !this.rng.chance(p.arrivalProbability)) return 0;
    for (let i = 0; i < p.arrivalSize; i++) {
      const home = this.arrivalsRight ? this.nextRight++ : this.nextLeft--;
      const v = this.create(drawTraits(this.composition, this.rng), null, home);
      v.ageSeasons = Math.floor(this.rng.range(p.adultAge, p.initialMaxAge) * p.seasonsPerYear);
      v.wealth = p.startingWealth;
      this.villagers.push(v);
    }
    this.arrivalsRight = !this.arrivalsRight;
    return p.arrivalSize;
  }

  private inherit(parent: Fisher): Traits {
    const p = this.params;
    return {
      disposition: clamp01(parent.disposition + this.rng.normal(0, p.inheritanceNoise)),
      influence: clamp01(parent.influence + this.rng.normal(0, p.inheritanceNoise)),
    };
  }

  private create({ disposition, influence }: Traits, parentId: number | null, home: number): Fisher {
    const p = this.params;
    return {
      id: this.nextId++,
      disposition,
      influence,
      beliefShare: disposition,
      beliefRestraint: disposition,
      fearGranary: 0,
      fearLake: 0,
      wealth: 0,
      ageSeasons: 0,
      lifespanYears: Math.max(p.adultAge, this.rng.normal(p.lifeExpectancy, p.lifeExpectancySd)),
      hungerSeasons: 0,
      yearIncome: 0,
      yearSeasons: 0,
      yearShare: 0,
      yearShareSeasons: 0,
      parentId,
      home,
      last: emptyLast(),
    };
  }

  private measure(e: { winter: boolean; lean: boolean; births: number; deaths: number; starved: number; arrivals: number }): FisherMetrics {
    const p = this.params;
    const adults = this.villagers.filter((v) => this.isAdult(v));
    const actors = adults.filter((v) => v.last.actor);
    const givers = actors.filter((v) => v.last.surplus > 0);
    const lake = this.lakeCapacity > 0 ? this.lakeStock / this.lakeCapacity : 0;
    return {
      season: this.season,
      year: Math.floor((this.season - 1) / p.seasonsPerYear),
      winter: e.winter,
      leanYear: e.lean,
      population: this.villagers.length,
      adults: adults.length,
      lake,
      lakeDepleted: lake < p.lakeDepletedThreshold,
      granary: this.granary,
      meanCatch: mean(actors.map((v) => v.last.caught)),
      meanEffort: mean(actors.map((v) => v.last.effort)),
      meanRestraint: mean(actors.map((v) => v.last.restraint)),
      withSurplus: actors.length > 0 ? givers.length / actors.length : 0,
      meanShare: mean(givers.map((v) => v.last.share)),
      deposited: this.counts.deposited,
      relief: this.counts.relief,
      chiefTake: this.counts.chiefTake,
      hungry: this.villagers.filter((v) => v.last.hungry).length,
      reliefHouseholds: this.counts.reliefHouseholds,
      reliefUncovered: this.counts.reliefUncovered,
      meanDisposition: mean(this.villagers.map((v) => v.disposition)),
      meanWealth: mean(adults.map((v) => v.wealth)),
      wealthGini: gini(adults.map((v) => v.wealth)),
      due: this.due,
      hasChief: this.chief !== null,
      sanctions: this.counts.sanctions + this.counts.lakeSanctions,
      lakeSanctions: this.counts.lakeSanctions,
      births: e.births,
      deaths: e.deaths,
      starved: e.starved,
      arrivals: e.arrivals,
    };
  }
}

const clampTraits = (t: Traits): Traits => ({ disposition: clamp01(t.disposition), influence: clamp01(t.influence) });

/** Copie de `drawTraits` et `initialTraits` du moteur, qui ne les exporte pas : le prototype ne modifie pas le moteur. */
function drawTraits(c: Composition, rng: Rng): Traits {
  switch (c.mode) {
    case 'uniform':
      return clampTraits(c);
    case 'twoGroups':
      return clampTraits(rng.chance(clamp01(c.shareA)) ? c.groupA : c.groupB);
    case 'mix':
      return clampTraits({
        disposition: rng.normal(c.mean.disposition, c.spread.disposition),
        influence: rng.normal(c.mean.influence, c.spread.influence),
      });
  }
}

function initialTraits(c: Composition, size: number, rng: Rng): Traits[] {
  switch (c.mode) {
    case 'uniform':
      return Array.from({ length: size }, () => clampTraits(c));
    case 'twoGroups': {
      const nA = Math.round(size * clamp01(c.shareA));
      return Array.from({ length: size }, (_, i) => clampTraits(i < nA ? c.groupA : c.groupB));
    }
    case 'mix':
      return Array.from({ length: size }, () => drawTraits(c, rng));
  }
}
