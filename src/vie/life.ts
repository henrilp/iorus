/**
 * Prototype « une vie » (fiche 0020, brouillon docs/MOMENTS.md) : la logique, sans DOM, pour pouvoir la tester.
 *
 * Le joueur vit cinq chapitres (15, 25, 35, 45 et 55 ans). Pendant un chapitre, le temps avance saison par saison ;
 * entre deux chapitres, il file, et seuls les moments graves l'arrêtent. Chaque moment ne présente que des décisions
 * que le moteur sait exécuter (`Simulation.act`) ; ses répliques sont tirées de l'état du moteur.
 *
 * Tout ce qui règle le rythme (âges des chapitres, délais entre deux moments) est dans `PACING`, affiché sur la page :
 * ces nombres ne touchent pas le moteur, mais ils décident quand le joueur peut changer d'avis.
 */
import {
  Simulation,
  isAdult,
  mean,
  type ChiefPath,
  type Composition,
  type PlayerConduct,
  type SeasonMetrics,
  type SimParams,
  type Villager,
} from '../sim';
import { villagerName } from './names';

export const PACING = {
  /**
   * Âges de début des chapitres. Le premier dure jusqu'à la fin de la première année adulte. Un joueur né plus jeune
   * que le premier chapitre voit son enfance passer d'un trait jusque-là (fiche 0032).
   */
  chapterAges: [15, 25, 35, 45, 55],
  /** Durée d'un chapitre adulte, en années. */
  chapterYears: 1,
  /** Délai minimal, en saisons, avant qu'un même moment revienne. */
  cooldown: { hunger: 8, sanctioned: 8, childOffer: 20, cheater: 4, hungryNeighbor: 4 },
  /**
   * Saisons de suite en faute avant qu'un voisin soit signalé : au grenier, nettement moins que le dû payé (comptées
   * aux saisons où il y avait un dû) ; au lac, nettement moins modéré que la moyenne.
   */
  cheaterStreak: 2,
  /** Nombre de voisins dont on parle quand le voisinage du moteur est désactivé. */
  shownNeighbors: 2,
  /** Décennies racontées après la mort. */
  epilogueDecades: 5,
};

export type Stance<T> = { label: string; value: T };

/** Au grenier, la part du dû payée et le don en plus, de 0 à 1 (fiche 0035). */
export type GranaryStance = { label: string; share: number | 'neighbors'; gift: number };

/**
 * Les mots de la ligne de conduite et la valeur que reçoit le moteur (choix du prototype, affichés à côté des mots).
 * Au grenier, la part du dû payée et le don en plus (fiche 0035). Au lac, une modération : on pêche toujours d'abord
 * ce que mange son foyer, la modération ne porte que sur l'effort au-delà (fiche 0031).
 */
export const SHARE_STANCES: GranaryStance[] = [
  { label: 'rien', share: 0, gift: 0 },
  { label: 'la moitié du dû', share: 0.5, gift: 0 },
  { label: 'comme mes voisins', share: 'neighbors', gift: 0 },
  { label: 'le dû', share: 1, gift: 0 },
  { label: 'le dû et un peu plus', share: 1, gift: 1 },
];
export const RESTRAINT_STANCES: Stance<number | 'neighbors'>[] = [
  { label: 'tout ce que je peux', value: 0 },
  { label: 'un peu plus que ce que mange mon foyer', value: 0.6 },
  { label: 'comme mes voisins', value: 'neighbors' },
  { label: 'seulement ce que mange mon foyer', value: 1 },
];

export interface LifeSettings {
  seed: number;
  size: number;
  composition: Composition;
  params: Partial<SimParams>;
}

export interface Choice {
  label: string;
  run: () => void;
}

/** Un moment : une scène, avec ses choix. Sans choix, c'est un récit qu'on referme avec « Continuer ». */
export interface Moment {
  id: string;
  title: string;
  speaker?: string;
  lines: string[];
  choices: Choice[];
}

export type LogKind = 'season' | 'story' | 'choice' | 'chapter' | 'death' | 'epilogue';
export interface LogEntry {
  kind: LogKind;
  text: string;
}

export type Phase = 'chapter' | 'between' | 'dead' | 'over';

/** Un geste du joueur sur la vie en texte, dans l'ordre où il l'a fait. */
export type LifeInput =
  | { kind: 'next' }
  | { kind: 'forward' }
  | { kind: 'forwardToEnd' }
  | { kind: 'epilogue' }
  | { kind: 'resolve'; choice: number }
  | { kind: 'conduct'; change: Partial<PlayerConduct>; quiet: boolean }
  | { kind: 'rules'; granary: boolean; lake: boolean; due: number };

/**
 * Un point de reprise : les gestes du joueur jusqu'à celui où la place de chef lui revient (fiche 0032).
 * La vie en texte est déterministe : mêmes réglages et mêmes gestes refont la même vie, récit compris (les moments
 * déjà vus, les séries de fautes des voisins). L'aléa par clé fait que le hasard d'après ne change que là où les
 * choix changent quelque chose (fiche 0033).
 */
export interface Checkpoint {
  inputs: LifeInput[];
  ageYears: number;
}

/** Un fait de la fin d'une vie, tiré du moteur, à mettre à côté des mêmes faits des autres vies. */
export interface Fact {
  label: string;
  value: string;
}

/** Une vie jouée sur une graine : d'où elle part, et ses faits de fin. */
export interface LifeRecord {
  start: 'birth' | 'handover';
  facts: Fact[];
}

const SEASON_NAMES = ['Printemps', 'Été', 'Automne', 'Hiver'];
const num = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const fmt = (x: number) => num.format(x);
/** Une part (0 à 1) dite en pour cent. */
const pct = (share: number) => `${Math.round(share * 100)} %`;
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Le chemin par lequel un chef a été choisi, dit en une phrase (k : nombre de candidats par chemin). */
function chiefPathText(path: ChiefPath, k: number): string {
  const among = k > 1 ? `parmi les ${k} personnes` : 'la personne';
  switch (path) {
    case 'eldest':
      return k > 1 ? `${among} les plus âgées du village` : 'la personne la plus âgée du village';
    case 'highestIncome':
      return k > 1 ? `${among} qui ont le plus gagné cette année` : 'la personne qui a le plus gagné cette année';
    case 'mostGenerous':
      return k > 1
        ? `${among} qui ont le plus apporté au grenier cette année`
        : 'la personne qui a le plus apporté au grenier cette année';
    case 'heir':
      return 'à la suite de son parent, selon la coutume du village';
  }
}

/** Les sanctions autorisées, dites en une phrase. */
export function rulesText(granary: boolean, lake: boolean): string {
  if (granary && lake) return 'les sanctions sont autorisées au grenier et au lac';
  if (granary) return 'les sanctions sont autorisées au grenier, pas au lac';
  if (lake) return 'les sanctions sont autorisées au lac, pas au grenier';
  return 'aucune sanction n’est autorisée';
}

/** Le dû, dit en une phrase. */
export function dueText(due: number): string {
  return due > 0 ? `le dû est de ${plural(due, 'poisson')} par foyer et par saison` : 'il n’y a pas de dû';
}

/** Les dûs qu'un chef peut fixer : de 0 au maximum, en poissons entiers (fiche 0035). */
export function dueChoices(max: number): number[] {
  return Array.from({ length: Math.floor(max + 1e-9) + 1 }, (_, i) => i);
}

/** La conduite au grenier, dite avec les mots des postures quand elle en est une. */
export function granaryLabel(c: { share: number | 'neighbors'; gift: number }): string {
  const known = SHARE_STANCES.find((x) => x.share === c.share && (x.share === 'neighbors' || Math.abs(x.gift - c.gift) < 1e-9));
  if (known) return known.label;
  if (c.share === 'neighbors') return 'comme mes voisins';
  return `${pct(c.share)} du dû` + (c.gift > 0 ? `, et un don (${pct(c.gift)} du plus haut)` : '');
}

export function stanceLabel(stances: Stance<number | 'neighbors'>[], value: number | 'neighbors'): string {
  return stances.find((s) => s.value === value)?.label ?? (typeof value === 'number' ? pct(value) : String(value));
}

