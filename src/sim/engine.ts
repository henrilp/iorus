import { clamp01, dueCompliance, fishingEffort, fishingTarget, giftCap, granaryWillingness, lakeRestraint, reserveGap, sanctionProbability } from './behavior';
import { bins10, gini, mean } from './metrics';
import { DEFAULT_PARAMS, type SimParams } from './params';
import { hashKey, Rng } from './rng';
import type {
  ChiefPath,
  Composition,
  JournalEntry,
  LastActions,
  PlayerAction,
  PlayerConduct,
  SanctionDomain,
  SeasonMetrics,
  SimConfig,
  SimState,
  Traits,
  Villager,
} from './types';

/**
 * Ce que tire chaque tirage du moteur, premier élément de sa clé (fiche 0033). Les nombres ne servent qu'à
 * distinguer les tirages ; les changer change toutes les parties.
 */
const DRAW = {
  setup: 1,
  initial: 2,
  child: 3,
  arrival: 4,
  arrivalVillager: 5,
  lifespan: 6,
  // 7 tirait la variation des traits à la naissance, et 10 l'aléa de la prise : retirés par la fiche 0037.
  leanYear: 8,
  // 9 et 11 tiraient l'imprévu de la modération et de l'envie de donner, retiré par la fiche 0036.
  sanctionWilling: 12,
  punisher: 13,
  birth: 14,
  imitation: 15,
  chief: 16,
} as const;

const domainCode = (d: SanctionDomain) => (d === 'granary' ? 0 : 1);

const emptyLast = (): LastActions => ({
  actor: false,
  restraint: 0,
  effort: 0,
  caught: 0,
  surplus: 0,
  share: 0,
  owed: 0,
  paid: 0,
  gift: 0,
  deposited: 0,
  payable: 0,
  giftMax: 0,
  relief: 0,
  chiefTake: 0,
  sanctionsGiven: 0,
  sanctionsReceived: 0,
  lakeSanctionsReceived: 0,
  punishedBy: [],
  hungry: false,
});

/** Totaux d'une saison, comptés avant le retrait des morts. */
const emptyCounts = () => ({ sanctions: 0, lakeSanctions: 0, reliefHouseholds: 0, reliefUncovered: 0, deposited: 0, gifts: 0, relief: 0, chiefTake: 0 });

/** La part du dû qu'il a payée, telle que les autres la voient ; quand le dû est nul, celle qu'il voulait payer. */
const paidShare = (v: Villager): number => (v.last.owed > 0 ? v.last.paid / v.last.owed : v.last.share);

/** Son don rapporté au don le plus haut qu'il pouvait faire, entre 0 et 1. */
const giftLevel = (v: Villager): number => (v.last.giftMax > 0 ? Math.min(1, v.last.gift / v.last.giftMax) : 0);

/** Ceux dont on peut voir le don : il pouvait donner. */
const couldGive = (v: Villager): boolean => v.last.giftMax > 0;

/**
 * Son écart au dû, tel que les autres le voient, entre −1 et 1 : payer le dû est la norme (0) ; ce qu'il n'a pas payé
 * de ce qu'il pouvait payer compte en moins, rapporté à ce qu'il pouvait payer ; son don compte en plus, rapporté au
 * don le plus haut.
 */
const dueGap = (v: Villager): number => {
  const short = v.last.payable > 0 ? Math.max(0, v.last.payable - v.last.paid) / v.last.payable : 0;
  return (couldGive(v) ? giftLevel(v) : 0) - short;
};
/** Ceux dont on peut juger l'écart au dû : ils pouvaient payer une part du dû, ou donner. */
const judged = (v: Villager): boolean => v.last.payable > 0 || couldGive(v);

/** Le village de pêcheurs au bord d'un lac (fiche 0031). Les règles, dans l'ordre, sont décrites dans rules.ts. */
export class Simulation {
  readonly state: SimState;
  private readonly rng: Rng;
  private counts = emptyCounts();
  /** Sanction voulue par le joueur pour la saison suivante, au plus une par domaine. */
  private readonly pendingSanctions = new Map<SanctionDomain, number>();
  /** Le joueur ne pêche pas la saison qui vient (fiche 0042). */
  private pendingSkipFishing = false;
  /** La composition de départ : les nouveaux venus sont tirés de la même façon (fiche 0025). */
  private readonly composition: Composition;
  /** Prochaines places libres aux deux bouts de la rive, et le bout où s'installe la prochaine arrivée. */
  private nextLeft = -1;
  private nextRight: number;
  private arrivalsRight = true;
  /** Ce que le joueur a réellement fait, pour estimer les traits qu'il transmet (fiche 0022). */
  private readonly record = { seasons: 0, share: 0, shareSeasons: 0, restraint: 0, neighbors: 0 };
  private incomes = new Map<number, number>();

  constructor(config: SimConfig) {
    const params: SimParams = { ...DEFAULT_PARAMS, ...config.params };
    this.rng = new Rng(config.seed);
    this.composition = config.composition;
    this.nextRight = config.size;
    const lakeCapacity = params.lakeCapacityPerVillager * config.size;
    this.state = {
      params,
      season: 0,
      villagers: [],
      lakeStock: lakeCapacity,
      lakeCapacity,
      granary: 0,
      due: params.dueAmount,
      nextId: 0,
      history: [],
      extinct: false,
      leanLeft: 0,
      chief: null,
      lastChiefId: null,
      heirId: null,
      chiefEvent: null,
      controlledId: null,
      conduct: null,
      journal: [],
      playerSanctions: [],
    };

    // En mode observateur, le villageois du joueur remplace le premier villageois ; quand il vit sa vie, il naît à part.
    const observer = config.player !== undefined && config.life === undefined;
    // Le lancement ne dépend d'aucun choix du joueur : un seul flux suffit.
    const setup = this.rng.at(DRAW.setup);
    const traits = initialTraits(config.composition, config.size, setup);
    if (observer && config.player && traits.length > 0) traits[0] = { ...config.player };
    traits.forEach((tr, i) => {
      const isPlayer = observer && i === 0;
      const v = this.createVillager(tr, null, i, hashKey(DRAW.initial, i));
      // Le villageois du joueur est un nouvel arrivant, jeune adulte.
      const ageYears = isPlayer ? params.fertileAgeMin : setup.range(params.adultAge, params.initialMaxAge);
      v.ageSeasons = Math.floor(ageYears * params.seasonsPerYear);
      v.wealth = params.startingWealth;
      v.isPlayer = isPlayer;
      this.state.villagers.push(v);
    });
    // Des enfants au départ, s'il y en a (fiche 0032) : chacun a un parent parmi les adultes de départ en âge de l'avoir eu.
    const startAdults = [...this.state.villagers];
    let startChildren = 0;
    for (let k = 0; k < params.initialChildren; k++) {
      const ageYears = setup.range(0, params.adultAge);
      const parents = startAdults.filter((v) => {
        const gap = v.ageSeasons / params.seasonsPerYear - ageYears;
        return gap >= params.fertileAgeMin && gap <= params.fertileAgeMax;
      });
      if (parents.length === 0) continue;
      const parent = setup.pick(parents);
      const key = this.childKey(parent);
      const child = this.createVillager(this.inherit(parent), parent.id, parent.home, key);
      child.ageSeasons = Math.floor(ageYears * params.seasonsPerYear);
      this.state.villagers.push(child);
      startChildren += 1;
    }
    // Le lac est fait pour tout le village de départ, enfants compris : ils pêcheront bientôt (fiche 0032).
    if (startChildren > 0) {
      this.state.lakeCapacity = params.lakeCapacityPerVillager * (config.size + startChildren);
      this.state.lakeStock = this.state.lakeCapacity;
    }
    if (config.life) this.startLife(config.life.conduct, setup);
  }