/** Les mots de la ligne de conduite, dits au joueur (« je peux » devient « tu peux »). */
function toYou(label: string): string {
  return label.replace('je peux', 'tu peux').replace('mes voisins', 'tes voisins').replace('mon foyer', 'ton foyer');
}

interface Snapshot {
  ageYears: number;
  wealth: number;
  population: number;
  lake: number;
  granary: number;
  due: number;
  /** Part moyenne du dû payée sur la dernière année ; null si le dû était nul. */
  meanShare: number | null;
  shares: Map<number, number>;
}

/**
 * Part moyenne du dû payée sur quelques saisons, pondérée par le nombre d'adultes ; null si le dû était nul (la moyenne
 * du moteur vaut alors 0, ce qui se lirait « personne ne paie rien »).
 */
function shareOver(seasons: SeasonMetrics[]): number | null {
  const weights = seasons.map((m) => (m.due > 0 ? m.adults : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total < 1) return null;
  return seasons.reduce((a, m, i) => a + m.meanShare * (weights[i] ?? 0), 0) / total;
}

export class LifeSession {
  readonly sim: Simulation;
  readonly settings: LifeSettings;
  /** D'où part cette vie : la naissance, ou la reprise à la passation. */
  readonly start: 'birth' | 'handover';
  /** Les faits de la fin, une fois la chronique racontée. */
  record: LifeRecord | null = null;
  /** La saison où le joueur reçoit la place de chef, pour rejouer la chefferie ; null tant qu'il ne l'a pas. */
  checkpoint: Checkpoint | null = null;
  readonly playerId: number;
  readonly parentId: number | null;
  phase: Phase = 'chapter';
  chapter = 0;
  readonly log: LogEntry[] = [];
  /** Moments en attente : le premier est affiché, le temps ne repart que quand la file est vide. */
  readonly moments: Moment[] = [];

  private readonly lastShown = new Map<string, number>();
  private readonly shareStreak = new Map<number, number>();
  private readonly lakeStreak = new Map<number, number>();
  /** Poissons portés au grenier (dû et don) sur les quatre dernières saisons où il a pêché, par villageois. */
  private readonly recentShares = new Map<number, number[]>();
  private snapshot: Snapshot | null = null;
  private decade: string[] = [];
  private childAnswer: 'never' | null = null;
  private askedFirstFishing = false;
  private deathAge = 0;
  private deathWealth = 0;
  private starved = false;
  /** Vrai si une mauvaise année a commencé à la saison qui vient d'être calculée. */
  private leanYearStarted = false;
  /** Vrai si le village vient de choisir le joueur comme chef. */
  private chosenChief = false;
  /** Saisons où le joueur a été chef, et saison de sa mort (pour les faits de la fin). */
  private chiefSeasons = 0;
  private deathSeason = 0;
  /** Les gestes du joueur, pour refaire la même vie jusqu'au point de reprise. */
  private readonly inputs: LifeInput[] = [];
  /** Profondeur des gestes en cours : un choix qui change la conduite ou les règles n'est pas un geste de plus. */
  private depth = 0;

  /** Une vie sur ces réglages ; avec `resume`, elle reprend au point de reprise d'une vie précédente. */
  constructor(settings: LifeSettings, resume?: Checkpoint) {
    this.settings = settings;
    const conduct: PlayerConduct = { share: 'neighbors', gift: 0, restraint: 'neighbors', children: false };
    this.sim = new Simulation({ ...settings, life: { conduct } });
    this.start = resume ? 'handover' : 'birth';
    this.playerId = this.sim.state.controlledId!;
    this.parentId = this.player?.parentId ?? null;
    // Né enfant (fiche 0032) : l'enfance passe d'un trait jusqu'au premier chapitre.
    if (this.bornChild) {
      this.chapter = -1;
      this.phase = 'between';
      this.snapshot = this.snapshotNow();
    }
    this.queueArrival();
    if (resume) this.resumeAt(resume);
  }

  /** Vrai si le joueur commence sa vie plus jeune que le premier chapitre : son enfance passe d'un trait. */
  get bornChild(): boolean {
    return this.p.playerStartAge < PACING.chapterAges[0]!;
  }

  /**
   * Reprendre au point de reprise : refaire les gestes de la vie précédente jusqu'à la passation. La vie est alors la
   * même jusqu'ici, et les cartes du chef attendent ; un récit le dit avant elles.
   */
  private resumeAt(resume: Checkpoint): void {
    for (const input of resume.inputs) this.apply(input);
    this.checkpoint = resume;
    const age = Math.floor(this.ageYears);
    this.note('chapter', `Tu reprends ta vie à ${age} ans, au moment où la place de chef te revient.`);
    this.moments.unshift({
      id: 'resume',
      title: `${age} ans : la reprise`,
      lines: [
        `Jusqu’ici, rien n’a changé : les mêmes gens, le même lac, le même grenier, tes propres choix d’avant. Le village compte ${this.sim.state.villagers.length} habitants ; le lac est à ${pct(this.lake())}, le grenier garde ${fmt(Math.round(this.sim.state.granary))} poissons.`,
        'Le hasard qui suit est le même que dans ta vie précédente, sauf là où tes choix changent quelque chose : qui vit, qui a des enfants, qui a faim.',
      ],
      choices: [],
    });
  }

  /** Refait un geste du joueur. */
  private apply(input: LifeInput): void {
    switch (input.kind) {
      case 'next':
        return this.nextSeason();
      case 'forward':
        return this.fastForward();
      case 'forwardToEnd':
        return this.fastForwardToEnd();
      case 'epilogue':
        return this.epilogue();
      case 'resolve':
        return this.resolve(this.moments[0]?.choices[input.choice]);
      case 'conduct':
        return this.setConduct(input.change, input.quiet);
      case 'rules':
        return this.setRules(input.granary, input.lake, input.due);
    }
  }

  /** Inscrit un geste du joueur, sauf s'il vient d'un autre geste (un choix qui change la conduite), puis le fait. */
  private gesture(input: LifeInput, run: () => void): void {
    if (this.depth === 0) this.inputs.push(structuredClone(input));
    this.depth++;
    try {
      run();
    } finally {
      this.depth--;
    }
  }

  // --- Lecture ---

  get p(): SimParams {
    return this.sim.state.params;
  }

  get player(): Villager | undefined {
    return this.sim.controlled;
  }

  get conduct(): PlayerConduct | null {
    return this.sim.state.conduct;
  }

  get ageYears(): number {
    const v = this.player;
    return v ? v.ageSeasons / this.p.seasonsPerYear : this.deathAge;
  }

  private byId(id: number | null): Villager | undefined {
    return id === null ? undefined : this.sim.state.villagers.find((v) => v.id === id);
  }

  private adults(): Villager[] {
    return this.sim.state.villagers.filter((v) => isAdult(v, this.p));
  }

  /** Les voisins dont on parle : ceux que le joueur observe, ou les plus proches si chacun voit tout le village. */
  neighbors(k = Math.max(this.p.observedNeighbors, PACING.shownNeighbors)): Villager[] {
    return this.sim.neighbors(this.playerId, k).filter((v) => v.id !== this.playerId);
  }

  private children(): Villager[] {
    return this.sim.state.villagers.filter((v) => v.parentId === this.playerId);
  }

  /** Le lac, en part de sa capacité. */
  private lake(): number {
    const s = this.sim.state;
    return s.lakeCapacity > 0 ? s.lakeStock / s.lakeCapacity : 0;
  }

  /** Ce que mange le foyer d'un adulte en une saison : lui et ses enfants à charge. */
  private need(v: Villager): number {
    return this.sim.need(v);
  }

  /** Ce qu'un adulte a fait cette saison, en une courte parenthèse. */
  private didText(n: Villager): string {
    const l = n.last;
    if (!l.actor) return this.sim.state.chief?.id === n.id ? (l.caught > 0 ? `chef, a pêché ${fmt(l.caught)} faute de grenier` : 'chef, nourri par le grenier') : 'n’a pas pêché';
    const parts = [`a pêché ${fmt(l.caught)}`];
    parts.push(`a porté ${fmt(l.deposited)} au grenier pour un dû de ${fmt(l.owed)}`);
    if (l.relief > 0) parts.push(`secouru par le grenier : ${fmt(l.relief)}`);
    return parts.join(', ');
  }

  private relation(v: Villager): string {
    if (v.id === this.parentId) return `${villagerName(v.id)}, ton parent`;
    if (v.parentId === this.playerId) return `${villagerName(v.id)}, ton enfant`;
    return villagerName(v.id);
  }

  /** Fin du chapitre en cours, en saisons d'âge. */
  private chapterEnd(): number {
    const spy = this.p.seasonsPerYear;
    if (this.chapter === 0) return (this.p.adultAge + PACING.chapterYears) * spy;
    return ((PACING.chapterAges[this.chapter] ?? 0) + PACING.chapterYears) * spy;
  }

  // --- Décisions du joueur ---

  setConduct(change: Partial<PlayerConduct>, quiet = false): void {
    this.gesture({ kind: 'conduct', change, quiet }, () => this.applyConduct(change, quiet));
  }

  private applyConduct(change: Partial<PlayerConduct>, quiet: boolean): void {
    const current = this.conduct;
    if (!current) return;
    const next = { ...current, ...change };
    if (!this.sim.act({ kind: 'conduct', conduct: next })) return;
    if (quiet) return;
    const age = Math.floor(this.ageYears);
    if (change.share !== undefined || change.gift !== undefined) this.note('choice', `À ${age} ans, tu choisis de porter au grenier ${toYou(granaryLabel(next))}.`);
    if (change.restraint !== undefined) this.note('choice', `À ${age} ans, tu choisis de pêcher ${toYou(stanceLabel(RESTRAINT_STANCES, next.restraint))}.`);
    if (change.children !== undefined)
      this.note('choice', next.children ? `À ${age} ans, tu veux des enfants.` : `À ${age} ans, tu ne veux pas d’enfant.`);
  }

  private note(kind: LogKind, text: string): void {
    this.log.push({ kind, text });
  }

  /** Referme le moment affiché avec le choix donné (ou sans choix pour un récit). */
  resolve(choice?: Choice): void {
    const m = this.moments[0];
    if (!m) return;
    this.gesture({ kind: 'resolve', choice: choice ? m.choices.indexOf(choice) : -1 }, () => {
      this.moments.shift();
      choice?.run();
    });
  }

  // --- Le temps ---

  /** Pendant un chapitre : une saison. */
  nextSeason(): void {
    this.gesture({ kind: 'next' }, () => this.oneSeason());
  }

  private oneSeason(): void {
    if (this.phase !== 'chapter' || this.moments.length > 0) return;
    if (this.beforeFirstFishing()) return;
    this.advance();
    if (this.phase !== 'chapter') return;
    // Devenu adulte : la première pêche et le premier dépôt passent avant tout autre moment.
    if (this.beforeFirstFishing()) return;
    this.chapterMoments();
    const v = this.player;
    if (v && v.ageSeasons >= this.chapterEnd()) this.endChapter();
  }

  /** Entre deux chapitres : le temps file jusqu'au prochain chapitre, à un moment grave ou à la mort. */
  fastForward(): void {
    this.gesture({ kind: 'forward' }, () => this.toNextChapter());
  }

  private toNextChapter(): void {
    if (this.phase !== 'between' || this.moments.length > 0) return;
    const nextAge = PACING.chapterAges[this.chapter + 1];
    if (nextAge === undefined) return;
    const target = nextAge * this.p.seasonsPerYear;
    while (this.phase === 'between' && this.moments.length === 0) {
      const v = this.player;
      if (!v) break;
      if (v.ageSeasons >= target) {
        this.startChapter(this.chapter + 1);
        break;
      }
      this.advance();
      if (this.phase === 'between') this.cardMoments();
    }
  }

  /** Après la mort : ce que deviennent la lignée et le village, décennie par décennie. */
  epilogue(): void {
    this.gesture({ kind: 'epilogue' }, () => this.chronicle());
  }

  private chronicle(): void {
    if (this.phase !== 'dead' || this.moments.length > 0) return;
    const sim = this.sim;
    const start = this.snapshotNow();
    for (let d = 1; d <= PACING.epilogueDecades && !sim.state.extinct; d++) {
      const decade = sim.runYears(10);
      // Les parts se comparent sur une année entière.
      const share = shareOver(decade.slice(-this.p.seasonsPerYear));
      const lineage = sim.state.villagers.filter((v) => v.isPlayer);
      const givers = lineage.filter((v) => v.last.actor);
      const lineageText =
        lineage.length === 0
          ? 'plus aucun de tes descendants n’est en vie'
          : `${plural(lineage.length, 'descendant')} en vie` +
            (givers.length > 0 ? `, qui portent au grenier en moyenne ${fmt(mean(givers.map((v) => v.last.deposited)))} poissons par saison` : '');
      const starved = decade.reduce((a, m) => a + m.starved, 0);
      const village =
        share === null
          ? 'Au village, il n’y a pas de dû'
          : `Au village, on paie en moyenne ${pct(share)} du dû` + (start.meanShare !== null ? ` (${pct(start.meanShare)} à ta mort)` : '');
      this.note(
        'epilogue',
        `${d * 10} ans après ta mort : ${sim.state.villagers.length} villageois, ${lineageText}. ` +
          `${village} ; ${dueText(sim.state.due)}. ` +
          `Le lac est à ${pct(this.lake())}, le grenier garde ${fmt(Math.round(sim.state.granary))} poissons.` +
          (starved > 0 ? ` En dix ans, ${plural(starved, 'personne')} ${starved > 1 ? 'sont mortes' : 'est morte'} de faim.` : ''),
      );
    }
    if (sim.state.extinct) this.note('epilogue', 'Le village s’est éteint.');
    this.note('epilogue', 'Qu’est-ce qui reste d’une vie : tes enfants, ton exemple, le lac, le grenier ?');
    this.phase = 'over';
    this.record = { start: this.start, facts: this.endFacts() };
  }

  /**
   * Les faits de la fin, côte à côte et sans classement (fiche 0032) : la liste est large, pour qu'aucun chiffre
   * seul ne devienne un but caché. Les libellés sont les mêmes d'une vie à l'autre, pour les comparer.
   */
  private endFacts(): Fact[] {
    const s = this.sim.state;
    const spy = this.p.seasonsPerYear;
    const starved = (from: number, to?: number) => s.history.slice(from, to).reduce((a, m) => a + m.starved, 0);
    const after = Math.floor((s.season - this.deathSeason) / spy);
    const age = (season: number) => Math.floor(season / spy + this.p.playerStartAge);
    // Une décision par saison : le dû puis les sanctions, choisis à la suite, n'en font qu'une.
    const bySeason = new Map<number, string>();
    for (const e of s.journal)
      if (e.action.kind === 'rules') bySeason.set(e.season, `à ${age(e.season)} ans, ${dueText(e.action.due)} et ${rulesText(e.action.granary, e.action.lake)}`);
    const rules = [...bySeason.values()];
    return [
      { label: 'Ta vie', value: `${this.deathAge} ans${this.starved ? ', faute de nourriture' : ''}` },
      { label: 'Tes années de chef', value: plural(Math.floor(this.chiefSeasons / spy), 'an') },
      { label: 'Tes décisions de chef', value: rules.length > 0 ? rules.join(' ; ') : 'aucune : les règles de ton parent sont restées' },
      { label: 'Morts de faim de ton vivant', value: String(starved(0, this.deathSeason)) },
      { label: 'Morts de faim après ta mort', value: `${starved(this.deathSeason)}, en ${plural(after, 'an')}` },
      { label: 'Le village à la fin', value: s.extinct ? `éteint ${plural(after, 'an')} après ta mort` : `${plural(s.villagers.length, 'habitant')}, ${plural(after, 'an')} après ta mort` },
      { label: 'Tes descendants en vie à la fin', value: String(s.villagers.filter((v) => v.isPlayer).length) },
      { label: 'Le lac à la fin', value: pct(this.lake()) },
      { label: 'Le grenier à la fin', value: `${fmt(Math.round(s.granary))} poissons` },
      { label: 'Les règles à la fin', value: `${dueText(s.due)} ; ${rulesText(this.p.sanctionsEnabled, this.p.lakeSanctionsEnabled)}` },
    ];
  }

  /** Calcule une saison et en tire le récit. */
  private advance(): void {
    const sim = this.sim;
    const before = new Map(sim.state.villagers.map((v) => [v.id, { age: v.ageSeasons, life: v.lifespanYears, hunger: v.hungerSeasons }]));
    const playerBefore = this.player;
    const wealthBefore = playerBefore?.wealth ?? 0;
    sim.step();
    this.track(before);

    const v = this.player;
    if (!v) {
      this.deathAge = Math.floor((playerBefore?.ageSeasons ?? 0) / this.p.seasonsPerYear);
      const b = before.get(this.playerId);
      this.starved = !!b && (b.age + 1) / this.p.seasonsPerYear < b.life;
      this.deathWealth = wealthBefore;
      this.deathSeason = this.sim.state.season;
      this.die();
      return;
    }
    if (this.sim.state.chief?.id === this.playerId) this.chiefSeasons++;
    const history = this.sim.state.history;
    this.leanYearStarted = !!history.at(-1)?.leanYear && !history.at(-2)?.leanYear;
    if (this.leanYearStarted && this.phase !== 'chapter') this.event(`Une mauvaise année, quand tu avais ${Math.floor(this.ageYears)} ans : le poisson s’est fait rare.`);
    this.newcomers(before);
    this.chiefNews();
    if (this.phase === 'chapter') this.note('season', this.seasonText(v));
    this.sanctionOutcomes();
  }

  /** Naissances et morts dans la famille, séries de fautes, parts récentes. */
  private track(before: Map<number, { age: number; life: number; hunger: number }>): void {
    const s = this.sim.state;
    const now = new Set(s.villagers.map((v) => v.id));
    const spy = this.p.seasonsPerYear;
    for (const [id, b] of before) {
      if (now.has(id) || id === this.playerId) continue;
      const known = id === this.parentId || this.wasChild(id);
      if (!known) continue;
      const age = Math.floor((b.age + 1) / spy);
      const cause = (b.age + 1) / spy >= b.life ? '' : ', faute de nourriture';
      const who = id === this.parentId ? `${villagerName(id)}, ton parent,` : `${villagerName(id)}, ton enfant,`;
      this.event(`${who} meurt à ${age} ans${cause}.`);
      this.knownChildren.delete(id);
    }
    for (const v of s.villagers) {
      if (!before.has(v.id) && v.parentId === this.playerId) {
        this.knownChildren.add(v.id);
        this.event(`Naissance de ${villagerName(v.id)}, ton enfant, quand tu avais ${Math.floor(this.ageYears)} ans.`);
      }
    }

    // Mêmes critères que les sanctions du moteur : au grenier, celui qui paie nettement moins que le dû, qu'il ait pu
    // payer ou non (une saison sans dû ne compte ni pour ni contre) ; au lac, une modération nettement sous la moyenne
    // de ceux qui pêchent. Le chef ne verse rien : sa série s'arrête.
    const actors = s.villagers.filter((v) => v.last.actor);
    const avgRestraint = mean(actors.map((v) => v.last.restraint));
    for (const v of this.adults()) {
      if (!v.last.actor) {
        this.shareStreak.set(v.id, 0);
        this.lakeStreak.set(v.id, 0);
        continue;
      }
      if (v.last.owed > 0) {
        const short = 1 - v.last.paid / v.last.owed > this.p.sanctionGap;
        this.shareStreak.set(v.id, short ? (this.shareStreak.get(v.id) ?? 0) + 1 : 0);
      }
      const list = this.recentShares.get(v.id) ?? [];
      list.push(v.last.deposited);
      if (list.length > spy) list.shift();
      this.recentShares.set(v.id, list);
      this.lakeStreak.set(v.id, v.last.restraint < avgRestraint - this.p.sanctionGap ? (this.lakeStreak.get(v.id) ?? 0) + 1 : 0);
    }
    for (const id of this.recentShares.keys()) if (!now.has(id)) this.recentShares.delete(id);
  }

  /** Des gens venus d'ailleurs se sont installés : un récit pendant un chapitre, une ligne de la décennie sinon. */
  private newcomers(before: Map<number, unknown>): void {
    if (!this.sim.state.history.at(-1)?.arrivals) return;
    const names = this.sim.state.villagers.filter((v) => !before.has(v.id) && v.parentId === null).map((v) => villagerName(v.id));
    if (names.length === 0) return;
    const age = Math.floor(this.ageYears);
    if (this.phase !== 'chapter') {
      this.event(`Quand tu avais ${age} ans, ${names.length} personnes venues d’ailleurs se sont installées au village : ${names.join(', ')}.`);
      return;
    }
    this.push({
      id: 'arrivals',
      title: 'Des nouveaux venus',
      lines: [
        `${names.length} personnes venues d’ailleurs s’installent au bout du village : ${names.join(', ')}.`,
        `Leurs maisons prolongent la rive. Comme tout le monde, elles pêcheront au lac, porteront le dû au grenier, et le grenier les secourra s’il leur manque de quoi manger. Le village compte maintenant ${this.sim.state.villagers.length} habitants.`,
      ],
      choices: [],
    });
  }

  /** Un nouveau chef : le joueur décide (moment grave), sinon on raconte qui et quelles règles. */
  private chiefNews(): void {
    const e = this.sim.state.chiefEvent;
    if (!e) return;
    if (e.chiefId === this.playerId) {
      this.chosenChief = true;
      // La première fois que la place lui revient : le point de reprise de la chefferie (fiche 0032). Le geste en
      // cours en fait partie : refait, il s'arrête au même endroit, sur les cartes du chef.
      if (!this.checkpoint) this.checkpoint = { inputs: structuredClone(this.inputs), ageYears: Math.floor(this.ageYears) };
      return;
    }
    const age = Math.floor(this.ageYears);
    const who = this.byId(e.chiefId);
    const name = who ? this.relation(who) : villagerName(e.chiefId);
    const rules = e.rules ? `${dueText(e.rules.due)}, et ${rulesText(e.rules.granary, e.rules.lake)}` : '';
    const how = e.path === 'heir' ? chiefPathText(e.path, 1) : `par tirage au sort ${chiefPathText(e.path, this.p.chiefCandidates)}`;
    const text =
      `${name} devient chef, ${how}${this.chiefTermText('il')}. ` +
      `Le grenier nourrit le foyer du chef en premier ; quand il ne suffit pas, le chef pêche ce qui manque. Désormais, ${rules}.`;
    if (this.phase === 'chapter') this.push({ id: 'chief', title: 'Un nouveau chef', lines: [text], choices: [] });
    else this.event(`Quand tu avais ${age} ans, ${text}`);
  }

  /**
   * Ce que dure la place du chef en place, en fin de phrase : un mandat, l'intérim jusqu'à la majorité de l'héritier,
   * ou la coutume qui la passe aux enfants (fiche 0032). Rien pour un chef qui vient de succéder à son parent.
   */
  private chiefTermText(subject: 'il' | 'tu'): string {
    const s = this.sim.state;
    const c = s.chief;
    if (!c || c.path === 'heir') return '';
    if (c.awaitedHeirId != null) return `, pour assurer l’intérim jusqu’à ce que ${villagerName(c.awaitedHeirId)} soit adulte`;
    if (!Number.isFinite(c.until)) {
      const whose = subject === 'tu' ? 'ta place passera à tes enfants' : 'sa place passera à ses enfants';
      return `, et, selon la coutume du village, ${whose}`;
    }
    return `, pour ${Math.round((c.until - s.season) / this.p.seasonsPerYear)} ans`;
  }

  /** Le chef actuel et la fin de son mandat, pour l'affichage. */
  get chief(): { name: string; isPlayer: boolean; untilAge: number | null } | null {
    const c = this.sim.state.chief;
    if (!c) return null;
    const v = this.player;
    const untilAge =
      v && Number.isFinite(c.until) ? Math.floor((v.ageSeasons + (c.until - this.sim.state.season)) / this.p.seasonsPerYear) : null;
    return { name: villagerName(c.id), isPlayer: c.id === this.playerId, untilAge };
  }

  /** Le joueur chef change les règles du village : les sanctions autorisées et le dû. */
  setRules(granary: boolean, lake: boolean, due: number): void {
    this.gesture({ kind: 'rules', granary, lake, due }, () => this.applyRules(granary, lake, due));
  }

  private applyRules(granary: boolean, lake: boolean, due: number): void {
    const s = this.sim.state;
    const before = { granary: this.p.sanctionsEnabled, lake: this.p.lakeSanctionsEnabled, due: s.due };
    if (!this.sim.act({ kind: 'rules', granary, lake, due })) return;
    const age = Math.floor(this.ageYears);
    if (s.due !== before.due) this.note('choice', `À ${age} ans, en chef, tu décides que ${dueText(s.due)}.`);
    if (granary !== before.granary || lake !== before.lake) this.note('choice', `À ${age} ans, en chef, tu décides que ${rulesText(granary, lake)}.`);
  }

  private readonly knownChildren = new Set<number>();
  private wasChild(id: number): boolean {
    return this.knownChildren.has(id);
  }

  /** Un événement de la vie : dit sur le moment pendant un chapitre, gardé pour l'ouverture du suivant sinon. */
  private event(text: string): void {
    if (this.phase === 'chapter') this.note('story', text);
    else this.decade.push(text);
  }

  private seasonText(v: Villager): string {
    const s = this.sim.state;
    const m = s.history.at(-1);
    const season = SEASON_NAMES[(s.season - 1) % SEASON_NAMES.length];
    // L'âge pendant la saison écoulée (on vieillit à sa fin).
    const head = `${season}, ${Math.floor((v.ageSeasons - 1) / this.p.seasonsPerYear)} ans.`;
    const parts: string[] = [head];
    if (m?.winter) parts.push('L’hiver : on prend moins de poisson.');
    if (m?.leanYear) parts.push('Mauvaise année : le poisson se fait rare.');
    const l = v.last;
    const kids = this.children().filter((c) => !isAdult(c, this.p)).length;
    const meal = `${fmt(this.p.consumption)}${kids > 0 ? `, et ${fmt(kids * this.p.childConsumption)} pour ${plural(kids, 'enfant')}` : ''}`;
    if (!isAdult(v, this.p)) {
      const parent = this.byId(this.parentId);
      if (parent && isAdult(parent, this.p)) parts.push(`${villagerName(parent.id)}, ton parent, ${this.didText(parent)}.`);
    } else if (!l.actor) {
      parts.push(
        l.chiefTake > 0
          ? `Tu es chef : tu ne pêches pas. Le grenier a nourri ton foyer (${meal}) : ${fmt(l.chiefTake)}.`
          : `Tu es chef : tu ne pêches pas. Le grenier était vide ; ton foyer (${meal}) a mangé sur ta réserve.`,
      );
    } else {
      const need = this.need(v);
      parts.push(
        (l.surplus > 0
          ? `Tu as pêché ${fmt(l.caught)} ; ton foyer en mange ${fmt(need)}, il en reste ${fmt(l.surplus)}. `
          : `Tu as pêché ${fmt(l.caught)} ; ton foyer en mange ${fmt(need)}, il ne reste rien de ta pêche. `) +
          `Au grenier : ${fmt(l.paid)} pour un dû de ${fmt(l.owed)}${l.gift > 0 ? `, et ${fmt(l.gift)} de plus` : ''}.`,
      );
      if (l.relief > 0) parts.push(`Il te manquait de quoi manger : le grenier t’a secouru de ${fmt(l.relief)}.`);
    }
    if (l.hungry) parts.push('Le grenier n’avait pas assez pour tous : tu as eu faim.');
    parts.push(`Ta réserve : ${fmt(v.wealth)}. Le grenier : ${fmt(Math.round(s.granary))}.`);
    const ns = this.neighbors().filter((n) => isAdult(n, this.p));
    if (ns.length > 0 && isAdult(v, this.p)) parts.push(`Tes voisins : ${ns.map((n) => `${villagerName(n.id)} (${this.didText(n)})`).join(' ; ')}.`);
    const fines = l.sanctionsReceived + l.lakeSanctionsReceived;
    if (fines > 0) parts.push(`Tu as reçu ${plural(fines, 'amende')} : ${fmt(fines * this.p.sanctionFine)} de perdu.`);
    return parts.join(' ');
  }

  private sanctionOutcomes(): void {
    for (const o of this.sim.state.playerSanctions) {
      const name = villagerName(o.targetId);
      const what = o.domain === 'granary' ? 'porté assez au grenier' : 'retenu sa pêche';
      this.note(
        'story',
        o.applied
          ? `Tu as sanctionné ${name}, qui perd ${fmt(this.p.sanctionFine)} ; ça t’a coûté ${fmt(this.p.sanctionCost)}.`
          : `${name} a ${what} assez cette saison, ou avait déjà reçu toutes ses amendes : ta sanction n’a pas eu lieu.`,
      );
    }
  }

  // --- Chapitres ---

  private endChapter(): void {
    this.snapshot = this.snapshotNow();
    this.decade = [];
    if (this.chapter + 1 >= PACING.chapterAges.length) {
      // Après le dernier chapitre, le temps file jusqu'à la mort.
      this.phase = 'between';
      this.note('chapter', `Fin du dernier chapitre. Le temps passe jusqu’à la fin de ta vie.`);
      return;
    }
    this.phase = 'between';
    this.note('chapter', `Fin du chapitre. Les années passent jusqu’à tes ${PACING.chapterAges[this.chapter + 1]} ans.`);
  }

  /** Passe le temps après le dernier chapitre. */
  fastForwardToEnd(): void {
    this.gesture({ kind: 'forwardToEnd' }, () => this.toEnd());
  }

  private toEnd(): void {
    if (this.phase !== 'between' || this.moments.length > 0 || this.chapter + 1 < PACING.chapterAges.length) return;
    while (this.phase === 'between' && this.moments.length === 0) {
      this.advance();
      if (this.phase === 'between') this.cardMoments();
    }
  }

  get isLastChapter(): boolean {
    return this.chapter + 1 >= PACING.chapterAges.length;
  }

  private snapshotNow(): Snapshot {
    const s = this.sim.state;
    // Les parts se comparent sur la dernière année.
    const year = s.history.slice(-this.p.seasonsPerYear);
    return {
      ageYears: Math.floor(this.ageYears),
      wealth: this.player?.wealth ?? 0,
      population: s.villagers.length,
      lake: this.lake(),
      granary: s.granary,
      due: s.due,
      meanShare: shareOver(year),
      shares: new Map([...this.recentShares].map(([id, list]) => [id, mean(list)])),
    };
  }

  private startChapter(index: number): void {
    this.chapter = index;
    this.phase = 'chapter';
    const age = PACING.chapterAges[index]!;
    this.note('chapter', `Chapitre ${index + 1} : ${age} ans.`);
    const then = this.snapshot;
    const now = this.snapshotNow();
    if (!then) return;

    // Après l'enfance (fiche 0032), on ne compare pas avec ce que le joueur était trop jeune pour voir.
    const childhood = index === 0;
    const lines = [...this.decade];
    if (!childhood || now.wealth !== then.wealth) lines.push(`Ta réserve est passée de ${fmt(then.wealth)} à ${fmt(now.wealth)}.`);
    lines.push(`Le village compte ${now.population} habitants ; il en avait ${then.population}.`);
    lines.push(`Le lac est à ${pct(now.lake)} ; il était à ${pct(then.lake)}.`);
    lines.push(`Le grenier garde ${fmt(Math.round(now.granary))} poissons ; il en gardait ${fmt(Math.round(then.granary))}.`);
    if (now.due !== then.due) lines.push(`Le dû est passé de ${plural(then.due, 'poisson')} à ${plural(now.due, 'poisson')} par foyer.`);
    this.decade = [];
    this.push({ id: 'decade', title: childhood ? `${age} ans : ton enfance a passé` : `${age} ans : dix ans ont passé`, lines, choices: [] });

    const around: string[] = [];
    for (const n of this.neighbors(Math.max(this.p.observedNeighbors, 4)).filter((v) => isAdult(v, this.p))) {
      const share = now.shares.get(n.id);
      if (share === undefined) continue;
      const before = childhood ? undefined : then.shares.get(n.id);
      if (childhood) {
        around.push(`${this.relation(n)} : « Je porte au grenier ${fmt(share)} poissons par saison. »`);
      } else if (before !== undefined) {
        around.push(
          `${this.relation(n)} : « Je porte au grenier ${fmt(share)} poissons par saison. J’en portais ${fmt(before)} quand tu avais ${then.ageYears} ans. »`,
        );
      } else {
        const parent = this.byId(n.parentId);
        const origin = parent ? `, enfant de ${villagerName(parent.id)},` : '';
        around.push(`${villagerName(n.id)}${origin} vit maintenant près de chez toi : « Je porte au grenier ${fmt(share)} poissons par saison. »`);
      }
    }
    if (childhood && now.meanShare !== null) {
      around.push(`Au village, on paie en moyenne ${pct(now.meanShare)} du dû.`);
    } else if (now.meanShare !== null && then.meanShare !== null) {
      around.push(
        `Au village, on paie en moyenne ${pct(now.meanShare)} du dû ; c’était ${pct(then.meanShare)} quand tu avais ${then.ageYears} ans.`,
      );
    } else if (now.meanShare === null) {
      around.push('Au village, il n’y a pas eu de dû cette année.');
    }
    this.push({ id: 'around', title: childhood ? 'Autour de toi' : 'Ce qui a changé autour de toi', lines: around, choices: [] });

    if (index >= 3) {
      const grown = this.children().filter((c) => isAdult(c, this.p)).slice(0, 3);
      if (grown.length > 0) {
        const lines2 = grown.map((c) => {
          const ns = this.sim.neighbors(c.id, 2).filter((n) => isAdult(n, this.p));
          const near = ns.map((n) => this.recentShares.get(n.id)).filter((x): x is number[] => !!x && x.length > 0);
          const range = near.length > 0 ? ` Autour de moi, on en porte ${near.map((x) => fmt(mean(x))).join(' et ')}.` : '';
          const own = this.recentShares.get(c.id);
          const mine = own && own.length > 0 ? `Je porte au grenier ${fmt(mean(own))} poissons par saison.` : 'Je n’ai pas pêché cette année.';
          return `${villagerName(c.id)} : « ${mine}${range} »`;
        });
        this.push({ id: 'children', title: 'Tes enfants adultes', lines: lines2, choices: [] });
      }
    }
  }

  private die(): void {
    this.phase = 'dead';
    const kids = this.children();
    const lines = [`Ta vie s’arrête à ${this.deathAge} ans${this.starved ? ', faute de nourriture' : ''}.`];
    lines.push(
      kids.length > 0
        ? `Ta réserve, ${fmt(this.deathWealth)}, est partagée entre tes ${plural(kids.length, 'enfant')} en vie.`
        : `Ta réserve, ${fmt(this.deathWealth)}, est perdue : tu n’as pas d’enfant en vie.`,
    );
    lines.push(`Ta lignée compte ${plural(this.sim.state.villagers.filter((v) => v.isPlayer).length, 'descendant')} en vie.`);
    if (this.decade.length > 0) lines.unshift(...this.decade);
    this.decade = [];
    this.note('death', lines.join(' '));
    this.push({ id: 'death', title: 'La fin', lines, choices: [] });
  }

  // --- Moments ---

  private push(m: Moment): void {
    this.moments.push(m);
    this.lastShown.set(m.id, this.sim.state.season);
    // Les récits restent dans le journal de la vie ; pour un moment à choix, c'est le choix qui y reste.
    if (m.choices.length === 0 && m.id !== 'death') this.note('story', [m.speaker, ...m.lines].filter(Boolean).join(' '));
  }

  private ready(id: string, cooldown: number): boolean {
    const last = this.lastShown.get(id);
    return last === undefined || this.sim.state.season - last >= cooldown;
  }

  private queueArrival(): void {
    const p = this.p;
    const parent = this.byId(this.parentId);
    const name = parent ? villagerName(parent.id) : 'personne';
    const own =
      p.playerStartAge < p.adultAge
        ? `À ${p.adultAge} ans, tu pêcheras toi-même. D’ici là, ${name} te nourrit.`
        : 'Dès cette saison, tu pêches toi-même. Ta réserve est vide.';
    const chief = p.chiefEnabled ? ' Le grenier nourrit le chef, avant les autres ; quand il ne suffit pas, le chef pêche ce qui manque.' : '';
    const n = this.sim.state.villagers.length;
    const born = this.bornChild;
    const lines = [
      born
        ? `Tu nais chez ${name}, ton parent, dans un village de ${n} habitants, au bord d’un lac.`
        : `Tu as ${p.playerStartAge} ans. Tu vis chez ${name}, ton parent, dans un village de ${n} habitants, au bord d’un lac.`,
    ];
    // Le parent du joueur n'est chef dès la naissance que si la place passe aux enfants (fiche 0032).
    if (parent && this.sim.state.chief?.id === parent.id && p.hereditaryChief)
      lines.push(`${name} est le chef du village. Selon la coutume, la place passe à ses enfants : elle te reviendra quand tu auras ${p.chiefHandoverAge} ans, ou plus tôt si ${name} meurt avant.`);
    lines.push(
      `Chaque saison, les adultes pêchent depuis leur cabane, nourrissent leur foyer, et portent au grenier commun le dû, un nombre de poissons fixé par le chef, parfois un peu plus. Le grenier garde ce qu’on y porte ; il nourrit ceux à qui il manque de quoi manger, et ne rend rien d’autre.${chief} Aujourd’hui, ${dueText(this.sim.state.due)}.`,
      own,
    );
    if (born) lines.push(`Ton enfance va passer d’un trait. Le premier chapitre commence à tes ${PACING.chapterAges[0]} ans.`);
    this.push({ id: 'arrival', title: born ? 'Ta naissance' : `${p.playerStartAge} ans`, lines, choices: [] });
  }

  /** La première pêche et le premier dépôt, juste avant la première saison adulte. */
  private beforeFirstFishing(): boolean {
    const v = this.player;
    const p = this.p;
    if (this.askedFirstFishing || !v || v.ageSeasons < p.adultAge * p.seasonsPerYear) return false;
    this.askedFirstFishing = true;
    const parent = this.byId(this.parentId);
    const around = this.neighbors(6).filter((n) => isAdult(n, p) && n.last.actor);
    const fisher = parent && isAdult(parent, p) && parent.last.actor ? parent : around[0];
    const winter = p.winterSeverity > 0 ? ` En hiver, chacun prend ${pct(p.winterSeverity)} de moins.` : '';
    this.push({
      id: 'first-fishing',
      title: `${p.adultAge} ans : ta première pêche`,
      speaker: fisher ? this.relation(fisher) : undefined,
      lines: [
        fisher
          ? `« J’ai pêché ${fmt(fisher.last.caught)} cette saison. Mon foyer en mange ${fmt(this.need(fisher))}. Le lac est à ${pct(this.lake())}. »`
          : `Le lac est à ${pct(this.lake())} de ce qu’il peut porter.`,
        `On pêche d’abord de quoi nourrir son foyer ; au-delà, chacun choisit. Plus on est nombreux à pêcher beaucoup, plus le lac se vide ; il se repeuple d’autant mieux qu’il reste du poisson.${winter}`,
        `Tu manges ${fmt(p.consumption)} par saison. Comment vas-tu pêcher ?`,
      ].filter(Boolean),
      choices: RESTRAINT_STANCES.map((st) => ({ label: `Pêcher ${st.label}`, run: () => this.setConduct({ restraint: st.value }) })),
    });
    const giver = [fisher, ...around].find((n) => n && n.last.actor);
    const given = around.map((n) => n.last.deposited);
    const range = given.length > 1 ? ` Les voisins, entre ${fmt(Math.min(...given))} et ${fmt(Math.max(...given))}.` : '';
    this.push({
      id: 'first-deposit',
      title: 'Le grenier',
      speaker: giver ? this.relation(giver) : undefined,
      lines: [
        giver
          ? `« Cette saison, il me restait ${fmt(giver.last.surplus)} une fois mon foyer nourri. J’ai porté ${fmt(giver.last.deposited)} au grenier, pour un dû de ${fmt(giver.last.owed)}.${range} »`
          : '',
        `Chaque foyer doit porter au grenier le dû, sur ce qui reste une fois le foyer nourri, puis sur sa réserve ; on peut donner un peu plus, sur ce qui reste de sa pêche. Aujourd’hui, ${dueText(this.sim.state.due)}. Le grenier garde ${fmt(Math.round(this.sim.state.granary))} poissons.`,
        'Que vas-tu porter au grenier ?',
      ].filter(Boolean),
      choices: SHARE_STANCES.map((st) => ({ label: `Porter ${st.label}`, run: () => this.setConduct({ share: st.share, gift: st.gift }) })),
    });
    return true;
  }

  /** Moments graves : ils arrêtent le temps, pendant un chapitre comme entre deux. */
  private cardMoments(): boolean {
    const v = this.player;
    if (!v || !isAdult(v, this.p)) return false;
    const p = this.p;
    const c = PACING.cooldown;
    const kids = this.children().filter((k) => !isAdult(k, p)).length;

    if (this.chosenChief) {
      this.chosenChief = false;
      const chief = this.sim.state.chief!;
      const st = this.sim.state;
      this.push({
        id: 'chief-player',
        title: chief.path === 'heir' ? 'La place de ton parent' : 'Le village te choisit comme chef',
        lines: [
          chief.path === 'heir'
            ? `Tu deviens chef à la suite de ton parent, selon la coutume du village. Ta place passera à l’aîné de tes enfants, ou à celui que tu désigneras, quand il aura ${p.chiefHandoverAge} ans.`
            : `Le sort te désigne ${chiefPathText(chief.path, p.chiefCandidates)}. Tu deviens chef${this.chiefTermText('tu')}.`,
          `Tant que tu es chef, tu ne pêches pas et tu ne portes rien au grenier : le grenier nourrit ton foyer, avant de secourir les autres. S’il est vide, tu manges sur ta réserve. Il garde aujourd’hui ${fmt(Math.round(st.granary))} poissons.`,
          `Tu fixes le dû : le nombre de poissons que chaque foyer doit porter au grenier à chaque saison, de 0 à ${p.dueAmountMax}. Un adulte en mange ${fmt(p.consumption)} par saison. Il se paie sur ce qui reste une fois le foyer nourri, puis sur la réserve, même quand la pêche est mauvaise. Sans sanctions, rien n’oblige à le payer en entier. Aujourd’hui, ${dueText(st.due)}.`,
        ],
        choices: dueChoices(p.dueAmountMax).map((due) => ({
          label: due > 0 ? `Le dû : ${plural(due, 'poisson')}` : 'Pas de dû',
          run: () => this.setRules(this.p.sanctionsEnabled, this.p.lakeSanctionsEnabled, due),
        })),
      });
      this.push({
        id: 'chief-sanctions',
        title: 'Les sanctions',
        lines: [
          `Tu décides aussi quelles sanctions sont autorisées. Une sanction coûte ${fmt(p.sanctionCost)} à qui la donne et fait perdre ${fmt(p.sanctionFine)} à qui la reçoit. Au grenier, elle vise qui porte nettement moins que le dû, qu’il ait pu payer ou non ; au lac, qui se modère nettement moins que les autres. Aujourd’hui, ${rulesText(p.sanctionsEnabled, p.lakeSanctionsEnabled)}.`,
          'Ce que tu décides restera jusqu’au chef suivant, qui décidera à son tour. Tu peux changer d’avis tant que tu es chef, depuis le panneau des règles.',
        ],
        choices: (
          [
            ['Autoriser les sanctions au grenier et au lac', true, true],
            ['Seulement au grenier', true, false],
            ['Seulement au lac', false, true],
            ['Aucune sanction', false, false],
          ] as const
        ).map(([label, granary, lake]) => ({ label, run: () => this.setRules(granary, lake, this.sim.state.due) })),
      });
      return true;
    }

    if (this.leanYearStarted) {
      this.leanYearStarted = false;
      const witness = this.neighbors().find((n) => isAdult(n, p) && n.last.actor);
      const lines = [
        witness ? `« Le poisson se fait rare. J’ai pêché ${fmt(witness.last.caught)} cette saison ; mon foyer en mange ${fmt(this.need(witness))}. »` : '',
        `Pendant une mauvaise année, chacun prend ${pct(p.leanYearSeverity)} de moins, pendant ${plural(p.leanYearSeasons, 'saison')}. Le grenier garde ${fmt(Math.round(this.sim.state.granary))} poissons pour ceux à qui il manquera de quoi manger.`,
      ];
      if (v.last.actor) {
        lines.push(`Tu as pêché ${fmt(v.last.caught)} ; ton foyer en mange ${fmt(this.need(v))}. Ta réserve : ${fmt(v.wealth)}.`);
        lines.push(`Tu portes au grenier ${this.conductText('share')} et tu pêches ${this.conductText('restraint')}.`);
      }
      this.push({
        id: 'lean-year',
        title: 'Une mauvaise année',
        speaker: witness ? this.relation(witness) : undefined,
        lines: lines.filter(Boolean),
        // On ne propose pas ce que le joueur fait déjà ; le chef, qui ne pêche pas, n'a rien à changer ici.
        choices: v.last.actor
          ? [
              { label: 'Ne rien porter au grenier', change: { share: 0, gift: 0 } },
              { label: 'Pêcher tout ce que je peux', change: { restraint: 0 } },
              { label: 'Porter le dû et un peu plus', change: { share: 1, gift: 1 } },
            ]
              .filter(({ change }) => Object.entries(change).some(([k, val]) => this.conduct?.[k as 'share' | 'gift' | 'restraint'] !== val))
              .map(({ label, change }) => ({ label, run: () => this.setConduct(change) }))
              .concat([{ label: 'Ne rien changer', run: () => undefined }])
          : [],
      });
      return true;
    }

    if (v.hungerSeasons > 0 && this.ready('hunger', c.hunger)) {
      const isChief = !v.last.actor;
      this.push({
        id: 'hunger',
        title: 'Tu as faim',
        lines: [
          `Il te reste ${fmt(v.wealth)}. Tu manges ${fmt(p.consumption)} par saison${kids > 0 ? `, et tes enfants ${fmt(kids * p.childConsumption)}` : ''}.`,
          `Le grenier, qui garde ${fmt(Math.round(this.sim.state.granary))} poissons, n’a pas pu donner à tous ce qui leur manquait.`,
          `Tu as eu faim ${plural(v.hungerSeasons, 'saison')} de suite. Après ${p.starvationSeasons} saisons de faim d’affilée, on meurt.`,
          isChief
            ? `Tu es chef : tu ne pêches pas, le grenier te nourrit tant qu’il a de quoi. Aujourd’hui, ${dueText(this.sim.state.due)} ; tu peux le changer depuis le panneau des règles.`
            : `Tu portes au grenier ${this.conductText('share')} et tu pêches ${this.conductText('restraint')}.`,
        ],
        choices: isChief
          ? []
          : [
              { label: 'Ne rien porter au grenier', run: () => this.setConduct({ share: 0, gift: 0 }) },
              { label: 'Pêcher tout ce que je peux', run: () => this.setConduct({ restraint: 0 }) },
              { label: 'Ne rien changer', run: () => undefined },
            ],
      });
      return true;
    }

    const fines = v.last.sanctionsReceived + v.last.lakeSanctionsReceived;
    if (fines > 0 && this.ready('sanctioned', c.sanctioned)) {
      const punisher = this.byId(v.last.punishedBy[0] ?? null);
      const granary = v.last.sanctionsReceived > 0;
      const actors = this.sim.state.villagers.filter((a) => a.last.actor);
      const what = granary
        ? `Tu as porté au grenier ${fmt(v.last.paid)}, pour un dû de ${fmt(v.last.owed)}.`
        : `Tu as pêché bien plus que les autres : ta modération est de ${pct(v.last.restraint)}, celle des autres de ${pct(mean(actors.map((a) => a.last.restraint)))} en moyenne.`;
      this.push({
        id: 'sanctioned',
        title: 'Une sanction',
        speaker: punisher ? this.relation(punisher) : undefined,
        lines: [
          `« ${what} Je t’ai fait perdre ${fmt(p.sanctionFine)}, ça m’a coûté ${fmt(p.sanctionCost)}. »`,
          `Cette saison, tu as reçu ${plural(fines, 'amende')} : ${fmt(fines * p.sanctionFine)} de perdu.`,
        ],
        choices: [
          {
            label: granary ? 'Porter au grenier comme mes voisins' : 'Pêcher comme mes voisins',
            run: () => this.setConduct(granary ? { share: 'neighbors' } : { restraint: 'neighbors' }),
          },
          { label: 'Ne rien changer', run: () => undefined },
        ],
      });
      return true;
    }

    const age = v.ageSeasons / p.seasonsPerYear;
    const fertile = age >= p.fertileAgeMin && age <= p.fertileAgeMax;
    if (fertile && !this.conduct?.children && this.childAnswer !== 'never' && this.ready('child-offer', c.childOffer)) {
      this.push({
        id: 'child-offer',
        title: 'Tu pourrais avoir un enfant',
        lines: [
          `Un enfant est une bouche à nourrir : ${fmt(p.childConsumption)} par saison jusqu’à ses ${p.adultAge} ans. Il mange sur ta prise avant que tu portes quoi que ce soit au grenier, puis sur ta réserve, puis sur le secours du grenier s’il le faut.`,
          `Ta réserve : ${fmt(v.wealth)}. Tu manges ${fmt(p.consumption)} par saison${kids > 0 ? `, et tes enfants ${fmt(kids * p.childConsumption)}` : ''}.`,
          `Si tu en veux, il en viendra peut-être un chaque année (une chance sur ${Math.round(1 / Math.max(p.birthProbability, 1e-9))}), tant que tu as moins de ${p.fertileAgeMax} ans.`,
        ],
        choices: [
          { label: 'Je veux des enfants', run: () => this.setConduct({ children: true }) },
          { label: 'Pas maintenant', run: () => this.note('choice', `À ${Math.floor(age)} ans, tu remets les enfants à plus tard.`) },
          {
            label: 'Jamais',
            run: () => {
              this.childAnswer = 'never';
              this.note('choice', `À ${Math.floor(age)} ans, tu décides de ne pas avoir d’enfant.`);
            },
          },
        ],
      });
      return true;
    }
    return false;
  }

  private conductText(which: 'share' | 'restraint'): string {
    const c = this.conduct;
    if (!c) return '';
    return toYou(which === 'share' ? granaryLabel(c) : stanceLabel(RESTRAINT_STANCES, c.restraint));
  }

  /** Après une saison de chapitre : un moment grave d'abord, sinon au plus un moment lié à ce que le joueur voit. */
  private chapterMoments(): void {
    if (this.cardMoments()) return;
    const v = this.player;
    if (!v || !isAdult(v, this.p)) return;
    const p = this.p;
    const c = PACING.cooldown;
    const adults = this.adults();
    const ns = this.neighbors().filter((n) => isAdult(n, p));
    const witness = (exclude: Villager) => {
      const parent = this.byId(this.parentId);
      if (parent && parent.id !== exclude.id && isAdult(parent, p)) return parent;
      return ns.find((n) => n.id !== exclude.id);
    };

    // Un voisin porte au grenier moins que le dû, ou pêche nettement plus que les autres. Le joueur chef ne verse rien, mais
    // peut sanctionner comme tout adulte.
    if (this.ready('cheater', c.cheater)) {
      const actors = adults.filter((a) => a.last.actor);
      const avgRestraint = mean(actors.map((a) => a.last.restraint));
      const granaryCheat = ns.find((n) => (this.shareStreak.get(n.id) ?? 0) >= PACING.cheaterStreak);
      const lakeCheat = ns.find((n) => (this.lakeStreak.get(n.id) ?? 0) >= PACING.cheaterStreak);
      const cheat = granaryCheat ?? lakeCheat;
      if (cheat) {
        const granary = cheat === granaryCheat;
        const w = witness(cheat);
        const name = villagerName(cheat.id);
        // « Moi aussi » n'est proposé que si le joueur n'en est pas déjà là.
        const choices: Choice[] = [];
        if (granary && v.last.actor && this.conduct?.share !== 0) {
          choices.push({ label: 'Ne rien porter au grenier moi aussi', run: () => this.setConduct({ share: 0, gift: 0 }) });
        }
        if (!granary && v.last.actor && this.conduct?.restraint !== 0) {
          choices.push({ label: 'Pêcher tout ce que je peux moi aussi', run: () => this.setConduct({ restraint: 0 }) });
        }
        choices.push({ label: 'Ne rien changer', run: () => undefined });
        const allowed = granary ? p.sanctionsEnabled : p.lakeSanctionsEnabled;
        if (allowed) {
          choices.push({
            label: `Sanctionner ${name} (ça te coûte ${fmt(p.sanctionCost)}, ${name} perd ${fmt(p.sanctionFine)})`,
            run: () => {
              if (this.sim.act({ kind: 'sanction', targetId: cheat.id, domain: granary ? 'granary' : 'lake' })) {
                this.note('choice', `À ${Math.floor(this.ageYears)} ans, tu décides de sanctionner ${name} à la saison suivante.`);
              }
            },
          });
        }
        const line = granary
          ? `« ${name} paie moins que le dû depuis plusieurs saisons : ${fmt(cheat.last.paid)} cette saison, quand le dû est de ${fmt(cheat.last.owed)}. »`
          : `« ${name} pêche bien plus que les autres depuis plusieurs saisons : ${fmt(cheat.last.caught)} cette saison. Sa modération est de ${pct(cheat.last.restraint)}, celle des autres de ${pct(avgRestraint)} en moyenne. »`;
        this.push({
          id: 'cheater',
          title: granary ? `${name} porte peu au grenier` : `${name} pêche beaucoup`,
          speaker: w ? this.relation(w) : undefined,
          lines: [line, allowed ? '' : 'Au village, les sanctions ne sont pas d’usage.'].filter(Boolean),
          choices,
        });
        return;
      }
    }

    // Un voisin a faim : le grenier n'a pas suffi.
    const hungry = ns.find((n) => n.hungerSeasons > 0);
    if (hungry && this.ready('hungry-neighbor', c.hungryNeighbor)) {
      const m = this.sim.state.history.at(-1);
      const choices: Choice[] = [];
      if (v.last.actor && !(this.conduct?.share === 1 && this.conduct.gift === 1))
        choices.push({ label: 'Porter le dû et un peu plus', run: () => this.setConduct({ share: 1, gift: 1 }) });
      if (choices.length > 0) choices.push({ label: 'Ne rien changer', run: () => undefined });
      this.push({
        id: 'hungry-neighbor',
        title: `${villagerName(hungry.id)} a faim`,
        speaker: this.relation(hungry),
        lines: [
          `« Je n’ai plus rien depuis ${plural(hungry.hungerSeasons, 'saison')}. »`,
          `Le grenier nourrit d’abord le chef, puis ceux à qui il manque de quoi manger ; quand il ne suffit pas pour tous, il partage ce qu’il a au prorata de ce qui manque à chacun. ` +
            `Cette saison, il a donné ${fmt(Math.round(m?.relief ?? 0))} poissons, et il manquait encore ${fmt(Math.round(m?.reliefUncovered ?? 0))} à ceux qui avaient faim. Il en garde ${fmt(Math.round(this.sim.state.granary))}.`,
          'Ce qu’on y porte aujourd’hui servira au secours des saisons qui viennent, à qui en manquera.',
        ],
        choices,
      });
      return;
    }

    // Le lac baisse (une fois par chapitre).
    const lake = this.lake();
    const lid = `lake-${this.chapter}`;
    if (lake < 0.5 && !this.lastShown.has(lid) && v.last.actor) {
      const fisher = ns.find((n) => n.last.actor);
      this.push({
        id: lid,
        title: 'Le lac baisse',
        speaker: fisher ? this.relation(fisher) : undefined,
        lines: [
          fisher ? `« J’ai pêché ${fmt(fisher.last.caught)} cette saison ; mon foyer en mange ${fmt(this.need(fisher))}. »` : '',
          `Le lac est à ${pct(lake)} de ce qu’il peut porter. Tu pêches ${this.conductText('restraint')}.`,
        ].filter(Boolean),
        choices: RESTRAINT_STANCES.map((st) => ({ label: `Pêcher ${st.label}`, run: () => this.setConduct({ restraint: st.value }) })),
      });
    }
  }
}