  /**
   * Le joueur commence sa vie enfant d'un villageois de départ qui l'a eu entre l'âge fertile minimal et
   * `playerParentAgeMax` (sinon le plus jeune en âge d'avoir un enfant, sinon le plus âgé). Il hérite de ses traits
   * comme tout enfant ; ils seront remplacés par ce qu'il fera réellement. Avec la chefferie héréditaire, ce parent
   * est le chef dès le départ, et le joueur son héritier désigné (fiche 0032).
   */
  private startLife(conduct: PlayerConduct, setup: Rng): void {
    const s = this.state;
    const p = s.params;
    const age = (v: Villager) => v.ageSeasons / p.seasonsPerYear;
    const fertile = s.villagers.filter((v) => age(v) >= p.fertileAgeMin + p.playerStartAge);
    const candidates = fertile.filter((v) => age(v) <= Math.min(p.fertileAgeMax, p.playerParentAgeMax) + p.playerStartAge);
    const youngest = fertile.reduce<Villager | undefined>((a, v) => (!a || v.ageSeasons < a.ageSeasons ? v : a), undefined);
    const oldest = s.villagers.reduce<Villager | undefined>((a, v) => (!a || v.ageSeasons > a.ageSeasons ? v : a), undefined);
    const parent = candidates.length > 0 ? setup.pick(candidates) : (youngest ?? oldest);
    if (!parent) return;
    const key = this.childKey(parent);
    const child = this.createVillager(this.inherit(parent), parent.id, parent.home, key);
    child.ageSeasons = Math.floor(p.playerStartAge * p.seasonsPerYear);
    child.isPlayer = true;
    s.villagers.push(child);
    s.controlledId = child.id;
    s.conduct = { ...conduct };
    if (p.chiefEnabled && p.hereditaryChief) {
      this.installChief(parent, 'heir', null, this.rng.at(DRAW.chief, s.season));
      // Le joueur est l'héritier désigné de son parent, même s'il a des aînés : la place lui revient (fiche 0032).
      s.heirId = child.id;
    }
  }

  /**
   * Une décision du joueur, valable à partir de la saison suivante. Elle est inscrite au journal :
   * graine, réglages et journal suffisent à rejouer la même vie (fiche 0022).
   * Renvoie faux si la décision n'est pas possible (pas de joueur, cible absente, sanctions non autorisées).
   */
  act(action: PlayerAction): boolean {
    const s = this.state;
    const p = s.params;
    if (s.controlledId === null) return false;
    if (action.kind === 'conduct') {
      s.conduct = { ...action.conduct };
    } else if (action.kind === 'rules') {
      if (s.chief?.id !== s.controlledId) return false;
      p.sanctionsEnabled = action.granary;
      p.lakeSanctionsEnabled = action.lake;
      s.due = Math.min(p.dueAmountMax, Math.max(0, action.due));
    } else if (action.kind === 'heir') {
      const heir = s.villagers.find((v) => v.id === action.heirId);
      if (s.chief?.id !== s.controlledId || !heir || heir.parentId !== s.controlledId) return false;
      s.heirId = heir.id;
    } else if (action.kind === 'skipFishing') {
      this.pendingSkipFishing = true;
    } else {
      const allowed = action.domain === 'granary' ? p.sanctionsEnabled : p.lakeSanctionsEnabled;
      const target = s.villagers.find((v) => v.id === action.targetId);
      if (!allowed || !target || target.id === s.controlledId || !this.isAdult(target)) return false;
      this.pendingSanctions.set(action.domain, target.id);
    }
    s.journal.push({ season: s.season, action: structuredClone(action) });
    return true;
  }

  /** Le villageois conduit par le joueur, s'il vit encore. */
  get controlled(): Villager | undefined {
    const id = this.state.controlledId;
    return id === null ? undefined : this.state.villagers.find((v) => v.id === id);
  }

  /**
   * Les k villageois adultes les plus proches de `id` le long de la rive, alternativement après et avant lui.
   * Au bout de la rive, ils sont tous du même côté : les deux bouts ne sont pas voisins (fiche 0031).
   * Sert à la mise à jour des croyances quand `observedNeighbors` > 0, et à l'affichage.
   */
  neighbors(id: number, k: number): Villager[] {
    return this.neighborsAmong(id, this.state.villagers.filter((v) => this.isAdult(v) || v.id === id), k);
  }

  /**
   * Ceux dont un villageois observe la conduite pour former ses croyances, parmi ceux qui pêchent la saison : ses
   * `observedNeighbors` voisins le long de la rive, ou tout le village si le voisinage est désactivé ou plus grand que
   * lui (fiche 0023). Le jeu s'en sert pour dire qui regarde qui, avec la règle même du moteur.
   */
  seen(id: number, actors: Villager[]): Villager[] {
    const k = this.state.params.observedNeighbors;
    const local = k > 0 && k < actors.length - 1;
    return local ? this.neighborsAmong(id, actors, k) : actors.filter((o) => o.id !== id);
  }

  private neighborsAmong(id: number, among: Villager[], k: number): Villager[] {
    const self = this.state.villagers.find((v) => v.id === id);
    if (!self) return [];
    const line = [...among.filter((o) => o.id !== id), self].sort((a, b) => a.home - b.home || a.id - b.id);
    const j = line.indexOf(self);
    const want = Math.min(k, line.length - 1);
    const out: Villager[] = [];
    for (let d = 1; out.length < want; d++) {
      const after = line[j + d];
      if (after) out.push(after);
      if (out.length >= want) break;
      const before = line[j - d];
      if (before) out.push(before);
    }
    return out;
  }

  /** Enfants à la charge de chaque adulte : ses enfants vivants qui ne sont pas encore adultes. */
  dependents(): Map<number, Villager[]> {
    const byId = new Map(this.state.villagers.map((v) => [v.id, v]));
    const out = new Map<number, Villager[]>();
    for (const v of this.state.villagers) {
      if (this.isAdult(v) || v.parentId === null) continue;
      const parent = byId.get(v.parentId);
      if (!parent || !this.isAdult(parent)) continue;
      const list = out.get(parent.id) ?? [];
      list.push(v);
      out.set(parent.id, list);
    }
    return out;
  }

  /** Ce que mange le foyer d'un adulte en une saison : ses repas et ceux des enfants à sa charge. */
  need(v: Villager, deps: Map<number, Villager[]> = this.dependents()): number {
    const p = this.state.params;
    return p.consumption + p.childConsumption * (deps.get(v.id)?.length ?? 0);
  }

  /** Le chef, s'il vit. */
  get chiefVillager(): Villager | undefined {
    const id = this.state.chief?.id;
    return id === undefined ? undefined : this.state.villagers.find((v) => v.id === id);
  }

  /** Simule une saison. */
  step(): SeasonMetrics {
    const s = this.state;
    const p = s.params;
    s.season += 1;
    for (const v of s.villagers) v.last = emptyLast();
    this.counts = emptyCounts();
    s.playerSanctions = [];
    s.chiefEvent = null;

    // 1. La saison : l'hiver est la dernière saison de l'année ; une mauvaise année peut commencer avec l'année.
    const inYear = (s.season - 1) % p.seasonsPerYear;
    if (p.leanYearProbability > 0 && inYear === 0 && s.leanLeft === 0 && this.rng.at(DRAW.leanYear, s.season).chance(p.leanYearProbability)) {
      s.leanLeft = p.leanYearSeasons;
    }
    const winter = inYear === p.seasonsPerYear - 1;
    const lean = s.leanLeft > 0;
    const factor = (winter ? 1 - p.winterSeverity : 1) * (lean ? 1 - p.leanYearSeverity : 1);

    const adults = s.villagers.filter((v) => this.isAdult(v));
    const chief = this.chiefVillager;
    // Le chef en place ne verse pas : le grenier le nourrit. Il ne pêche que ce que le grenier ne lui donnera pas (fiche 0042).
    const actors = adults.filter((v) => v.id !== chief?.id);
    const deps = this.dependents();
    const chiefTarget = chief && this.isAdult(chief) ? this.chiefFishingTarget(chief, deps) : 0;

    if (actors.length > 0 || chiefTarget > 0) this.fish(actors, factor, deps, chief && chiefTarget > 0 ? { v: chief, target: chiefTarget } : null);
    this.pendingSkipFishing = false;
    if (actors.length > 0) this.deposit(actors, deps);
    if (adults.length > 0) {
      if (p.sanctionsEnabled) this.counts.sanctions += this.sanction(adults, actors, 'granary');
      if (p.lakeSanctionsEnabled) this.counts.lakeSanctions += this.sanction(adults, actors, 'lake');
    }
    this.pendingSanctions.clear();
    this.eat(deps, chief);
    this.spoil();

    this.incomes = new Map(adults.map((v) => [v.id, this.seasonIncome(v)]));
    for (const v of adults) {
      v.yearIncome += this.incomes.get(v.id) ?? 0;
      v.yearSeasons += 1;
      if (v.last.actor) {
        v.yearShare += v.last.deposited;
        v.yearShareSeasons += 1;
      }
    }
    this.updateBeliefs(actors);
    this.recordPlayer();
    for (const v of s.villagers) {
      v.fearGranary = v.fearGranary * p.fearDecay + v.last.sanctionsReceived * p.sanctionFine;
      v.fearLake = v.fearLake * p.fearDecay + v.last.lakeSanctionsReceived * p.sanctionFine;
    }
    if (s.leanLeft > 0) s.leanLeft -= 1;

    // 7. Le lac se repeuple, on vieillit, on meurt.
    this.regrowLake();
    for (const v of s.villagers) v.ageSeasons += 1;
    const { deaths, starved } = this.removeDead();

    let births = 0;
    let arrivals = 0;
    if (s.season % p.seasonsPerYear === 0) {
      births = this.reproduce();
      this.chooseChief();
      this.imitate();
      arrivals = this.arrive();
    }

    s.extinct = s.villagers.length === 0;
    const metrics = this.measure({ winter, lean, births, deaths, starved, arrivals });
    s.history.push(metrics);
    return metrics;
  }

  /** Simule n saisons sans rendu. */
  run(seasons: number): SeasonMetrics[] {
    const out: SeasonMetrics[] = [];
    for (let i = 0; i < seasons && !this.state.extinct; i++) out.push(this.step());
    return out;
  }

  runYears(years: number): SeasonMetrics[] {
    return this.run(years * this.state.params.seasonsPerYear);
  }

  // --- Étapes d'une saison ---

  /**
   * 2. La pêche (fiche 0040). Chacun vise une prise : ce qu'il lui faut (les repas de son foyer, le dû, ce qui manque à
   * sa réserve d'hiver), plus un excès que sa modération retient. La prise par effort suit le stock (Schaefer) : l'effort
   * est celui qu'il faut pour sa prise visée, au plus 1. Rien n'y est tiré au hasard (fiches 0036 et 0037).
   */
  private fish(actors: Villager[], factor: number, deps: Map<number, Villager[]>, chief: { v: Villager; target: number } | null): void {
    const s = this.state;
    const p = s.params;
    const density = s.lakeCapacity > 0 ? s.lakeStock / s.lakeCapacity : 0;
    const perEffort = p.maxCatch * density * factor;
    // Le joueur qui a vécu la saison sans aller pêcher ne pêche rien (fiche 0042).
    const skips = (v: Villager) => this.pendingSkipFishing && v.id === s.controlledId;
    const raw = actors.map((v) => {
      const conduct = this.conductOf(v);
      const restraint = conduct
        ? chosen(conduct.restraint, v.beliefRestraint)
        : lakeRestraint(v, p);
      const target = fishingTarget(this.need(v, deps), s.due, v.wealth, restraint, p);
      v.last.actor = true;
      v.last.restraint = restraint;
      v.last.effort = skips(v) ? 0 : fishingEffort(target, perEffort);
      return Math.max(0, perEffort * v.last.effort);
    });
    // Le chef pêche ce que le grenier et sa réserve ne couvrent pas de ses repas, sans excès.
    if (chief) {
      chief.v.last.effort = skips(chief.v) ? 0 : fishingEffort(chief.target, perEffort);
      raw.push(Math.max(0, perEffort * chief.v.last.effort));
    }
    // Garde-fou : on ne peut pas pêcher plus de poissons qu'il n'y en a.
    const total = raw.reduce((a, b) => a + b, 0);
    const scale = total > s.lakeStock && total > 0 ? s.lakeStock / total : 1;
    actors.forEach((v, i) => {
      v.last.caught = (raw[i] ?? 0) * scale;
      s.lakeStock -= v.last.caught;
    });
    if (chief) {
      const caught = (raw[actors.length] ?? 0) * scale;
      chief.v.last.caught = caught;
      chief.v.wealth += caught;
      s.lakeStock -= caught;
    }
    s.lakeStock = Math.max(0, s.lakeStock);
  }

  /**
   * Ce que le chef doit pêcher cette saison (fiche 0042) : les repas de son foyer que ni le grenier, tel qu'il est au
   * début de la saison, ni sa réserve ne couvrent. Zéro quand le grenier suffit.
   */
  chiefFishingTarget(chief: Villager, deps: Map<number, Villager[]> = this.dependents()): number {
    return Math.max(0, this.need(chief, deps) - Math.max(0, this.state.granary) - Math.max(0, chief.wealth));
  }

  /**
   * 3. Le dépôt (fiche 0035). Le dû est un nombre de poissons par foyer, payé sur ce qui reste une fois les repas de
   * la saison assurés : le surplus, puis la réserve. De lui-même, chacun en paie son envie fois ce qui lui reste, au
   * plus le dû ; la peur le pousse vers le dû entier. Puis il donne, selon la même envie, au plus `giftShare` de ce qui
   * reste de son surplus.
   */
  private deposit(actors: Villager[], deps: Map<number, Villager[]>): void {
    const s = this.state;
    const p = s.params;
    const due = s.due;
    for (const v of actors) {
      const conduct = this.conductOf(v);
      const need = this.need(v, deps);
      const surplus = Math.max(0, v.last.caught - need);
      const capacity = Math.max(0, v.wealth + v.last.caught - need);
      let share: number;
      let giftLevel: number;
      if (conduct && conduct.share !== 'neighbors') {
        share = clamp01(conduct.share);
        giftLevel = clamp01(conduct.gift);
      } else if (conduct) {
        // « Comme mes voisins » : il fait ce que ferait un villageois dont l'envie serait ce qu'il croit des autres, sans peur.
        share = dueCompliance(v.beliefShare, capacity, due, 0, p);
        giftLevel = clamp01(v.beliefShare);
      } else {
        const willingness = granaryWillingness(v, p);
        share = dueCompliance(willingness, capacity, due, v.fearGranary, p);
        giftLevel = willingness;
      }
      const paid = Math.min(share * due, capacity);
      // Le don se prend sur ce qui reste de la prise une fois les repas, le dû payé et la réserve d'hiver assurés.
      const room = Math.max(0, surplus - paid - reserveGap(need, v.wealth, p));
      const giftMax = giftCap(room, need, p, !!conduct);
      const gift = giftLevel * giftMax;
      v.last.giftMax = giftMax;
      v.last.share = share;
      v.last.surplus = surplus;
      v.last.owed = due;
      v.last.paid = paid;
      v.last.gift = gift;
      v.last.deposited = paid + gift;
      v.last.payable = Math.min(due, capacity);
      s.granary += v.last.deposited;
      this.counts.deposited += v.last.deposited;
      this.counts.gifts += gift;
      v.wealth += v.last.caught - v.last.deposited;
    }
  }

  /** Ce que l'adulte a gagné cette saison, sanctions comprises, avant les repas. */
  private seasonIncome(v: Villager): number {
    const p = this.state.params;
    const l = v.last;
    return (
      l.caught - l.deposited + l.relief + l.chiefTake -
      l.sanctionsGiven * p.sanctionCost -
      (l.sanctionsReceived + l.lakeSanctionsReceived) * p.sanctionFine
    );
  }

  /**
   * 4. Sanctions informelles dans un domaine. Au grenier, le fautif a payé nettement moins que le dû, qu'il ait pu
   * payer ou non, l'écart compté en part du dû (fiche 0035) ; au lac, il se modère nettement moins que la moyenne de
   * ceux qui pêchent.
   * Les sanctions sont graduées : un fautif reçoit au plus une amende par tranche de `sanctionGap` sous la norme
   * (fiche 0021).
   */
  private sanction(adults: Villager[], actors: Villager[], domain: SanctionDomain): number {
    const s = this.state;
    const p = s.params;
    const avgRestraint = mean(actors.map((v) => v.last.restraint));
    const gap = (v: Villager) => (domain === 'granary' ? 1 - paidShare(v) : avgRestraint - v.last.restraint);
    const targets = actors.filter((v) => (domain === 'lake' || v.last.owed > 0) && gap(v) > p.sanctionGap);
    const remaining = new Map(targets.map((t) => [t.id, Math.floor(gap(t) / p.sanctionGap)]));
    let count = 0;
    const punish = (punisher: Villager, target: Villager) => {
      remaining.set(target.id, (remaining.get(target.id) ?? 0) - 1);
      punisher.wealth -= p.sanctionCost;
      target.wealth -= p.sanctionFine;
      punisher.last.sanctionsGiven += 1;
      target.last.punishedBy.push(punisher.id);
      if (domain === 'granary') target.last.sanctionsReceived += 1;
      else target.last.lakeSanctionsReceived += 1;
      count += 1;
    };

    // La sanction voulue par le joueur passe en premier, aux mêmes conditions que celles des villageois.
    const wanted = this.pendingSanctions.get(domain);
    const player = this.controlled;
    if (wanted !== undefined && player && this.isAdult(player)) {
      const target = targets.find((t) => t.id === wanted);
      const applied = !!target && (remaining.get(target.id) ?? 0) > 0 && player.wealth >= p.sanctionCost;
      if (target && applied) punish(player, target);
      s.playerSanctions.push({ targetId: wanted, domain, applied });
    }

    if (targets.length === 0) return count;
    // Ceux qui sont prêts à sanctionner cette saison (au plus une sanction chacun). Le joueur ne sanctionne jamais de lui-même.
    const willing = adults.filter(
      (punisher) =>
        punisher.id !== s.controlledId &&
        punisher.wealth >= p.sanctionCost &&
        targets.some((t) => t.id !== punisher.id) &&
        this.rng.at(DRAW.sanctionWilling, domainCode(domain), punisher.rngKey, s.season).chance(sanctionProbability(punisher, p)),
    );
    // Tour par tour, pour que les fautifs se partagent les sanctionneurs quand ils sont peu nombreux.
    let progress = true;
    let round = 0;
    while (progress && willing.length > 0) {
      progress = false;
      round += 1;
      for (const target of targets) {
        if ((remaining.get(target.id) ?? 0) <= 0) continue;
        const candidates = willing.filter((w) => w.id !== target.id);
        if (candidates.length === 0) continue;
        const punisher = this.rng.at(DRAW.punisher, domainCode(domain), target.rngKey, s.season, round).pick(candidates);
        willing.splice(willing.indexOf(punisher), 1);
        punish(punisher, target);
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
   * Ce qui reste de la réserve et du grenier se perd ensuite en partie (étape suivante).
   */
  private eat(deps: Map<number, Villager[]>, chief: Villager | undefined): void {
    const s = this.state;
    const p = s.params;
    const households: { head: Villager; kids: Villager[]; need: number }[] = [];
    const inHousehold = new Set<number>();
    for (const v of s.villagers) {
      if (!this.isAdult(v)) continue;
      const kids = deps.get(v.id) ?? [];
      kids.forEach((k) => inHousehold.add(k.id));
      households.push({ head: v, kids, need: this.need(v, deps) });
    }
    for (const v of s.villagers) {
      if (!this.isAdult(v) && !inHousehold.has(v.id)) households.push({ head: v, kids: [], need: p.childConsumption });
    }

    if (chief && this.isAdult(chief)) {
      const take = Math.min(s.granary, this.need(chief, deps));
      s.granary -= take;
      chief.wealth += take;
      chief.last.chiefTake = take;
      this.counts.chiefTake += take;
    }
    const others = households.filter((h) => h.head.id !== chief?.id);
    const shortfalls = others.map((h) => Math.max(0, h.need - Math.max(0, h.head.wealth)));
    const total = shortfalls.reduce((a, b) => a + b, 0);
    const ratio = total > 0 ? Math.min(1, s.granary / total) : 0;
    others.forEach((h, i) => {
      const short = shortfalls[i] ?? 0;
      if (short <= 0) return;
      const relief = short * ratio;
      this.counts.reliefHouseholds += 1;
      this.counts.reliefUncovered += short - relief;
      h.head.wealth += relief;
      h.head.last.relief = relief;
      this.counts.relief += relief;
      s.granary -= relief;
    });
    s.granary = Math.max(0, s.granary);

    const feed = (v: Villager, from: Villager, ration: number) => {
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
    for (const v of s.villagers) {
      if (v.wealth < 0) {
        v.wealth = 0;
        v.last.hungry = true;
      }
      v.hungerSeasons = v.last.hungry ? v.hungerSeasons + 1 : 0;
    }
  }

  /**
   * 5 bis. Le poisson se perd (fiche 0040) : une part des réserves et du grenier s'abîme chaque saison, une fois les
   * repas pris. Le poisson séché se garde des mois, pas des années.
   */
  private spoil(): void {
    const s = this.state;
    const keep = 1 - clamp01(s.params.spoilage);
    for (const v of s.villagers) v.wealth *= keep;
    s.granary *= keep;
  }

  /**
   * 6. Les croyances : chacun observe l'écart des autres au dû (payer le dû est la norme ; ce qu'ils n'ont pas payé de
   * ce qu'ils pouvaient payer compte en moins, leur don en plus) et la modération de ceux qui pêchent, parmi ses voisins le long de la rive, ou dans tout le village si le voisinage est désactivé
   * ou plus grand que le village (fiche 0023).
   */
  private updateBeliefs(actors: Villager[]): void {
    const p = this.state.params;
    const n = actors.length;
    if (n < 2) return;
    const lr = p.beliefLearningRate;
    for (const v of actors) {
      const seen = this.seen(v.id, actors);
      const judging = seen.filter((o) => judged(o));
      if (judging.length > 0) v.beliefShare = clamp01((1 - lr) * v.beliefShare + lr * mean(judging.map((o) => dueGap(o))));
      v.beliefRestraint = (1 - lr) * v.beliefRestraint + lr * mean(seen.map((o) => o.last.restraint));
    }
  }

  /**
   * Les traits du villageois du joueur ne décident de rien pour lui : ils sont tenus à jour à partir de ce qu'il fait.
   * Disposition : moyenne de la part du dû qu'il a choisi de payer (aux saisons où le dû n'était pas nul) et de sa modération au lac,
   * sur toutes les saisons où il a pêché. Influençabilité : part de ses choix « comme mes voisins ».
   * Ce sont eux que ses enfants héritent et que les autres imitent. Ses saisons de chef ne comptent pas.
   */
  private recordPlayer(): void {
    const v = this.controlled;
    const conduct = this.state.conduct;
    if (!v || !conduct || !v.last.actor) return;
    const r = this.record;
    r.seasons += 1;
    r.restraint += v.last.restraint;
    if (v.last.owed > 0) {
      r.share += v.last.share;
      r.shareSeasons += 1;
    }
    r.neighbors += (conduct.share === 'neighbors' ? 1 : 0) + (conduct.restraint === 'neighbors' ? 1 : 0);
    const restraint = r.restraint / r.seasons;
    v.disposition = clamp01(r.shareSeasons > 0 ? (r.share / r.shareSeasons + restraint) / 2 : restraint);
    v.influence = clamp01(r.neighbors / (2 * r.seasons));
  }

  /** La ligne de conduite du joueur, si ce villageois est le sien. */
  private conductOf(v: Villager): PlayerConduct | null {
    return v.id === this.state.controlledId ? this.state.conduct : null;
  }

  private regrowLake(): void {
    const s = this.state;
    if (s.lakeCapacity <= 0) return;
    const growth = s.params.lakeGrowth * s.lakeStock * (1 - s.lakeStock / s.lakeCapacity);
    s.lakeStock = Math.min(s.lakeCapacity, s.lakeStock + growth);
  }

  // --- Générations ---

  private removeDead(): { deaths: number; starved: number } {
    const s = this.state;
    const p = s.params;
    const starvedIds = new Set(s.villagers.filter((v) => v.hungerSeasons >= p.starvationSeasons).map((v) => v.id));
    const dead = s.villagers.filter((v) => starvedIds.has(v.id) || v.ageSeasons / p.seasonsPerYear >= v.lifespanYears);
    if (dead.length === 0) return { deaths: 0, starved: 0 };
    const deadIds = new Set(dead.map((v) => v.id));
    s.villagers = s.villagers.filter((v) => !deadIds.has(v.id));
    if (s.controlledId !== null && deadIds.has(s.controlledId)) s.controlledId = null;
    // Un chef mort laisse la place libre jusqu'à la fin de l'année ; le dû revient à sa valeur sans chef.
    if (s.chief && deadIds.has(s.chief.id)) {
      s.lastChiefId = s.chief.id;
      s.chief = null;
      s.due = p.dueAmount;
    }
    // Héritage : la réserve va aux enfants vivants, sinon elle est perdue.
    for (const d of dead) {
      const heirs = s.villagers.filter((v) => v.parentId === d.id);
      for (const h of heirs) h.wealth += d.wealth / heirs.length;
    }
    return { deaths: dead.length, starved: starvedIds.size };
  }

  /** Les naissances ne demandent pas de réserve ; l'enfant naît sans rien et mange sur la réserve de son parent. */
  private reproduce(): number {
    const s = this.state;
    const p = s.params;
    const parents = s.villagers.filter((v) => {
      const age = v.ageSeasons / p.seasonsPerYear;
      // Le joueur peut refuser d'avoir des enfants ; il ne peut pas en forcer un.
      if (v.id === s.controlledId && !s.conduct?.children) return false;
      return age >= p.fertileAgeMin && age <= p.fertileAgeMax;
    });
    let births = 0;
    for (const parent of parents) {
      if (!this.rng.at(DRAW.birth, parent.rngKey, s.season).chance(p.birthProbability)) continue;
      // Avoir un enfant, c'est fonder son foyer : qui partage encore sa maison avec un autre adulte s'installe chez lui
      // (fiche 0045).
      this.foundHome(parent);
      const key = this.childKey(parent);
      const child = this.createVillager(this.inherit(parent), parent.id, parent.home, key);
      child.isPlayer = parent.isPlayer;
      s.villagers.push(child);
      births += 1;
    }
    return births;
  }

  /**
   * Fonder son foyer (fiche 0045) : un parent qui partage sa maison avec un autre adulte que ses propres enfants (son
   * parent, un frère, une sœur) la quitte, avec ses enfants qui ne sont pas encore adultes, pour la maison vide la plus
   * proche de la sienne le long de la rive (à égalité, celle du côté des maisons plus petites) ; s'il n'y en a pas, il
   * en bâtit une au bout de la rive le plus proche (à égalité, à droite). Aucun tirage : la place ne dépend que des
   * maisons occupées. Le moteur ne s'en sert que pour le voisinage (`observedNeighbors`).
   */
  private foundHome(parent: Villager): void {
    const s = this.state;
    const shared = s.villagers.some((o) => o.id !== parent.id && o.home === parent.home && o.parentId !== parent.id && this.isAdult(o));
    if (!shared) return;
    const lived = new Set(s.villagers.map((o) => o.home));
    let best: number | null = null;
    for (let h = this.nextLeft + 1; h < this.nextRight; h++) {
      if (lived.has(h)) continue;
      if (best === null || Math.abs(h - parent.home) < Math.abs(best - parent.home)) best = h;
    }
    if (best === null) best = parent.home - this.nextLeft < this.nextRight - parent.home ? this.nextLeft-- : this.nextRight++;
    const from = parent.home;
    for (const o of s.villagers) if (o.id === parent.id || (o.parentId === parent.id && o.home === from && !this.isAdult(o))) o.home = best;
  }

  /**
   * Apprentissage social : on rapproche sa disposition de celle de ceux qui réussissent mieux que soi.
   * La réussite est le revenu moyen par saison de l'année écoulée, secours compris, pas la réserve accumulée,
   * qui reflète surtout l'âge et l'héritage (fiche 0014). L'influençabilité, elle, ne change pas au cours de la vie.
   */
  private imitate(): void {
    const p = this.state.params;
    const adults = this.state.villagers.filter((v) => this.isAdult(v));
    if (adults.length >= 2) {
      const income = (v: Villager) => (v.yearSeasons > 0 ? v.yearIncome / v.yearSeasons : undefined);
      const before = new Map(adults.map((v) => [v.id, { d: v.disposition, income: income(v) }]));
      for (const v of adults) {
        // Le joueur décide lui-même de sa conduite : il n'imite personne, mais on peut l'imiter.
        if (v.id === this.state.controlledId) continue;
        const draw = this.rng.at(DRAW.imitation, v.rngKey, this.state.season);
        if (!draw.chance(p.imitationProbability)) continue;
        const model = draw.pick(adults);
        const m = before.get(model.id);
        const own = before.get(v.id)?.income;
        // Un adulte depuis moins d'une saison n'a pas encore de revenu à comparer.
        if (!m || model.id === v.id || m.income === undefined || own === undefined || m.income <= own) continue;
        v.disposition = clamp01(v.disposition + p.imitationRate * (m.d - v.disposition));
      }
    }
    for (const v of this.state.villagers) {
      v.yearIncome = 0;
      v.yearSeasons = 0;
      v.yearShare = 0;
      v.yearShareSeasons = 0;
    }
  }

  /**
   * Le chef (fiches 0026, 0027 et 0031). À la fin de l'année, si la place est libre (pas encore de chef, chef mort ou
   * mandat fini), on tire au hasard l'un des trois chemins, puis le chef parmi les premiers de ce chemin : les plus
   * âgés, ceux qui ont le plus gagné dans l'année, ou ceux qui ont apporté le plus au grenier dans l'année, dû et don
   * compris, en moyenne par saison.
   * Un chef qui n'est pas le joueur décide aussitôt des règles : il autorise chaque domaine de sanctions avec une
   * probabilité égale à sa disposition, et fixe le dû à sa disposition fois `dueAmountMax`, arrondi au poisson, sans
   * regarder son propre repas. Le joueur, lui, décide quand il veut pendant son mandat.
   */
  private chooseChief(): void {
    const s = this.state;
    const p = s.params;
    if (!p.chiefEnabled) return;
    // Tous les tirages d'un choix de chef viennent de la clé de sa saison.
    const draw = this.rng.at(DRAW.chief, s.season);
    if (p.hereditaryChief) {
      if (this.passOn(draw)) return;
    } else if (s.chief && s.chief.until > s.season) return;
    const elected = this.elect(draw);
    if (!elected) {
      s.chief = null;
      s.due = p.dueAmount;
      return;
    }
    this.installChief(elected.chief, elected.path, null, draw);
  }

  /**
   * La chefferie héréditaire (fiche 0032), à la fin de l'année. Renvoie vrai si la place est réglée sans élection :
   * le chef la garde, la passe à son héritier qui a l'âge de la passation, ou un chef d'intérim la rend à l'héritier
   * devenu adulte ; à la mort du chef, son héritier adulte lui succède. Renvoie faux s'il faut élire un chef : un
   * chef d'intérim quand l'héritier est encore enfant, sinon un chef qui fonde une nouvelle lignée.
   */
  private passOn(draw: Rng): boolean {
    const s = this.state;
    const p = s.params;
    const current = this.chiefVillager;
    if (current && s.chief) {
      const awaited = s.chief.awaitedHeirId ?? null;
      if (awaited !== null) {
        const heir = s.villagers.find((v) => v.id === awaited);
        // L'héritier attendu est mort : le chef d'intérim garde la place, et sa lignée la suivante.
        if (!heir) s.chief = { ...s.chief, awaitedHeirId: null };
        else if (this.isAdult(heir)) this.installChief(heir, 'heir', null, draw);
        return true;
      }
      const heir = this.heirOf(current.id);
      if (heir && heir.ageSeasons >= p.chiefHandoverAge * p.seasonsPerYear) this.installChief(heir, 'heir', null, draw);
      return true;
    }
    if (s.lastChiefId === null) return false;
    const heir = this.heirOf(s.lastChiefId);
    if (!heir) return false;
    if (this.isAdult(heir)) {
      this.installChief(heir, 'heir', null, draw);
      return true;
    }
    const interim = this.elect(draw);
    if (interim) this.installChief(interim.chief, interim.path, heir.id, draw);
    return true;
  }

  /** L'héritier d'un chef : celui de ses enfants vivants qui a été désigné (le joueur, ou par le joueur chef), sinon l'aîné. */
  private heirOf(chiefId: number): Villager | undefined {
    const s = this.state;
    const children = s.villagers.filter((v) => v.parentId === chiefId);
    const designated = s.heirId === null ? undefined : children.find((v) => v.id === s.heirId);
    if (designated) return designated;
    return children.reduce<Villager | undefined>(
      (a, v) => (!a || v.ageSeasons > a.ageSeasons || (v.ageSeasons === a.ageSeasons && v.id < a.id) ? v : a),
      undefined,
    );
  }

  /** Les trois chemins : un chemin tiré au hasard, puis le chef parmi les premiers de ce chemin. */
  private elect(draw: Rng): { chief: Villager; path: ChiefPath } | null {
    const p = this.state.params;
    const adults = this.state.villagers.filter((v) => this.isAdult(v));
    if (adults.length === 0) return null;
    // Les premiers du chemin, du meilleur au moins bon ; le chef est tiré parmi eux.
    const best = (score: (v: Villager) => number, pool: Villager[]) => {
      const ranked = [...pool].sort((a, b) => score(b) - score(a) || a.id - b.id);
      return draw.pick(ranked.slice(0, Math.max(1, p.chiefCandidates)));
    };
    // Le revenu et la générosité se mesurent sur l'année : il faut avoir été adulte au moins une saison.
    const measured = adults.filter((v) => v.yearSeasons > 0);
    const pool = measured.length > 0 ? measured : adults;
    const paths: { path: ChiefPath; pick: () => Villager }[] = [
      { path: 'eldest', pick: () => best((v) => v.ageSeasons, adults) },
      { path: 'highestIncome', pick: () => best((v) => (v.yearSeasons > 0 ? v.yearIncome / v.yearSeasons : 0), pool) },
      { path: 'mostGenerous', pick: () => best((v) => (v.yearShareSeasons > 0 ? v.yearShare / v.yearShareSeasons : 0), pool) },
    ];
    const chosenPath = draw.pick(paths);
    return { chief: chosenPath.pick(), path: chosenPath.path };
  }

  /**
   * Installe un chef. Un chef qui n'est pas le joueur décide aussitôt des règles. Avec la chefferie héréditaire,
   * il n'a pas de mandat ; sinon, son mandat dure `chiefTermYears`.
   */
  private installChief(chief: Villager, path: ChiefPath, awaitedHeirId: number | null, draw: Rng): void {
    const s = this.state;
    const p = s.params;
    const until = p.hereditaryChief ? Infinity : s.season + p.chiefTermYears * p.seasonsPerYear;
    s.chief = { id: chief.id, path, until, awaitedHeirId };
    s.lastChiefId = null;
    // La désignation d'un héritier vaut pour le chef qui l'a faite.
    if (path === 'heir') s.heirId = null;
    let rules: { granary: boolean; lake: boolean; due: number } | null = null;
    if (chief.id !== s.controlledId) {
      rules = {
        granary: draw.chance(chief.disposition),
        lake: draw.chance(chief.disposition),
        due: Math.round(chief.disposition * p.dueAmountMax),
      };
      p.sanctionsEnabled = rules.granary;
      p.lakeSanctionsEnabled = rules.lake;
      s.due = rules.due;
    }
    s.chiefEvent = { chiefId: chief.id, path, rules };
  }


  /**
   * À la fin de l'année, des nouveaux venus peuvent s'installer (fiche 0025). Ils sont tirés exactement comme
   * les villageois de départ (mêmes traits possibles, mêmes âges, même réserve). Leurs maisons s'ajoutent aux bouts
   * de la rive, un groupe à un bout, le suivant à l'autre (fiche 0031). Rien n'est tiré quand la probabilité est
   * nulle : le reste de la partie ne change pas.
   */
  private arrive(): number {
    const s = this.state;
    const p = s.params;
    if (p.arrivalProbability <= 0 || s.villagers.length === 0 || !this.rng.at(DRAW.arrival, s.season).chance(p.arrivalProbability)) return 0;
    for (let i = 0; i < p.arrivalSize; i++) {
      const home = this.arrivalsRight ? this.nextRight++ : this.nextLeft--;
      const draw = this.rng.at(DRAW.arrivalVillager, s.season, i);
      const v = this.createVillager(drawTraits(this.composition, draw), null, home, hashKey(DRAW.arrivalVillager, s.season, i));
      v.ageSeasons = Math.floor(draw.range(p.adultAge, p.initialMaxAge) * p.seasonsPerYear);
      v.wealth = p.startingWealth;
      s.villagers.push(v);
    }
    this.arrivalsRight = !this.arrivalsRight;
    return p.arrivalSize;
  }

  // --- Outils ---

  private isAdult(v: Villager): boolean {
    return isAdult(v, this.state.params);
  }

  /** La clé du prochain enfant d'un parent : la sienne et le rang de l'enfant (fiche 0033). */
  private childKey(parent: Villager): number {
    parent.childrenBorn += 1;
    return hashKey(DRAW.child, parent.rngKey, parent.childrenBorn);
  }

  /** Traits d'un enfant : ceux de son parent, sans variation (fiche 0037). */
  private inherit(parent: Villager): Traits {
    return { disposition: parent.disposition, influence: parent.influence };
  }

  private createVillager({ disposition, influence }: Traits, parentId: number | null, home: number, rngKey: number): Villager {
    const p = this.state.params;
    return {
      id: this.state.nextId++,
      disposition,
      influence,
      // On suppose au départ que les autres nous ressemblent.
      beliefShare: disposition,
      beliefRestraint: disposition,
      fearGranary: 0,
      fearLake: 0,
      wealth: 0,
      ageSeasons: 0,
      // Personne ne meurt de vieillesse avant l'âge adulte.
      lifespanYears: Math.max(p.adultAge, this.rng.at(DRAW.lifespan, rngKey).normal(p.lifeExpectancy, p.lifeExpectancySd)),
      hungerSeasons: 0,
      yearIncome: 0,
      yearSeasons: 0,
      yearShare: 0,
      yearShareSeasons: 0,
      parentId,
      rngKey,
      childrenBorn: 0,
      home,
      isPlayer: false,
      last: emptyLast(),
    };
  }

  private measure(e: { winter: boolean; lean: boolean; births: number; deaths: number; starved: number; arrivals: number }): SeasonMetrics {
    const s = this.state;
    const p = s.params;
    const adults = s.villagers.filter((v) => this.isAdult(v));
    const actors = adults.filter((v) => v.last.actor);
    const givers = actors.filter((v) => v.last.surplus > 0);
    const owing = actors.filter((v) => v.last.owed > 0);
    const giving = actors.filter((v) => couldGive(v));
    const lake = s.lakeCapacity > 0 ? s.lakeStock / s.lakeCapacity : 0;
    return {
      season: s.season,
      year: Math.floor((s.season - 1) / p.seasonsPerYear),
      winter: e.winter,
      leanYear: e.lean,
      population: s.villagers.length,
      adults: adults.length,
      meanWealth: mean(adults.map((v) => v.wealth)),
      lake,
      lakeDepleted: lake < p.lakeDepletedThreshold,
      granary: s.granary,
      due: s.due,
      hasChief: s.chief !== null,
      meanCatch: mean(actors.map((v) => v.last.caught)),
      meanEffort: mean(actors.map((v) => v.last.effort)),
      meanRestraint: mean(actors.map((v) => v.last.restraint)),
      withSurplus: actors.length > 0 ? givers.length / actors.length : 0,
      meanShare: mean(owing.map(paidShare)),
      belowDue: owing.length > 0 ? owing.filter((v) => 1 - paidShare(v) > p.sanctionGap).length / owing.length : 0,
      deposited: this.counts.deposited,
      gifts: this.counts.gifts,
      meanGiftLevel: mean(giving.map((v) => giftLevel(v))),
      relief: this.counts.relief,
      chiefTake: this.counts.chiefTake,
      reliefHouseholds: this.counts.reliefHouseholds,
      reliefUncovered: this.counts.reliefUncovered,
      hungry: s.villagers.filter((v) => v.last.hungry).length,
      meanDisposition: mean(s.villagers.map((v) => v.disposition)),
      meanInfluence: mean(s.villagers.map((v) => v.influence)),
      dispositionBins: bins10(s.villagers.map((v) => v.disposition)),
      wealthGini: gini(adults.map((v) => v.wealth)),
      incomeGini: gini([...this.incomes.values()]),
      sanctions: this.counts.sanctions + this.counts.lakeSanctions,
      lakeSanctions: this.counts.lakeSanctions,
      births: e.births,
      deaths: e.deaths,
      starved: e.starved,
      arrivals: e.arrivals,
    };
  }
}

/** La valeur choisie par le joueur, ou sa croyance s'il a choisi de faire comme ses voisins. */
function chosen(value: number | 'neighbors', belief: number): number {
  return clamp01(value === 'neighbors' ? belief : value);
}

/**
 * Rejoue une vie : mêmes graine et réglages, puis chaque choix du journal avant la saison qui suit celle où il a été fait.
 * Donne exactement la même partie que l'originale (fiche 0002).
 */
export function replay(config: SimConfig, journal: JournalEntry[], seasons: number): Simulation {
  const sim = new Simulation(config);
  let next = 0;
  for (let i = 0; i < seasons && !sim.state.extinct; i++) {
    while (next < journal.length && journal[next]!.season === sim.state.season) sim.act(journal[next++]!.action);
    sim.step();
  }
  return sim;
}

/** Un villageois est adulte (il pêche et verse au grenier) à partir de `adultAge`. */
export function isAdult(v: Villager, p: SimParams): boolean {
  return v.ageSeasons >= p.adultAge * p.seasonsPerYear;
}

const clampTraits = (t: Traits): Traits => ({ disposition: clamp01(t.disposition), influence: clamp01(t.influence) });

/**
 * Les traits d'un nouveau venu, tirés comme ceux du village de départ. Pour deux profils, il est du premier
 * avec la probabilité de sa part (au départ, la part est exacte ; ici, elle est en moyenne).
 */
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
