/**
 * Une vie jouée à pied (fiches 0020, 0022, 0030, 0031 et 0032) : le moteur, le temps qui passe, les gestes du joueur
 * et ce que les villageois lui disent.
 *
 * Le temps ne saute jamais (fiche 0032, étape 5). Chaque saison passe, à un rythme qui dépend de l'âge du joueur : vite
 * dans l'enfance, un peu moins ensuite. Certaines saisons se vivent à pied : aux premières fois (les premières saisons
 * d'adulte, la première saison de chef) ou quand le joueur le demande. La journée du village s'y joue en entier, puis
 * la saison attend que le joueur aille dormir : il prend son temps. Ses gestes n'y sont possibles qu'à pied ; le reste
 * du temps, sa ligne de conduite s'applique. Tous les cinq ans, au printemps, un rendez-vous dit ce qui a changé.
 *
 * Au début de chaque saison, on sait déjà ce que
 * chacun va pêcher et porter au grenier : on rejoue la partie sur une copie (`replay`) et on calcule la saison
 * d'avance. Chaque tirage du moteur a sa clé et ne dépend pas de ce que décide le joueur (fiche 0033) ; la prévision est
 * donc exacte (testé), et la prise du joueur se lit lancer après lancer. Une seule exception, rare : quand le lac est
 * presque vide, le moteur réduit la prise de tous pour ne pas pêcher plus qu'il n'y a de poissons, et la prise des
 * autres dépend alors de celle du joueur. Le hasard du moteur n'est jamais touché. À la fin de la saison, le moteur
 * calcule la vraie saison avec la ligne de conduite du joueur.
 *
 * Les deux gestes (fiche 0031) :
 * - à sa cabane, le joueur pêche d'abord ce que mange son foyer, puis lance sa ligne de 0 à `maxCasts` fois en plus :
 *   sa modération vaut 1 − lancers ÷ `maxCasts` (le moteur pêche toujours le besoin d'abord) ;
 * - au grenier, il voit sa prise, ce que mange son foyer, ce qui reste et le dû, et choisit combien de poissons il
 *   porte : d'abord le dû, puis un don, au plus `giftShare` de ce qui reste de sa pêche, et toujours un poisson s'il
 *   en reste un (fiche 0035).
 * Chaque geste fixe sa ligne de conduite jusqu'au prochain changement. Le chef ne verse rien, et ne pêche que ce que le
 * grenier ne lui donnera pas (fiche 0042). Une saison vécue à pied sans aller pêcher, on ne pêche rien.
 *
 * Les cartes (un rendez-vous, un moment grave) arrêtent le temps jusqu'à la réponse du joueur.
 *
 * Chaque geste du joueur est inscrit (`WalkInput`) : lancers, poissons portés, réponse à une carte, ligne de
 * conduite, règles, sanction, saison vécue à pied, fin d'une saison. Jamais le temps passé à marcher, le chemin pris
 * ni la vitesse du temps : ils ne changent rien à la partie. Mêmes réglages et mêmes gestes refont donc la même vie, au bit près, cartes
 * comprises ; c'est ce qui permet de revenir à n'importe quel choix et de comparer les vies d'une graine (fiche 0034).
 *
 * Pas de Phaser ni de DOM ici. Les textes sont des clés de traduction : l'interface les traduit.
 */
import type { TextKey } from '../../i18n';
import {
  ENGINE_VERSION,
  Simulation,
  canonicalJson,
  fishingTarget,
  giftCap,
  reserveGap,
  hashText,
  isAdult,
  mean,
  replay,
  type Composition,
  type PlayerConduct,
  type SeasonMetrics,
  type SimConfig,
  type SimParams,
  type Villager,
} from '../../sim';
import { villagerName } from '../../vie/names';
import { LAKE_WINDOW, levelAt } from './choreography';
import { buildVillageMap, type VillageMap } from './villageMap';
import { ELDER_AGE, faceFor, speak, type Face, type Question } from './speech';
import { atGranary, hasFished, hasGiven, type Role } from './walkChoreo';

/**
 * Le rythme d'une vie jouée. Ces nombres ne touchent pas le moteur, mais ils décident quand le joueur peut agir
 * et changer d'avis : ils sont affichés dans le jeu (« Le rythme de la vie »).
 */
/** Coups de filet dans l'effort d'une saison : le filet de la cabane montre ce qu'en rapporte un (affichage seul). */
export const HAULS = 10;

export const LIFE_PACING = {
  /**
   * Durée d'une saison qui passe sans être vécue (fiche 0039) : la caméra montre tout le village, personne ne marche,
   * le lac, le grenier et les maisons changent saison après saison. En millisecondes.
   */
  passingSeasonMs: 1_500,
  /**
   * Durée de la journée du village dans une saison vécue à pied : chacun pêche, passe au grenier et rentre, sans aller
   * plus vite que le joueur. Ensuite, la saison attend que le joueur aille dormir. Provisoire, à remesurer en jouant.
   */
  walkDayMs: 60_000,
  /**
   * Les journées vécues de l'enfance, à la première saison de ces âges (fiche 0039) ; celle de `winterChildDay` tombe
   * l'hiver de cet âge, pour que l'enfance voie au moins une fois le lac gelé (fiche 0046).
   */
  childDays: [6, 10, 14],
  winterChildDay: 14,
  /** Les premières saisons d'adulte se vivent à pied : la première pêche, le premier passage au grenier. */
  firstAdultWalks: 2,
  /**
   * Ensuite, une invitation à vivre une journée au printemps tous les N ans (fiche 0044) : le temps ne ralentit plus de
   * lui-même, le joueur choisit.
   */
  adultDayYears: 3,
  /** Combien de temps, en millisecondes réelles, une invitation retient le temps qui passe avant de s'effacer. */
  invitationMs: 9_000,
  /** Un rendez-vous tous les N ans, au printemps, à partir de l'âge adulte. */
  rendezvousYears: 5,
  /**
   * Lancers possibles en plus de ce que mange le foyer : 0 = ne pêcher que le besoin du foyer (modération 1),
   * `maxCasts` = pêcher autant qu'on peut (modération 0).
   */
  maxCasts: 5,
  /** Délai minimal, en saisons, avant qu'une même carte revienne. */
  cooldown: 8,
  /**
   * Les enterrements vécus à pied (fiche 0041) : à partir de cet âge (avant, le joueur ne se déplace pas), ceux de la
   * famille toujours ; ceux des maisons voisines et des morts de faim, au plus une fois tous les N saisons.
   */
  funeralFromAge: 6,
  funeralCooldown: 4,
  /** Décennies racontées après la mort. */
  epilogueDecades: 5,
} as const;

export interface Line {
  key: TextKey;
  vars?: Record<string, string | number>;
}

export interface CardChoice {
  /** Identifiant pour l'interface : « conduct » ouvre la ligne de conduite, « replay » et « new » relancent. */
  id: string;
  label: Line;
  run?: () => void;
}

export interface Card {
  id: string;
  title: Line;
  /** Le villageois qui parle, s'il y en a un. */
  speaker?: number;
  lines: Line[];
  choices: CardChoice[];
}

export interface TalkAction {
  label: Line;
  /** Explication sous le bouton (coût, conditions). */
  help?: Line;
  run: () => void;
}

/** Une conversation (fiche 0038) : le visage, le salut, les questions qu'on peut poser et leurs réponses, et les gestes. */
export interface Talk {
  id: number;
  name: string;
  relation: Line | null;
  face: Face;
  greeting: Line[];
  /** Une remarque du jeu, pas du villageois. */
  note: Line | null;
  /** La règle du village qu'il dit en premier, s'il en a une à dire (fiche 0046). */
  fact: FactId | null;
  questions: Question[];
  actions: TalkAction[];
}

export interface SeasonSummary {
  season: number;
  ageYears: number;
  /** Vrai s'il a pêché et déposé (adulte et pas chef). */
  actor: boolean;
  chief: boolean;
  caught: number;
  /** Ce que mange son foyer en une saison. */
  need: number;
  surplus: number;
  deposited: number;
  /** Le dû de la saison, en poissons. */
  dueFish: number;
  /** Ce qu'il a payé du dû, et donné en plus. */
  paid: number;
  gift: number;
  relief: number;
  chiefTake: number;
  hungry: boolean;
  fines: number;
  wealth: number;
  lines: Line[];
}

/** Une tombe du cimetière (fiche 0041) : chaque mort a la sienne, dans l'ordre des morts. */
export interface Grave {
  id: number;
  /** Son parent, pour savoir qui le pleure. */
  parentId: number | null;
  ageYears: number;
  starved: boolean;
  season: number;
  /** Ceux qui vivaient sous son toit, et dans les deux maisons d'à côté, le jour de sa mort (fiche 0048). */
  household: number[];
  neighbors: number[];
}

/**
 * Un enterrement (fiche 0041). Vécu à pied : la saison qui suit la mort s'ouvre à l'aube, les proches attendent au
 * cimetière et le temps ne passe pas tant que le joueur n'est pas venu (ou n'a pas passé l'enterrement). Rien ici ne
 * touche le moteur.
 */
export interface Funeral {
  /** Les morts enterrés ce jour-là. */
  dead: number[];
  /** Ceux qui viennent : la famille du mort, les adultes des maisons voisines de la sienne, le chef. */
  attendees: number[];
  starved: boolean;
  /** Vrai si l'on enterre le chef : tout le village vient. */
  chiefDied: boolean;
  title: Line;
  lines: Line[];
  /** « gather » : on attend le joueur au cimetière ; « done » : la journée a commencé. */
  stage: 'gather' | 'done';
}

/** Ce que la dernière saison a fait au grenier (fiche 0041, l'intérieur du grenier). */
export interface GranaryFlows {
  start: number;
  deposited: number;
  chiefTake: number;
  relief: number;
  /** Ce qui manquait encore à ceux que le grenier secourait. */
  missing: number;
  /** Ce qui s'est perdu après les repas. */
  spoiled: number;
  end: number;
}

/** Où le joueur doit aller (fiche 0041) : le but du moment, qu'un chemin rouge peut montrer. */
export type GoalPlace = 'cemetery' | 'granary' | 'cabin' | 'home';

export interface Goal {
  place: GoalPlace;
  text: Line;
  /** Vrai pour un événement (un enterrement, les premières fois) : le chemin s'y montre par défaut. */
  event: boolean;
}

/** Pourquoi la saison en cours se vit à pied. */
export type WalkReason = 'child' | 'firstAdult' | 'firstChief' | 'asked' | 'funeral';

/**
 * Une invitation (fiche 0044) : un événement qu'on peut vivre à pied sans y être obligé, l'enterrement d'un voisin ou
 * d'un mort de faim, ou une journée au village. Accepter, c'est vivre la saison à pied (le geste `walk`).
 */
export interface Invitation {
  kind: 'funeral' | 'day';
  text: Line;
}

/** Vivant, mort (la carte de la mort), ou la chronique racontée. */
export type LifePhase = 'alive' | 'dead' | 'over';

export interface LifeSettings {
  seed: number;
  size: number;
  composition: Composition;
  params: Partial<SimParams>;
}

/** Ce qu'un adulte fera cette saison, d'après la prévision. */
export interface Forecast {
  /** Faux pour le chef, qui ne verse rien et ne pêche que ce qui lui manque. */
  actor: boolean;
  caught: number;
  /** Ce que mange son foyer cette saison. */
  need: number;
  surplus: number;
  /** Part du dû qu'il voulait payer. */
  share: number;
  /** Le dû de la saison, ce qu'il en a payé et ce qu'il a donné en plus, en poissons. */
  owed: number;
  paid: number;
  gift: number;
  deposited: number;
  /** Ce qu'il pouvait payer du dû : le dû, au plus ce qui lui restait une fois les repas assurés. */
  payable: number;
  restraint: number;
}

/**
 * Version de la vie à pied : à augmenter quand un changement d'ici (le rythme, les cartes, le sens d'un geste) fait
 * qu'une vie enregistrée ne se rejoue plus à l'identique. Avec `ENGINE_VERSION`, elle dit si deux vies se comparent.
 */
export const WALK_VERSION = 9;

/** Un geste du joueur, dans l'ordre où il l'a fait. */
export type WalkInput =
  /** La saison se termine : le temps est écoulé, ou le joueur dort. */
  | { kind: 'season' }
  /** Une réponse à la carte affichée, par l'identifiant du choix. */
  | { kind: 'resolve'; choice: string }
  | { kind: 'fish'; casts: number }
  | { kind: 'give'; fish: number }
  | { kind: 'conduct'; change: Partial<PlayerConduct> }
  | { kind: 'rules'; granary: boolean; lake: boolean; due: number }
  | { kind: 'sanction'; targetId: number; domain: 'granary' | 'lake' }
  /** Vivre à pied la saison en cours. */
  | { kind: 'walk' }
  /** Laisser passer vite la saison vécue à pied (fiche 0044) : la ligne de conduite s'applique au reste. */
  | { kind: 'fast' }
  /** L'enterrement est fini (ou passé) : la journée commence, et les nouvelles qui attendaient arrivent (fiche 0044). */
  | { kind: 'funeral' }
  /** Un villageois a dit au joueur une règle du village : elle va dans son carnet (fiche 0046). */
  | { kind: 'hear'; fact: FactId; by: number };

/**
 * Les règles du village que disent les villageois (fiche 0046), dans l'ordre où l'un d'eux les dit s'il en a plusieurs à
 * dire : d'abord ce qu'il vit lui-même (la faim, le secours), puis sa place (le chef), puis la saison. Chacune n'est
 * dite qu'une fois dans une vie, et notée dans le carnet. Les nombres viennent des paramètres du moteur.
 */
export const FACTS = ['hunger', 'relief', 'due', 'sanctionGranary', 'sanctionLake', 'oldAge', 'lean', 'winter', 'spoil'] as const;
export type FactId = (typeof FACTS)[number];

/** Une règle entendue : qui l'a dite, et quand. */
export interface Heard {
  fact: FactId;
  by: number;
  season: number;
  ageYears: number;
}

/**
 * Une vie enregistrée : de quoi la refaire à l'identique. Elle ne se compare qu'à une vie de même `key` : même moteur,
 * même vie à pied, mêmes réglages (graine comprise).
 */
export interface LifeTrace {
  engine: number;
  walk: number;
  settings: LifeSettings;
  inputs: WalkInput[];
}

/** Où et quand un geste a été fait, pour la frise de la fin. */
export interface TimelineMark {
  /** Rang du geste dans la vie : revenir ici, c'est refaire les gestes d'avant, puis choisir à nouveau. */
  index: number;
  input: WalkInput;
  season: number;
  ageYears: number;
  /** La carte à laquelle le geste répond, s'il en est une. */
  card?: string;
  /** Ce que la frise en dit ; vide pour les gestes qui ne sont pas des choix (la fin d'une saison, « continuer »). */
  text: Line[];
}

/** Un fait de la fin d'une vie, tiré du moteur, à mettre à côté des mêmes faits des autres vies d'une graine. */
export interface Fact {
  label: TextKey;
  value: Line;
}

/** L'identité de ce qui se compare : versions et réglages, graine comprise. */
export function traceKey(trace: Pick<LifeTrace, 'engine' | 'walk' | 'settings'>): string {
  return hashText(canonicalJson({ engine: trace.engine, walk: trace.walk, settings: trace.settings }));
}

const SEASONS: TextKey[] = ['life.season.0', 'life.season.1', 'life.season.2', 'life.season.3'];

/** Arrondi pour les répliques : un chiffre après la virgule au plus. */
const r1 = (x: number) => Math.round(x * 10) / 10;
const pct = (x: number) => Math.round(x * 100);

/**
 * Part moyenne du dû payée sur quelques saisons, pondérée par le nombre d'adultes ; null si le dû était nul (la moyenne
 * du moteur vaut alors 0, ce qui se lirait « personne ne paie rien »).
 */
export function shareOver(seasons: readonly SeasonMetrics[]): number | null {
  const weights = seasons.map((m) => (m.due > 0 ? m.adults : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total < 1) return null;
  return seasons.reduce((a, m, i) => a + m.meanShare * (weights[i] ?? 0), 0) / total;
}

/** Les dûs qu'un chef peut fixer : de 0 au maximum, en poissons entiers (fiche 0035). */
export function dueChoices(max: number): number[] {
  return Array.from({ length: Math.floor(max + 1e-9) + 1 }, (_, i) => i);
}

export class WalkSession {
  readonly sim: Simulation;
  readonly config: SimConfig;
  readonly settings: LifeSettings;
  readonly playerId: number;
  readonly parentId: number | null;
  phase: LifePhase = 'alive';
  /** Temps écoulé dans la saison en cours, en millisecondes (au rythme ×1). */
  clock = 0;
  /** Vrai si la saison en cours se vit à pied : la journée se joue en entier, puis la saison attend le sommeil. */
  walking = false;
  /** Vrai si la dernière saison calculée a été vécue à pied (son bilan se montre ; celui d'une saison rapide, non). */
  lastWalked = false;
  map: VillageMap;
  /** Cartes en attente : la première est affichée ; le temps ne passe pas tant qu'il en reste. */
  readonly cards: Card[] = [];
  /** Bilan de la dernière saison calculée, pour le joueur. */
  summary: SeasonSummary | null = null;
  /** Niveau du lac (fraction de la capacité) et poissons au grenier, avant et après la dernière saison, pour l'animation. */
  lakeBefore = 1;
  lakeNow = 1;
  granaryBefore = 0;
  granaryNow = 0;
  /** Ce que la dernière saison a fait au grenier : dépôts, puis secours et part du chef. */
  lastSeason: SeasonMetrics | null = null;

  /**
   * La prévision de la saison (voir plus haut), calculée à la première lecture dans la saison : elle rejoue la partie,
   * ce qui coûte, et une saison rapide sans interface n'en a pas besoin. Elle ne touche jamais au moteur.
   */
  private forecastSeason = -1;
  private readonly forecastData = new Map<number, Forecast>();
  private perUnitData = 0;

  /** Ce que chacun pêchera et portera au grenier cette saison (prévision exacte, voir plus haut). */
  private get forecast(): Map<number, Forecast> {
    this.ensureForecast();
    return this.forecastData;
  }

  /**
   * La prise du joueur pour un effort de 1 cette saison : la prise par effort, qui suit le stock du lac (voir
   * `computeForecast`). C'est le plus qu'il puisse pêcher.
   */
  private get perUnit(): number {
    this.ensureForecast();
    return this.perUnitData;
  }

  private ensureForecast(): void {
    if (this.forecastSeason === this.sim.state.season) return;
    this.forecastSeason = this.sim.state.season;
    this.computeForecast();
  }
  /** Poissons que le joueur a portés au grenier cette saison (null : pas encore passé au grenier). */
  given: number | null = null;
  /** Lancers du joueur en plus du besoin cette saison (null : pas encore pêché). */
  casts: number | null = null;
  /** Villageois que le joueur veut sanctionner cette saison. */
  readonly wantsToSanction = new Set<number>();
  /** Les tombes du cimetière, de la plus ancienne à la plus récente (fiche 0041). */
  readonly graves: Grave[] = [];
  /** L'enterrement de la saison en cours, s'il en est un (ou celui du joueur, après sa mort). */
  funeral: Funeral | null = null;
  private pendingFuneral: Omit<Funeral, 'stage'> | null = null;
  /** Les cartes qui attendent la fin de l'enterrement de la saison (fiche 0044). */
  private readonly afterFuneral: Card[] = [];
  private lastFuneralSeason = -Infinity;
  /** Pourquoi la saison en cours se vit à pied ; null si elle passe. */
  walkReason: WalkReason | null = null;
  /** Ce que la dernière saison a fait au grenier. */
  flows: GranaryFlows | null = null;
  /** L'invitation de la saison en cours, s'il en est une ; l'enterrement qu'elle propose. */
  invitation: Invitation | null = null;
  private invitedFuneral: Omit<Funeral, 'stage'> | null = null;
  private pendingInvitation: Omit<Funeral, 'stage'> | null = null;
  /**
   * Vrai une fois que le joueur a pêché ou porté au grenier de ses mains : sa ligne de conduite est alors apprise de ses
   * gestes (fiche 0044). Avant, il fait comme ses voisins.
   */
  conductLearned = false;
  /** Le dernier mort de faim enterré à pied : son nom et ce qu'il restait au grenier (pour la carte du chef). */
  lastStarved: { id: number; granary: number } | null = null;

  private readonly lastCard = new Map<string, number>();
  private childAnswer: 'yes' | 'later' | 'never' | null = null;
  /** Le rendez-vous où l'enfant a été proposé : « plus tard » le repropose au rendez-vous suivant. */
  private childAskedAt = -1;
  /** Rendez-vous passés, et âge du dernier. */
  private rendezvousCount = 0;
  private lastRendezvousAge = -1;
  /** Saisons d'adulte vécues à pied aux premières fois, et première saison de chef. */
  private firstWalks = 0;
  private chiefWalked = false;
  /** Les enfants adultes pour qui la carte de l'héritier a déjà été posée. */
  private readonly heirOffered = new Set<number>();
  private readonly knownChildren = new Set<number>();
  /**
   * Les nouvelles de la famille (naissances, morts, une autre maison) apprises pendant une saison rapide, dans l'ordre :
   * l'interface les montre en bandeau au moment où elles arrivent, sans arrêter le temps. Une saison à pied les donne
   * dans son bilan. Avant la première journée vécue, rien ne s'affiche : le défilé des saisons se suffit, et le parent
   * raconte ce qui s'est passé au matin de cette journée (fiche 0046). Les autres morts se lisent sur leur tombe.
   */
  readonly notices: Line[][] = [];
  /** Ce qui s'est passé avant la première journée vécue, que le parent raconte ce matin-là (fiche 0046). */
  private readonly early = { siblings: [] as number[], dead: [] as { id: number; starved: boolean }[], news: [] as Line[] };
  /** Le carnet : les règles du village entendues, dans l'ordre (fiche 0046). */
  private readonly heardFacts: Heard[] = [];
  /** Vrai une fois la première journée de l'enfance commencée. */
  private firstDayDone = false;
  /** Ce qui s'est passé depuis le dernier rendez-vous, pour le suivant. */
  private news: Line[] = [];
  /** Ce que chacun a porté au grenier la saison dernière, dû et don compris, en poissons. */
  private readonly lastShare = new Map<number, number>();
  /** Parts des voisins au rendez-vous précédent, pour dire ce qui a changé. */
  private previousShares = new Map<number, number>();
  private previousAge = 0;
  private deathAge = 0;
  private deathWealth = 0;
  private starved = false;
  /** Saisons où le joueur a été chef, et saison de sa mort (pour les faits de la fin). */
  private chiefSeasons = 0;
  private deathSeason = 0;
  /** Les faits de la fin, une fois la chronique racontée. */
  facts: Fact[] | null = null;

  /** Les gestes du joueur depuis sa naissance, et où chacun a été fait. */
  private readonly inputs: WalkInput[] = [];
  private readonly marks: TimelineMark[] = [];
  /** Profondeur des gestes en cours : un geste fait par un autre (la conduite fixée par un lancer) ne s'inscrit pas. */
  private depth = 0;

  /**
   * Refait une vie enregistrée, jusqu'au geste `upTo` exclu (tous par défaut) : la vie reprend là, à l'identique.
   * Refuse une vie d'une autre version : elle ne referait pas la même partie.
   */
  static fromTrace(trace: LifeTrace, upTo = trace.inputs.length): WalkSession {
    if (trace.engine !== ENGINE_VERSION || trace.walk !== WALK_VERSION)
      throw new Error(`vie enregistrée avec le moteur ${trace.engine} et la vie à pied ${trace.walk}, pas ${ENGINE_VERSION} et ${WALK_VERSION}`);
    const session = new WalkSession(trace.settings);
    for (const input of trace.inputs.slice(0, upTo)) {
      if (!session.apply(input)) throw new Error(`geste ${session.inputs.length} impossible à refaire : ${JSON.stringify(input)}`);
    }
    if (upTo > 0 && upTo < trace.inputs.length) session.resumedAt = session.ageYears;
    return session;
  }

  /** La vie jouée jusqu'ici, de quoi la refaire. */
  trace(): LifeTrace {
    return { engine: ENGINE_VERSION, walk: WALK_VERSION, settings: structuredClone(this.settings), inputs: structuredClone(this.inputs) };
  }

  /** Les gestes de la vie, pour la frise : où et quand chacun a été fait. */
  timeline(): readonly TimelineMark[] {
    return this.marks;
  }

  /** Refait un geste ; renvoie faux s'il n'était pas possible à ce moment de la vie. */
  private apply(input: WalkInput): boolean {
    const before = this.inputs.length;
    switch (input.kind) {
      case 'season':
        this.endSeasonNow();
        break;
      case 'resolve': {
        const choice = this.cards[0]?.choices.find((c) => c.id === input.choice);
        if (!choice) return false;
        this.resolve(choice);
        break;
      }
      case 'fish':
        this.fish(input.casts);
        break;
      case 'give':
        this.give(input.fish);
        break;
      case 'conduct':
        this.setConduct(input.change);
        break;
      case 'rules':
        this.setRules(input.granary, input.lake, input.due);
        break;
      case 'sanction':
        this.sanction(input.targetId, input.domain);
        break;
      case 'walk':
        this.walkThisSeason();
        break;
      case 'fast':
        this.goFast();
        break;
      case 'funeral':
        this.endFuneral();
        break;
      case 'hear':
        this.hear(input.fact, input.by);
        break;
    }
    return this.inputs.length === before + 1;
  }

  /** Inscrit un geste du joueur, sauf s'il vient d'un autre geste, puis le fait. */
  private gesture(input: WalkInput, run: () => void): void {
    if (this.depth === 0) {
      const card = input.kind === 'resolve' ? this.cards[0]?.id : undefined;
      const mark = { index: this.inputs.length, input: structuredClone(input), season: this.sim.state.season, ageYears: this.ageYears, text: this.markText(input) };
      this.marks.push(card ? { ...mark, card } : mark);
      this.inputs.push(structuredClone(input));
    }
    this.depth++;
    try {
      run();
    } finally {
      this.depth--;
    }
  }

  /** Ce que la frise dit d'un geste, avant qu'il soit fait. */
  private markText(input: WalkInput): Line[] {
    switch (input.kind) {
      case 'fish':
        return [input.casts > 0 ? { key: 'life.mark.fish', vars: { n: input.casts } } : { key: 'life.mark.fishNone' }];
      case 'give':
        return [{ key: 'life.mark.give', vars: { n: input.fish, due: this.due } }];
      case 'conduct':
        return [{ key: 'life.mark.conduct' }];
      case 'walk':
        return [{ key: 'life.mark.walk' }];
      case 'fast':
        return [{ key: 'life.mark.fast' }];
      case 'rules':
        return [{ key: 'life.mark.rules', vars: { due: input.due } }, { key: rulesKey(input.granary, input.lake, 'life.rules.choice') }];
      case 'sanction':
        return [{ key: input.domain === 'granary' ? 'life.mark.sanctionGranary' : 'life.mark.sanctionLake', vars: { name: villagerName(input.targetId) } }];
      case 'resolve': {
        const card = this.cards[0];
        const choice = card?.choices.find((c) => c.id === input.choice);
        // Une carte à un seul choix, ou « continuer » sans rien changer, n'est pas un choix.
        if (!card || !choice || card.choices.length < 2 || choice.id === 'go') return [];
        return [card.title, choice.label];
      }
      default:
        return [];
    }
  }

  /** L'âge où la vie a repris, si elle reprend une vie précédente ; null pour une vie depuis la naissance. */
  resumedAt: number | null = null;

  constructor(settings: LifeSettings) {
    this.settings = settings;
    const conduct: PlayerConduct = { share: 'neighbors', gift: 0, restraint: 'neighbors', children: false };
    this.config = { seed: settings.seed, size: settings.size, composition: settings.composition, params: settings.params, life: { conduct } };
    this.sim = new Simulation(this.config);
    this.playerId = this.sim.state.controlledId!;
    this.parentId = this.player?.parentId ?? null;
    this.map = this.buildMap();
    this.lakeBefore = this.lakeNow = this.lakeLevel();
    this.granaryBefore = this.granaryNow = this.sim.state.granary;
    this.cards.push(this.openingCard());
    this.startSeason();
  }

  /** Vrai si le joueur commence sa vie enfant (fiche 0032). */
  get bornChild(): boolean {
    return this.p.playerStartAge < this.p.adultAge;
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

  /** Durée de la saison en cours : la journée d'une saison vécue à pied, sinon le temps qu'elle met à passer. */
  get seasonMs(): number {
    return this.walking ? LIFE_PACING.walkDayMs : LIFE_PACING.passingSeasonMs;
  }

  /** Fraction de la saison écoulée (de la journée, pour une saison à pied). */
  get progress(): number {
    return Math.min(1, this.clock / this.seasonMs);
  }

  /** Vrai quand la journée d'une saison à pied est finie : la saison attend que le joueur aille dormir. */
  get dayOver(): boolean {
    return this.walking && this.clock >= LIFE_PACING.walkDayMs;
  }

  get ageYears(): number {
    const v = this.player;
    return v ? Math.floor(v.ageSeasons / this.p.seasonsPerYear) : this.deathAge;
  }

  /** Saison de l'année qui se joue (0 = printemps ; la dernière est l'hiver, où le lac gèle à l'écran). */
  get seasonOfYear(): number {
    return this.sim.state.season % this.p.seasonsPerYear;
  }

  get winter(): boolean {
    return this.seasonOfYear === this.p.seasonsPerYear - 1;
  }

  get seasonName(): Line {
    return { key: SEASONS[this.seasonOfYear] ?? 'life.season.0' };
  }

  get playerAdult(): boolean {
    const v = this.player;
    return !!v && isAdult(v, this.p);
  }

  /** Vrai si le joueur est le chef en place : il ne verse rien, et ne pêche que si le grenier ne le nourrit pas. */
  get playerIsChief(): boolean {
    return !!this.player && this.sim.state.chief?.id === this.playerId;
  }

  /** Le dû en vigueur : poissons que chaque foyer doit porter au grenier à chaque saison. */
  get due(): number {
    return this.sim.state.due;
  }

  /** Ce que mange le foyer du joueur cette saison. */
  get need(): number {
    const v = this.player;
    return v ? this.sim.need(v) : 0;
  }

  /** Ce qui manque à sa réserve d'hiver en début de saison (fiche 0040). */
  get reserveGap(): number {
    return reserveGap(this.need, this.player?.wealth ?? 0, this.p);
  }

  /**
   * La prise du joueur cette saison pour une modération donnée (fiche 0040) : ce qu'il lui faut (ses repas, le dû, ce
   * qui manque à sa réserve d'hiver), plus un excès que sa modération retient ; au plus ce que le lac lui donne pour un
   * effort de 1.
   */
  catchAt(restraint: number): number {
    return Math.min(this.perUnit, fishingTarget(this.need, this.due, this.player?.wealth ?? 0, restraint, this.p));
  }

  /**
   * Le filet : ce que rapporte un coup de filet, le dixième de l'effort d'une saison, et ce qu'il rapporterait le lac
   * plein, à la même saison. La prise par effort suit le stock : quand le lac baisse, chaque coup de filet rapporte
   * moins, et il en faut plus pour la même prise (`hauls`, pour la prise de n lancers en plus).
   */
  castYield(n = 0): { now: number; full: number; hauls: number } {
    const now = this.perUnit / HAULS;
    const density = this.lakeLevel();
    const full = density > 0 ? now / density : 0;
    const k = Math.max(0, Math.min(LIFE_PACING.maxCasts, Math.round(n)));
    const target = fishingTarget(this.need, this.due, this.player?.wealth ?? 0, 1 - k / LIFE_PACING.maxCasts, this.p);
    return { now, full, hauls: now > 0 ? Math.ceil(target / now - 1e-9) : HAULS + 1 };
  }

  /**
   * Les lancers en plus que ferait sa ligne de conduite (fiche 0044) : sa modération, ou, s'il fait comme ses voisins,
   * celle que la prévision lui donne.
   */
  get usualCasts(): number {
    const r = this.conduct?.restraint;
    const restraint = typeof r === 'number' ? r : (this.forecast.get(this.playerId)?.restraint ?? 1);
    return Math.max(0, Math.min(LIFE_PACING.maxCasts, Math.round((1 - restraint) * LIFE_PACING.maxCasts)));
  }

  /** La prise du joueur s'il lance sa ligne n fois en plus de ce qu'il lui faut. */
  catchFor(n: number): number {
    const k = Math.max(0, Math.min(LIFE_PACING.maxCasts, Math.round(n)));
    return this.catchAt(1 - k / LIFE_PACING.maxCasts);
  }

  /**
   * La prise du joueur cette saison : celle de ses lancers s'il a pêché, sinon celle de sa ligne de conduite
   * (« comme mes voisins » suit sa croyance, qui ne change pas pendant la saison : la prévision la donne).
   */
  get expectedCatch(): number {
    if (this.playerIsChief) return this.forecast.get(this.playerId)?.caught ?? 0;
    if (this.casts !== null) return this.catchFor(this.casts);
    const r = this.conduct?.restraint;
    if (typeof r === 'number' && this.forecast.get(this.playerId)?.actor) return this.catchAt(r);
    return this.forecast.get(this.playerId)?.caught ?? 0;
  }

  /** Ce qui lui reste de sa prise une fois son foyer nourri, en poissons entiers. */
  get surplusFish(): number {
    return Math.max(0, Math.round(this.expectedCatch - this.need));
  }

  /** Ce qui lui reste une fois les repas de la saison assurés : son surplus, puis sa réserve (fiche 0035). */
  get capacity(): number {
    return Math.max(0, (this.player?.wealth ?? 0) + this.expectedCatch - this.need);
  }

  /** Les poissons entiers du dû qu'il peut payer cette saison. */
  get payableDue(): number {
    return Math.max(0, Math.min(Math.round(this.due), Math.floor(this.capacity + 1e-9)));
  }

  /** Le don, en plus du dû : au plus `giftShare` de ce qui reste du surplus, et toujours un poisson s'il en reste un. */
  private giftCapAfter(paid: number): number {
    return giftCap(Math.max(0, this.expectedCatch - this.need - paid - this.reserveGap), this.need, this.p, true);
  }

  /** Le don le plus haut, en poissons entiers, une fois payé ce qu'il peut du dû. */
  get giftMax(): number {
    return Math.floor(this.giftCapAfter(this.payableDue) + 1e-9);
  }

  /** Le plus de poissons qu'il peut porter au grenier cette saison : le dû qu'il peut payer, puis le don. */
  get carryMax(): number {
    return this.payableDue + this.giftMax;
  }

  /** Ce qu'un villageois pêche et porte au grenier cette saison, d'après la prévision. */
  forecastOf(id: number): Forecast | undefined {
    return this.forecast.get(id);
  }

  byId(id: number | null): Villager | undefined {
    return id === null ? undefined : this.sim.state.villagers.find((v) => v.id === id);
  }

  adults(): Villager[] {
    return this.sim.state.villagers.filter((v) => isAdult(v, this.p));
  }

  /** Ce que fait un villageois cette saison à l'écran : pêcher et déposer, passer au grenier en chef, ou jouer. */
  roleOf(v: Villager): Role {
    if (!isAdult(v, this.p)) return 'child';
    if (this.sim.state.chief?.id !== v.id) return 'adult';
    // Le chef va pêcher quand le grenier ne le nourrit pas (fiche 0042) ; le joueur chef, lui, y va de lui-même.
    return v.id !== this.playerId && (this.forecast.get(v.id)?.caught ?? 0) > 0 ? 'chiefFishing' : 'chief';
  }

  /**
   * Ceux qui pêchent cette saison, d'après la prévision : ce sont eux qui s'observent pour former leurs croyances
   * (le chef et les enfants n'observent personne et ne sont observés de personne).
   */
  private actors(): Villager[] {
    return this.adults().filter((v) => this.forecast.get(v.id)?.actor);
  }

  /** Les voisins que le joueur observe : ceux sur qui se forme sa croyance, avec la règle même du moteur. */
  observed(): Villager[] {
    if (this.p.observedNeighbors <= 0) return [];
    const actors = this.actors();
    if (!actors.some((v) => v.id === this.playerId)) return [];
    return this.sim.seen(this.playerId, actors);
  }

  /** Les villageois qui observent le joueur : leur croyance se forme en partie sur ce qu'il fait. */
  observers(): Villager[] {
    if (this.p.observedNeighbors <= 0) return [];
    const actors = this.actors();
    if (!actors.some((v) => v.id === this.playerId)) return [];
    return actors.filter((v) => v.id !== this.playerId && this.sim.seen(v.id, actors).some((n) => n.id === this.playerId));
  }

  homeOf(id: number): number {
    return this.byId(id)?.home ?? 0;
  }

  /** Poissons dans le grenier en ce moment, et niveau du lac (fraction de la capacité). */
  get granaryFish(): number {
    return this.sim.state.granary;
  }

  lakeLevel(): number {
    const s = this.sim.state;
    return s.lakeCapacity > 0 ? s.lakeStock / s.lakeCapacity : 0;
  }

  /**
   * Le niveau du lac à montrer à l'instant t de la saison qui se joue : il baisse pendant la pêche, de ce que tous
   * pêchent d'après la prévision (le joueur : sa prise du moment). Le lac se repeuple à la fin de la saison, quand
   * le moteur la calcule.
   */
  lakeShown(t: number): number {
    const now = this.lakeLevel();
    const cap = this.sim.state.lakeCapacity;
    if (this.phase !== 'alive' || cap <= 0) return now;
    let caught = 0;
    for (const [id, f] of this.forecast) if (f.actor) caught += id === this.playerId ? this.expectedCatch : f.caught;
    return Math.max(0, levelAt(now, now - caught / cap, t, LAKE_WINDOW));
  }

  /**
   * Les poissons au grenier à montrer à l'instant t : ce qu'il gardait au début de la saison, plus ce qu'ont déposé
   * ceux qui sont déjà passés, à leur tour dans l'ordre de la rive, et ce qu'y a porté le joueur. Le secours et la
   * part du chef ne se savent qu'à la fin de la saison, quand le moteur la calcule.
   */
  granaryShown(t: number): number {
    let fish = this.sim.state.granary;
    if (this.phase !== 'alive') return fish;
    for (const v of this.adults()) {
      if (v.id === this.playerId) continue;
      const f = this.forecast.get(v.id);
      if (f?.actor && hasGiven(this.map, v.home, t)) fish += f.deposited;
    }
    return fish + (this.given ?? 0);
  }

  /**
   * Ceux qui sont au comptoir du grenier à l'instant t d'une journée vécue, et ce qu'ils y déposent (fiche 0044) : les
   * adultes qui pêchent, chacun à son tour dans l'ordre de la rive. D'après la prévision, qui est exacte.
   */
  granaryVisitors(t: number): { id: number; deposited: number }[] {
    if (this.phase !== 'alive' || !this.walking) return [];
    const out: { id: number; deposited: number }[] = [];
    for (const v of this.adults()) {
      if (v.id === this.playerId) continue;
      const f = this.forecast.get(v.id);
      if (f?.actor && atGranary(this.map, v.home, t)) out.push({ id: v.id, deposited: f.deposited });
    }
    return out;
  }

  /** Le visage d'un villageois pour un portrait (cartes, bandeau) : le même que dans la boîte de dialogue. */
  faceOf(id: number): Face | null {
    const v = this.byId(id);
    if (!v) return null;
    const role = this.roleOf(v);
    return faceFor(v, this.p, role === 'chiefFishing' ? 'chief' : role, this.mourningOf(v) !== null);
  }

  relation(v: Villager): Line | null {
    const name = villagerName(v.id);
    if (v.id === this.playerId) return null;
    if (v.id === this.parentId) return { key: 'life.rel.parent', vars: { name } };
    if (v.parentId === this.playerId) return { key: 'life.rel.child', vars: { name } };
    if (v.parentId !== null && v.parentId === this.parentId) return { key: 'life.rel.sibling', vars: { name } };
    if (this.player && this.player.parentId !== null && v.id === this.byId(this.player.parentId)?.parentId)
      return { key: 'life.rel.grandparent', vars: { name } };
    if (this.player && v.home === this.player.home) return { key: 'life.rel.household', vars: { name } };
    return null;
  }

  // --- Le temps ---

  /**
   * Fait passer le temps, en millisecondes au rythme ×1 (l'interface multiplie par la vitesse choisie). Renvoie vrai si
   * une saison vient d'être calculée. Une saison à pied ne se termine pas d'elle-même : elle attend le sommeil.
   */
  tick(dtMs: number): boolean {
    if (this.phase !== 'alive' || this.cards.length > 0) return false;
    // Un enterrement : les proches attendent le joueur à l'aube, le temps ne passe pas (fiche 0041).
    if (this.walking && this.funeral?.stage === 'gather') return false;
    this.clock += dtMs;
    if (this.walking) {
      this.clock = Math.min(this.clock, LIFE_PACING.walkDayMs);
      return false;
    }
    if (this.clock < this.seasonMs) return false;
    this.endSeasonNow();
    return true;
  }

  /** Vrai si le joueur peut vivre à pied la saison en cours. */
  canWalk(): boolean {
    // Avant sa première journée, l'enfant ne marche pas : le défilé des saisons va jusqu'à elle (fiche 0046).
    return this.phase === 'alive' && !this.walking && this.cards.length === 0 && !!this.player && !this.beforeFirstDay;
  }

  /**
   * Vivre à pied la saison en cours : la journée reprend au même moment, à la vitesse de la marche. Si un enterrement y
   * invitait, la journée s'ouvre à l'aube, au cimetière (fiche 0044).
   */
  walkThisSeason(): void {
    if (!this.canWalk()) return;
    this.gesture({ kind: 'walk' }, () => {
      const t = this.progress;
      this.walking = true;
      this.walkReason = 'asked';
      this.clock = t * LIFE_PACING.walkDayMs;
      if (this.invitedFuneral) {
        this.funeral = { ...this.invitedFuneral, stage: 'gather' };
        this.invitedFuneral = null;
        this.walkReason = 'funeral';
        this.clock = 0;
      }
      this.invitation = null;
    });
  }

  /**
   * Vrai si le joueur peut laisser passer vite la saison qu'il vit à pied (fiche 0044) : pas tant qu'un enterrement
   * l'attend ; dans les journées qui se vivent (l'enfance, les premières pêches, la première saison de chef), seulement
   * une fois leur but atteint.
   */
  canGoFast(): boolean {
    if (this.phase !== 'alive' || !this.walking || this.cards.length > 0 || this.funeralWaiting || !this.player) return false;
    const r = this.walkReason;
    if (r !== 'child' && r !== 'firstAdult' && r !== 'firstChief') return true;
    if (!this.playerAdult) return this.dayOver;
    if (this.playerIsChief) return !this.chiefMustFish || this.casts !== null;
    return this.casts !== null && !this.canGive();
  }

  /** Laisser passer vite le reste de la saison : la ligne de conduite s'applique à ce que le joueur n'a pas fait. */
  goFast(): void {
    if (!this.canGoFast()) return;
    this.gesture({ kind: 'fast' }, () => {
      const t = this.progress;
      this.walking = false;
      this.walkReason = null;
      this.clock = t * LIFE_PACING.passingSeasonMs;
    });
  }

  /** Dormir chez soi : la saison se termine tout de suite. */
  sleep(): void {
    this.endSeasonNow();
  }

  /**
   * Attendre le soir, chez soi (fiche 0041) : la journée vécue va tout de suite à sa fin, et l'on peut dormir. Le temps
   * passé à marcher n'est pas un geste : la partie ne change pas.
   */
  waitForEvening(): void {
    if (this.phase === 'alive' && this.walking && !this.funeralWaiting) this.clock = LIFE_PACING.walkDayMs;
  }

  /**
   * L'enterrement est fini (ou passé) : la journée commence, et les cartes qui attendaient la fin de l'enterrement
   * arrivent (la place de chef après l'enterrement de son parent, un rendez-vous). Un geste, pour que la vie se refasse
   * à l'identique : les cartes n'existent qu'à partir de lui.
   */
  endFuneral(): void {
    if (this.phase !== 'alive' || !this.funeral || this.funeral.stage !== 'gather') return;
    this.gesture({ kind: 'funeral' }, () => {
      this.funeral!.stage = 'done';
      this.cards.push(...this.afterFuneral.splice(0));
    });
  }

  /** Vrai tant que les proches attendent le joueur au cimetière. */
  get funeralWaiting(): boolean {
    return this.phase === 'alive' && this.walking && this.funeral?.stage === 'gather';
  }

  /** Ce que le chef joueur doit pêcher cette saison, faute de grenier (fiche 0042) ; 0 s'il n'est pas chef. */
  get chiefTarget(): number {
    const v = this.player;
    return v && this.playerIsChief ? this.sim.chiefFishingTarget(v) : 0;
  }

  /** Vrai si le joueur chef doit aller pêcher cette saison : le grenier et sa réserve ne couvrent pas ses repas. */
  get chiefMustFish(): boolean {
    return this.chiefTarget > 1e-9;
  }

  /**
   * Vrai s'il faut prévenir le joueur qui va dormir sans avoir pêché (fiche 0042) : dans une saison vécue, ne pas
   * pêcher, c'est ne rien pêcher, et sa réserve ne couvre pas les repas de la saison (pour le chef : ni le grenier).
   */
  get sleepWithoutFishing(): boolean {
    if (!this.walking || this.casts !== null || !this.playerAdult) return false;
    if (this.playerIsChief) return this.chiefMustFish;
    return (this.player?.wealth ?? 0) < this.need;
  }

  /**
   * Le but du moment (fiche 0041) : le cimetière quand on attend le joueur à un enterrement ; à l'âge adulte, sa cabane
   * s'il n'a pas pêché, le grenier s'il peut y porter du poisson, sa porte une fois la journée finie. Null quand la
   * saison passe sans être vécue ou que rien ne presse.
   */
  goal(): Goal | null {
    if (this.phase !== 'alive' || !this.walking || !this.player) return null;
    const f = this.funeral;
    if (f && f.stage === 'gather') return { place: 'cemetery', text: { key: 'life.goal.funeral', vars: { names: namesOf(f.dead) } }, event: true };
    const event = this.walkReason !== 'asked';
    if (this.playerAdult && !this.playerIsChief) {
      if (this.casts === null) return { place: 'cabin', text: { key: 'life.goal.fish' }, event };
      if (this.canGive()) return { place: 'granary', text: { key: 'life.goal.give', vars: { due: this.due } }, event };
    }
    if (this.playerIsChief && this.chiefMustFish && this.casts === null)
      return { place: 'cabin', text: { key: 'life.goal.chiefFish', vars: { n: Math.ceil(this.chiefTarget - 1e-9) } }, event: true };
    // Rentrer dormir n'est un but que le soir : avant, rien ne presse.
    if (this.dayOver) return { place: 'home', text: { key: 'life.goal.sleep' }, event };
    return null;
  }

  /** La saison se termine : un geste, qu'il vienne du temps écoulé ou du sommeil. */
  private endSeasonNow(): void {
    if (this.phase !== 'alive' || this.cards.length > 0) return;
    this.gesture({ kind: 'season' }, () => this.endSeason());
  }

  /**
   * Répondre à la carte affichée. « conduct » et « rules » demandent à l'interface d'ouvrir la ligne de conduite ou
   * les règles : le temps ne repart qu'une fois le panneau fermé.
   */
  resolve(choice: CardChoice): void {
    if (this.cards.length === 0) return;
    this.gesture({ kind: 'resolve', choice: choice.id }, () => {
      this.cards.shift();
      choice.run?.();
    });
  }

  // --- Gestes et décisions ---

  canFish(): boolean {
    if (this.phase !== 'alive' || !this.walking || this.casts !== null || !this.playerAdult) return false;
    // Le chef ne pêche que si le grenier ne le nourrit pas (fiche 0042).
    if (this.playerIsChief) return this.chiefMustFish;
    return this.given === null;
  }

  /**
   * Lancer sa ligne n fois en plus de ce que mange son foyer : fixe la modération (1 − n ÷ maxCasts), qui devient
   * la ligne de conduite. Le moteur pêche le besoin du foyer d'abord, quoi qu'il arrive.
   */
  fish(n: number): void {
    if (!this.canFish()) return;
    // Le chef pêche ce qui manque à ses repas, sans lancers à choisir : le geste dit seulement qu'il est allé pêcher.
    if (this.playerIsChief) {
      this.gesture({ kind: 'fish', casts: 0 }, () => (this.casts = 0));
      return;
    }
    const k = Math.max(0, Math.min(LIFE_PACING.maxCasts, Math.round(n)));
    this.gesture({ kind: 'fish', casts: k }, () => {
      this.casts = k;
      this.conductLearned = true;
      this.setConduct({ restraint: 1 - k / LIFE_PACING.maxCasts });
    });
  }

  canGive(): boolean {
    return this.phase === 'alive' && this.walking && this.given === null && this.playerAdult && !this.playerIsChief && this.carryMax > 0;
  }

  /**
   * Porter n poissons au grenier : d'abord le dû, puis le don (fiche 0035). Fixe la part du dû payée et le niveau du
   * don, qui deviennent la ligne de conduite ; le moteur refait exactement ces n poissons.
   */
  give(n: number): void {
    if (!this.canGive()) return;
    const k = Math.max(0, Math.min(this.carryMax, Math.round(n)));
    this.gesture({ kind: 'give', fish: k }, () => {
      this.given = k;
      this.conductLearned = true;
      const due = this.due;
      const paid = Math.min(k, this.payableDue);
      const cap = this.giftCapAfter(paid);
      this.setConduct({ share: due > 0 ? paid / due : 1, gift: cap > 0 ? Math.min(1, (k - paid) / cap) : 0 });
    });
  }

  setConduct(change: Partial<PlayerConduct>): void {
    const current = this.conduct;
    if (!current) return;
    this.gesture({ kind: 'conduct', change }, () => this.sim.act({ kind: 'conduct', conduct: { ...current, ...change } }));
  }

  /** Le joueur chef : les sanctions autorisées et le dû. */
  setRules(granary: boolean, lake: boolean, due: number): void {
    this.gesture({ kind: 'rules', granary, lake, due }, () => {
      this.sim.act({ kind: 'rules', granary, lake, due });
      // Un rendez-vous qui attend son tour derrière les cartes du chef dit le dû qu'il vient de fixer.
      for (const card of this.cards) {
        if (card.id !== 'rendezvous') continue;
        for (const l of card.lines) if (l.key === 'life.rdv.state' && l.vars) l.vars.due = this.sim.state.due;
      }
    });
  }

  /** Sanctionner un villageois cette saison, au grenier ou au lac ; renvoie faux si le moteur le refuse. */
  sanction(targetId: number, domain: 'granary' | 'lake'): boolean {
    let ok = false;
    this.gesture({ kind: 'sanction', targetId, domain }, () => {
      ok = this.sim.act({ kind: 'sanction', targetId, domain });
      if (ok) this.wantsToSanction.add(targetId);
    });
    return ok;
  }

  // --- Ce que disent les villageois ---

  /**
   * Parler à un villageois : son visage, son salut et les questions qu'on peut lui poser, tirés de son état dans le
   * moteur par les règles de `speech.ts`. Parler ne change rien à la partie ; seuls les gestes proposés comptent.
   */
  talk(id: number): Talk | null {
    const v = this.byId(id);
    if (!v || v.id === this.playerId) return null;
    const name = villagerName(v.id);
    const t = this.progress;
    const actions: TalkAction[] = [];
    const p = this.p;
    const f = this.forecast.get(v.id);
    const role = !isAdult(v, p) ? 'child' : this.sim.state.chief?.id === v.id ? 'chief' : 'adult';

    const childLines: Line[] = [];
    if (role === 'child') {
      const parent = this.byId(v.parentId);
      childLines.push(parent ? { key: 'life.talk.child', vars: { name, parent: villagerName(parent.id) } } : { key: 'life.talk.orphan', vars: { name } });
      childLines.push({ key: 'life.talk.childWork', vars: { age: p.adultAge } });
    }
    const chiefLines: Line[] =
      role === 'chief'
        ? [{ key: 'life.talk.chief', vars: { due: this.due } }, { key: rulesKey(p.sanctionsEnabled, p.lakeSanctionsEnabled, 'life.talk.chiefRules') }]
        : [];
    // Sa pêche de la saison, dite une fois qu'on l'a vu pêcher (la prévision est exacte, mais on ne la dévoile pas avant).
    let catchLine: Line | null = null;
    if (role === 'adult' && f?.actor && hasFished(v.id, t)) {
      const vars = { caught: Math.round(f.caught), need: f.need, surplus: Math.round(f.surplus), given: Math.round(f.deposited) };
      catchLine = f.surplus < 0.5 ? { key: 'life.talk.noSurplus', vars } : { key: hasGiven(this.map, v.home, t) ? 'life.talk.gave' : 'life.talk.willGive', vars };
    } else if (role === 'adult' && f?.actor) catchLine = { key: 'life.talk.goingFishing' };

    const fact = this.factOf(v, role);
    const speech = speak({
      v,
      p,
      f,
      role,
      catchLine,
      chiefLines,
      childLines,
      seesPlayer: this.observers().some((o) => o.id === v.id),
      mourning: this.mourningOf(v),
      playerLast: this.player?.last ?? null,
      playerId: this.playerId,
      playerObserves: this.observed().some((o) => o.id === v.id),
      name: villagerName,
    });

    // Sanctionner, au cas par cas, face au villageois (fiche 0022) : seulement si le village l'autorise, et aux
    // conditions du moteur (au grenier, nettement moins que le dû payé, qu'il ait pu payer ou non ; au lac, une modération nettement
    // sous la moyenne). Le joueur chef peut sanctionner comme tout adulte.
    if (this.phase === 'alive' && this.playerAdult && f?.actor && !this.wantsToSanction.has(v.id)) {
      const others = [...this.forecast.entries()].filter(([oid, o]) => oid !== this.playerId && o.actor);
      const avgRestraint = mean(others.map(([, o]) => o.restraint));
      const offer = (domain: 'granary' | 'lake') =>
        actions.push({
          label: { key: domain === 'granary' ? 'life.talk.sanctionGranary' : 'life.talk.sanctionLake', vars: { name } },
          help: { key: domain === 'granary' ? 'life.talk.sanctionGranaryHelp' : 'life.talk.sanctionLakeHelp', vars: { name, cost: p.sanctionCost, fine: p.sanctionFine, due: this.due, paid: r1(f.paid) } },
          run: () => void this.sanction(v.id, domain),
        });
      if (p.sanctionsEnabled && f.owed > 0 && 1 - f.paid / f.owed > p.sanctionGap) offer('granary');
      if (p.lakeSanctionsEnabled && f.restraint < avgRestraint - p.sanctionGap) offer('lake');
    }

    // Le chef dit déjà le dû qu'il a fixé : ses mots valent la règle, sans la redire.
    const greeting = fact && fact !== 'due' ? [this.factLine(fact), ...speech.greeting] : speech.greeting;
    return { id, name, relation: this.relation(v), ...speech, greeting, fact, actions };
  }

  /**
   * Le deuil d'un villageois, pendant l'année qui suit (fiches 0041 et 0048) : un parent, un enfant, un frère ou une
   * sœur, sinon quelqu'un de sa maison, sinon un voisin d'à côté. Le plus proche d'abord, puis le plus récent.
   */
  private mourningOf(v: Villager): Line | null {
    const since = this.sim.state.season - this.p.seasonsPerYear;
    const recent = this.graves.filter((g) => g.season > since && g.id !== v.id).reverse();
    const kin = (g: Grave) =>
      g.parentId === v.id ? 'child' : v.parentId === g.id ? 'parent' : g.parentId !== null && g.parentId === v.parentId ? 'sibling' : null;
    const near = (list: 'household' | 'neighbors') => (g: Grave) => (g[list].includes(v.id) ? list : null);
    for (const relationTo of [kin, near('household'), near('neighbors')])
      for (const g of recent) {
        const rel = relationTo(g);
        if (rel) return { key: `life.speech.mourning.${rel}${g.starved ? 'Starved' : ''}` as TextKey, vars: { name: villagerName(g.id) } };
      }
    return null;
  }

  // --- Le carnet (fiche 0046) ---

  /**
   * La règle du village qu'un villageois dit en premier : celle qu'il a déjà dite cette saison (il la redit), sinon la
   * première de `FACTS` qu'il a à dire et que le joueur n'a pas encore entendue. Seuls les adultes en disent.
   */
  private factOf(v: Villager, role: 'child' | 'adult' | 'chief'): FactId | null {
    if (role === 'child' || this.phase !== 'alive') return null;
    const again = this.heardFacts.find((h) => h.by === v.id && h.season === this.sim.state.season);
    if (again) return again.fact;
    const p = this.p;
    const s = this.sim.state;
    const says: Record<FactId, boolean> = {
      hunger: v.hungerSeasons > 0,
      relief: v.last.relief > 0,
      due: role === 'chief',
      sanctionGranary: p.sanctionsEnabled && (role === 'chief' || v.fearGranary > 0),
      sanctionLake: p.lakeSanctionsEnabled && (role === 'chief' || v.fearLake > 0),
      oldAge: v.ageSeasons / p.seasonsPerYear >= ELDER_AGE,
      lean: p.leanYearSeverity > 0 && s.leanLeft > 0,
      winter: p.winterSeverity > 0 && this.seasonOfYear >= p.seasonsPerYear - 2,
      spoil: p.spoilage > 0 && v.wealth >= 1,
    };
    return FACTS.find((f) => says[f] && !this.hasHeard(f)) ?? null;
  }

  /** La règle qu'un villageois dirait si on lui parlait maintenant, pour le guide. */
  factFor(id: number): FactId | null {
    const v = this.byId(id);
    if (!v || v.id === this.playerId) return null;
    return this.factOf(v, !isAdult(v, this.p) ? 'child' : this.sim.state.chief?.id === v.id ? 'chief' : 'adult');
  }

  /** Ce que dit la règle, avec les nombres du moteur. */
  factLine(fact: FactId): Line {
    const p = this.p;
    const vars: Record<FactId, Record<string, number>> = {
      hunger: { n: p.starvationSeasons },
      relief: {},
      due: {},
      sanctionGranary: { gap: pct(p.sanctionGap), fine: p.sanctionFine, cost: p.sanctionCost },
      sanctionLake: { fine: p.sanctionFine, cost: p.sanctionCost },
      oldAge: { age: p.lifeExpectancy, lo: p.lifeExpectancy - p.lifeExpectancySd, hi: p.lifeExpectancy + p.lifeExpectancySd },
      lean: { n: p.leanYearSeasons, less: pct(p.leanYearSeverity) },
      winter: { less: pct(p.winterSeverity) },
      spoil: { pct: pct(p.spoilage) },
    };
    return { key: `life.fact.${fact}` as TextKey, vars: vars[fact] };
  }

  hasHeard(fact: FactId): boolean {
    return this.heardFacts.some((h) => h.fact === fact);
  }

  /** Le joueur a entendu un villageois dire une règle : elle va dans le carnet. */
  hear(fact: FactId, by: number): void {
    if (this.hasHeard(fact) || !this.byId(by)) return;
    this.gesture({ kind: 'hear', fact, by }, () => {
      this.heardFacts.push({ fact, by, season: this.sim.state.season, ageYears: this.ageYears });
    });
  }

  /** Le carnet, dans l'ordre où les règles ont été entendues. */
  notebook(): readonly Heard[] {
    return this.heardFacts;
  }

  /** Vrai tant que l'enfant n'a pas vécu sa première journée : le temps défile sans bandeau (fiche 0046). */
  private get beforeFirstDay(): boolean {
    return this.bornChild && !this.firstDayDone;
  }

  /**
   * Ce qui s'est passé avant la première journée, dit ce matin-là (fiche 0046) : les naissances dans la maison, les
   * nouvelles de la famille, les morts du village, et quelqu'un de son âge avec qui grandir.
   */
  private memories(): Line[] {
    const out: Line[] = [];
    const e = this.early;
    const names = (ids: number[]) => namesOf(ids);
    if (e.siblings.length > 0) out.push({ key: 'life.day.memory.siblings', vars: { n: e.siblings.length, names: names(e.siblings) } });
    out.push(...e.news);
    const starved = e.dead.filter((d) => d.starved).map((d) => d.id);
    const old = e.dead.filter((d) => !d.starved).map((d) => d.id);
    if (starved.length > 0) out.push({ key: 'life.day.memory.starved', vars: { n: starved.length, names: names(starved) } });
    if (old.length > 0) out.push({ key: 'life.day.memory.died', vars: { n: old.length, names: names(old) } });
    const me = this.player;
    if (me) {
      const spy = this.p.seasonsPerYear;
      const peer = this.sim.state.villagers
        .filter((o) => o.id !== this.playerId && !isAdult(o, this.p) && Math.abs(o.ageSeasons - me.ageSeasons) <= 2 * spy)
        .sort((a, b) => Math.abs(a.ageSeasons - me.ageSeasons) - Math.abs(b.ageSeasons - me.ageSeasons) || a.id - b.id)[0];
      if (peer) out.push({ key: 'life.day.memory.peer', vars: { name: villagerName(peer.id), age: Math.floor(peer.ageSeasons / spy) } });
    }
    return out;
  }

  // --- Les étapes d'une vie ---

  private buildMap(): VillageMap {
    const homes = this.sim.state.villagers.map((v) => v.home);
    return buildVillageMap(Math.min(0, ...homes), Math.max(this.settings.size - 1, ...homes), this.settings.size);
  }

  /**
   * Rejoue la partie sur une copie et calcule la saison qui commence, pour savoir d'avance ce que chacun pêche et
   * dépose. La prise du joueur pour chaque nombre de lancers se déduit de la sienne : la prise est proportionnelle
   * à l'effort (le bruit de la prise et la saison sont les mêmes quel que soit l'effort).
   */
  private computeForecast(): void {
    this.forecastData.clear();
    this.perUnitData = 0;
    const me = this.player;
    if (!me) return;
    const s = this.sim.state;
    const copy = replay(this.config, s.journal, s.season);
    for (const j of s.journal) if (j.season === s.season) copy.act(j.action);
    const adults = new Map(this.adults().map((v) => [v.id, this.sim.need(v)]));
    const density = this.lakeLevel();
    // Ceux qui meurent à la fin de la saison ont pêché et déposé : on lit la liste d'avant la saison.
    const before = [...copy.state.villagers];
    copy.step();
    for (const v of before) {
      const need = adults.get(v.id);
      if (need === undefined) continue;
      const l = v.last;
      this.forecastData.set(v.id, {
        actor: l.actor,
        caught: l.caught,
        need,
        surplus: l.surplus,
        share: l.share,
        owed: l.owed,
        paid: l.paid,
        gift: l.gift,
        deposited: l.deposited,
        payable: l.payable,
        restraint: l.restraint,
      });
      if (v.id !== this.playerId || !l.actor) continue;
      const m = copy.state.history.at(-1);
      const p = this.p;
      const factor = (m?.winter ? 1 - p.winterSeverity : 1) * (m?.leanYear ? 1 - p.leanYearSeverity : 1);
      this.perUnitData = p.maxCatch * density * factor;
    }
  }

  private endSeason(): void {
    this.lastWalked = this.walking;
    // Une saison vécue à pied sans aller pêcher : on ne pêche rien (fiche 0042). Le chef, seulement s'il devait pêcher.
    if (this.walking && this.player && this.casts === null && this.playerAdult && (!this.playerIsChief || this.chiefMustFish))
      this.sim.act({ kind: 'skipFishing' });
    this.advance();
    if (this.phase === 'alive') this.startSeason();
  }

  /**
   * Une saison commence : à pied aux premières fois (les premières saisons d'adulte, la première saison de chef),
   * rapide sinon ; un rendez-vous tous les cinq ans, au printemps ; puis la prévision de la saison.
   */
  private startSeason(): void {
    this.clock = 0;
    this.given = null;
    this.casts = null;
    this.wantsToSanction.clear();
    this.walking = false;
    this.walkReason = null;
    this.funeral = null;
    this.invitation = null;
    this.invitedFuneral = null;
    const v = this.player;
    if (!v) return;
    const p = this.p;
    const age = Math.floor(v.ageSeasons / p.seasonsPerYear);
    const spring = v.ageSeasons % p.seasonsPerYear === 0;
    if (this.playerIsChief && !this.chiefWalked) {
      this.walking = true;
      this.walkReason = 'firstChief';
      this.chiefWalked = true;
    } else if (this.playerAdult && !this.playerIsChief && this.firstWalks < LIFE_PACING.firstAdultWalks) {
      this.walking = true;
      this.walkReason = 'firstAdult';
      this.firstWalks++;
    } else if (!this.playerAdult && (LIFE_PACING.childDays as readonly number[]).includes(age) && (age === LIFE_PACING.winterChildDay ? this.winter : spring)) {
      // Une journée de l'enfance : le parent montre une règle du village.
      this.walking = true;
      this.walkReason = 'child';
      this.childDay(age);
    } else if (spring && this.playerAdult && age > p.adultAge && (age - p.adultAge) % LIFE_PACING.adultDayYears === 0) {
      // Une journée au village, si le joueur le veut (fiche 0044).
      this.invitation = { kind: 'day', text: { key: 'life.invite.day' } };
    }
    // L'enterrement d'un voisin ou d'un mort de faim : vécu si la journée se vit déjà, sinon une invitation, pas une
    // obligation (fiche 0044).
    let funeral = this.pendingFuneral;
    const invited = this.pendingInvitation;
    this.pendingInvitation = null;
    if (!funeral && invited) {
      if (this.walking) funeral = invited;
      else {
        this.invitedFuneral = invited;
        this.invitation = { kind: 'funeral', text: { key: 'life.invite.funeral', vars: { names: namesOf(invited.dead) } } };
      }
    }
    if (spring && age >= p.adultAge && (age - p.adultAge) % LIFE_PACING.rendezvousYears === 0 && age !== this.lastRendezvousAge) this.rendezvous(age);
    // Un enterrement : la journée s'ouvre au cimetière (fiche 0041). On enterre d'abord : les cartes de la saison
    // (devenir chef à la mort de son parent, un rendez-vous) attendent la fin de l'enterrement (fiche 0044).
    if (funeral) {
      this.funeral = { ...funeral, stage: 'gather' };
      this.pendingFuneral = null;
      this.walking = true;
      this.walkReason = 'funeral';
      this.afterFuneral.push(...this.cards.splice(0));
    }
    this.forecastSeason = -1;
  }

  /** Calcule une saison et en tire le récit. */
  private advance(): void {
    const sim = this.sim;
    const before = new Map(sim.state.villagers.map((v) => [v.id, { age: v.ageSeasons, life: v.lifespanYears }]));
    const snapshot = new Map(sim.state.villagers.map((v) => [v.id, { ...v, last: { ...v.last } }]));
    const chiefBefore = sim.state.chief?.id ?? null;
    const me = this.player;
    const wealthBefore = me?.wealth ?? 0;
    const need = this.need;
    const homes = sim.state.villagers.map((v) => v.home);
    const homeBefore = me?.home ?? null;
    this.lakeBefore = this.lakeLevel();
    this.granaryBefore = sim.state.granary;
    this.lastSeason = sim.step();
    this.lakeNow = this.lakeLevel();
    this.granaryNow = sim.state.granary;
    const now = sim.state.villagers.map((v) => v.home);
    if (Math.min(...now) < Math.min(...homes) || Math.max(...now) > Math.max(...homes)) this.map = this.buildMap();
    for (const v of sim.state.villagers) if (v.last.actor) this.lastShare.set(v.id, v.last.deposited);

    this.flows = this.granaryFlows();
    const lines = this.familyNews(before);
    // Une naissance fait fonder son foyer (fiche 0045) : le joueur s'installe dans sa propre maison, ou suit son parent.
    const moved = this.player && homeBefore !== null && this.player.home !== homeBefore ? this.player.home : null;
    if (moved !== null) {
      const fresh = !homes.includes(moved);
      const key = this.playerAdult ? (fresh ? 'life.news.ownHomeNew' : 'life.news.ownHome') : fresh ? 'life.news.movedNew' : 'life.news.moved';
      lines.push({ key, vars: { parent: villagerName(this.parentId ?? this.playerId), you: this.ageYears } });
    }
    const v = this.player;
    const deaths = this.bury(snapshot, before, chiefBefore);
    if (v && this.beforeFirstDay) {
      // Avant la première journée vécue, rien ne s'affiche : le parent le racontera ce matin-là.
      this.early.news.push(...lines);
      for (const o of sim.state.villagers)
        if (!before.has(o.id) && o.parentId !== null && o.parentId === this.parentId && o.id !== this.playerId) this.early.siblings.push(o.id);
      for (const [id, b] of before) {
        if (id === this.playerId || id === this.parentId || sim.state.villagers.some((o) => o.id === id)) continue;
        this.early.dead.push({ id, starved: (b.age + 1) / this.p.seasonsPerYear < b.life });
      }
    } else if (v && !this.lastWalked && lines.length > 0) this.notices.push([{ key: 'life.notice.title', vars: { age: this.ageYears } }, ...lines]);
    if (!v) {
      const b = before.get(this.playerId);
      this.deathAge = Math.floor((me?.ageSeasons ?? 0) / this.p.seasonsPerYear);
      this.starved = !!b && (b.age + 1) / this.p.seasonsPerYear < b.life;
      this.deathWealth = wealthBefore;
      this.deathSeason = sim.state.season;
      this.die();
      return;
    }
    if (sim.state.chief?.id === this.playerId) this.chiefSeasons++;
    lines.push(...this.villageNews(before));
    this.summary = this.summarize(v, need, [...lines, ...deaths]);
    this.news.push(...lines);
    this.graveMoments(v, wealthBefore);
  }

  /** Ce que la saison qui vient d'être calculée a fait au grenier. */
  private granaryFlows(): GranaryFlows | null {
    const m = this.lastSeason;
    if (!m) return null;
    const beforeSpoil = this.granaryBefore + m.deposited - m.chiefTake - m.relief;
    return {
      start: this.granaryBefore,
      deposited: m.deposited,
      chiefTake: m.chiefTake,
      relief: m.relief,
      missing: m.reliefUncovered,
      spoiled: Math.max(0, beforeSpoil - this.granaryNow),
      end: this.granaryNow,
    };
  }

  /**
   * Les morts de la saison (fiche 0041) : une tombe pour chacun ; un enterrement vécu à pied la saison suivante pour
   * ceux de la famille, des maisons voisines et les morts de faim (voir `LIFE_PACING`) ; un bandeau pour les autres.
   * Renvoie les lignes du bandeau (les morts de la famille sont déjà dits par `familyNews`).
   */
  private bury(snapshot: Map<number, Villager>, before: Map<number, { age: number; life: number }>, chiefBefore: number | null): Line[] {
    const s = this.sim.state;
    const p = this.p;
    const spy = p.seasonsPerYear;
    const alive = new Set(s.villagers.map((o) => o.id));
    const dead = [...snapshot.values()].filter((d) => !alive.has(d.id));
    if (dead.length === 0) return [];
    const starvedOf = (d: Villager) => {
      const b = before.get(d.id)!;
      return (b.age + 1) / spy < b.life;
    };
    const ageOf = (d: Villager) => Math.floor((d.ageSeasons + 1) / spy);
    const homes = [...new Set([...snapshot.values()].map((o) => o.home))].sort((a, b) => a - b);
    const adjacent = (a: number, b: number) => Math.abs(homes.indexOf(a) - homes.indexOf(b)) === 1;
    const living = [...snapshot.values()].filter((o) => alive.has(o.id));
    for (const d of dead)
      this.graves.push({
        id: d.id,
        parentId: d.parentId,
        ageYears: ageOf(d),
        starved: starvedOf(d),
        season: s.season,
        household: living.filter((o) => o.home === d.home).map((o) => o.id),
        neighbors: living.filter((o) => adjacent(o.home, d.home)).map((o) => o.id),
      });

    const me = snapshot.get(this.playerId);
    if (!me) return [];
    const attendees = (list: Villager[]) => this.mourners(list, snapshot, chiefBefore);
    if (!this.player) {
      // La mort du joueur : la caméra montre son enterrement, sans marcher.
      this.funeral = { dead: [this.playerId], attendees: attendees([me]), starved: this.starved, chiefDied: chiefBefore === this.playerId, title: { key: 'life.funeral.title', vars: { names: villagerName(this.playerId) } }, lines: [], stage: 'gather' };
      return [];
    }
    const others = dead.filter((d) => d.id !== this.playerId);
    const family = (d: Villager) =>
      d.id === me.parentId ||
      d.parentId === me.id ||
      (d.parentId !== null && d.parentId === me.parentId) ||
      (me.parentId !== null && d.id === snapshot.get(me.parentId)?.parentId) ||
      d.home === me.home;
    const age = ageOf(me);
    const anyFamily = others.some(family);
    const anyNear = others.some((d) => adjacent(d.home, me.home) || starvedOf(d));
    const cooled = s.season - this.lastFuneralSeason >= LIFE_PACING.funeralCooldown;
    // L'enterrement de la famille et celui du chef se vivent toujours (tout le village vient au second), comme, dans
    // l'enfance, celui d'un voisin ou d'un mort de faim ; adulte, ceux-là sont une invitation (fiche 0044).
    const chiefGone = chiefBefore !== null && others.some((d) => d.id === chiefBefore);
    const ofAge = age >= LIFE_PACING.funeralFromAge;
    const near = anyNear && cooled;
    if (ofAge && (anyFamily || chiefGone || (near && !isAdult(me, p)))) {
      this.lastFuneralSeason = s.season;
      this.pendingFuneral = this.funeralOf(others, attendees(others), starvedOf, ageOf, snapshot, chiefBefore);
      return [];
    }
    if (ofAge && near) {
      this.lastFuneralSeason = s.season;
      this.pendingInvitation = this.funeralOf(others, attendees(others), starvedOf, ageOf, snapshot, chiefBefore);
      return [];
    }
    // Pas d'enterrement vécu : un bandeau, sans répéter les morts de la famille (dites par `familyNews`).
    const told = others.filter((d) => !(d.id === me.parentId || d.parentId === me.id));
    const out: Line[] = [];
    const starved = told.filter(starvedOf);
    const old = told.filter((d) => !starvedOf(d));
    if (starved.length > 0) out.push({ key: 'life.notice.starved', vars: { n: starved.length, names: namesOf(starved.map((d) => d.id)) } });
    if (old.length > 0) out.push({ key: 'life.notice.died', vars: { n: old.length, names: namesOf(old.map((d) => d.id)) } });
    return out;
  }

  /**
   * Ceux qui viennent à l'enterrement : la famille des morts, les adultes des maisons voisines des leurs, le chef. Quand
   * on enterre le chef, tout le village vient.
   */
  private mourners(dead: Villager[], snapshot: Map<number, Villager>, chiefBefore: number | null): number[] {
    const s = this.sim.state;
    const p = this.p;
    const living = s.villagers;
    const deadIds = new Set(dead.map((d) => d.id));
    const homes = [...new Set([...snapshot.values()].map((o) => o.home))].sort((a, b) => a - b);
    const out: number[] = [];
    const add = (id: number | null | undefined) => {
      if (id === null || id === undefined || id === this.playerId || deadIds.has(id) || out.includes(id)) return;
      if (!living.some((o) => o.id === id)) return;
      out.push(id);
    };
    for (const d of dead) {
      add(d.parentId);
      for (const o of living) if (o.parentId === d.id || (d.parentId !== null && o.parentId === d.parentId)) add(o.id);
    }
    for (const d of dead) {
      const i = homes.indexOf(d.home);
      for (const h of [homes[i - 1], homes[i + 1]]) {
        if (h === undefined) continue;
        for (const o of living) if (o.home === h && isAdult(o, p)) add(o.id);
      }
    }
    add(s.chief?.id ?? chiefBefore);
    // L'enfant vient avec son parent.
    if (this.player && !isAdult(this.player, p)) add(this.parentId);
    const chiefDied = chiefBefore !== null && deadIds.has(chiefBefore);
    if (chiefDied) for (const o of living) add(o.id);
    return out.slice(0, chiefDied ? 40 : 12);
  }

  /** L'enterrement vécu : son titre, et ce que dit la carte, tiré du moteur, sans conclusion. */
  private funeralOf(
    dead: Villager[],
    attendees: number[],
    starvedOf: (d: Villager) => boolean,
    ageOf: (d: Villager) => number,
    snapshot: Map<number, Villager>,
    chiefBefore: number | null,
  ): Omit<Funeral, 'stage'> {
    const s = this.sim.state;
    const p = this.p;
    const lines: Line[] = [];
    const alive = (id: number | null) => id !== null && s.villagers.some((o) => o.id === id);
    const shown = dead.slice(0, 4);
    for (const d of shown) {
      const name = villagerName(d.id);
      if (starvedOf(d)) {
        lines.push({ key: 'life.funeral.starved', vars: { name, age: ageOf(d), n: p.starvationSeasons } });
        if (!isAdult(d, p) && d.parentId !== null && !alive(d.parentId)) lines.push({ key: 'life.funeral.orphan', vars: { name, parent: villagerName(d.parentId) } });
      } else lines.push({ key: 'life.funeral.old', vars: { name, age: ageOf(d) } });
      if (isAdult(d, p) && d.wealth >= 1) {
        const heirs = s.villagers.filter((o) => o.parentId === d.id);
        const wealth = Math.round(d.wealth);
        if (heirs.length === 1) lines.push({ key: 'life.funeral.heir', vars: { wealth, heir: villagerName(heirs[0]!.id) } });
        else if (heirs.length > 1) lines.push({ key: 'life.funeral.heirs', vars: { wealth, n: heirs.length, names: namesOf(heirs.map((h) => h.id), 6) } });
        else lines.push({ key: 'life.funeral.lost', vars: { name, wealth } });
      }
    }
    if (dead.length > shown.length) lines.push({ key: 'life.funeral.others', vars: { n: dead.length - shown.length } });
    const starved = dead.some(starvedOf);
    const f = this.flows;
    if (starved && f) {
      lines.push({ key: 'life.funeral.granary', vars: { start: Math.round(f.start), deposited: r1(f.deposited) } });
      if (chiefBefore !== null) {
        const chief = snapshot.get(chiefBefore);
        const caught = s.villagers.find((o) => o.id === chiefBefore)?.last.caught ?? 0;
        lines.push({ key: 'life.funeral.chiefTake', vars: { name: villagerName(chiefBefore), take: r1(f.chiefTake) } });
        if (chief && caught > 0) lines.push({ key: 'life.funeral.chiefFished', vars: { name: villagerName(chiefBefore), caught: r1(caught) } });
      }
      lines.push(f.missing >= 0.05 ? { key: 'life.funeral.reliefShort', vars: { relief: r1(f.relief), missing: r1(f.missing) } } : { key: 'life.funeral.relief', vars: { relief: r1(f.relief) } });
      const actors = s.villagers.filter((o) => o.last.actor && o.last.owed > 0);
      if (actors.length > 0) {
        const full = actors.filter((o) => o.last.paid >= o.last.owed - 0.01);
        lines.push({ key: 'life.funeral.due', vars: { due: s.history.at(-1)?.due ?? s.due, paid: full.length, n: actors.length } });
        const could = actors.filter((o) => o.last.paid < o.last.owed - 0.01 && o.last.payable >= o.last.owed - 0.01);
        if (could.length > 0) lines.push({ key: 'life.funeral.unpaid', vars: { names: namesOf(could.map((o) => o.id)) } });
      }
      const richest = s.villagers
        .filter((o) => isAdult(o, p) && o.wealth >= 1)
        .sort((a, b) => b.wealth - a.wealth || a.id - b.id)
        .slice(0, 3)
        .map((o) => `${villagerName(o.id)} (${Math.round(o.wealth)})`);
      if (richest.length > 0) lines.push({ key: 'life.funeral.richest', vars: { list: richest.join(', ') } });
      const first = dead.find(starvedOf)!;
      this.lastStarved = { id: first.id, granary: Math.round(f.start) };
    }
    if (attendees.length > 0) lines.push({ key: 'life.funeral.present', vars: { names: namesOf(attendees, 12) } });
    const chiefDied = chiefBefore !== null && dead.some((d) => d.id === chiefBefore);
    return { dead: dead.map((d) => d.id), attendees, starved, chiefDied, title: { key: chiefDied ? 'life.funeral.titleChief' : 'life.funeral.title', vars: { names: namesOf(dead.map((d) => d.id)) } }, lines };
  }

  private summarize(v: Villager, need: number, news: Line[]): SeasonSummary {
    const l = v.last;
    const m = this.lastSeason;
    const fines = l.sanctionsReceived + l.lakeSanctionsReceived;
    const lines: Line[] = [];
    const season = SEASONS[(this.sim.state.season - 1) % this.p.seasonsPerYear] ?? 'life.season.0';
    const chief = !l.actor && isAdult(v, this.p) && (this.sim.state.chief?.id === v.id || l.chiefTake > 0);
    const dueFish = l.owed;
    if (m?.winter) lines.push({ key: 'life.summary.winter' });
    if (m?.leanYear) lines.push({ key: 'life.summary.leanYear' });
    if (l.actor) {
      lines.push(
        l.surplus > 0
          ? { key: 'life.summary.fished', vars: { caught: r1(l.caught), need, surplus: r1(l.surplus) } }
          : { key: 'life.summary.fishedNoSurplus', vars: { caught: r1(l.caught), need } },
      );
      if (l.deposited > 0 || l.owed > 0) lines.push({ key: 'life.summary.gave', vars: { paid: r1(l.paid), due: l.owed, gift: r1(l.gift) } });
      if (l.relief > 0) lines.push({ key: 'life.summary.relief', vars: { relief: r1(l.relief) } });
    } else if (chief) {
      lines.push(l.chiefTake > 0 ? { key: 'life.summary.chief', vars: { take: r1(l.chiefTake), need } } : { key: 'life.summary.chiefEmpty', vars: { need } });
      if (l.caught > 0) lines.push({ key: 'life.summary.chiefFished', vars: { caught: r1(l.caught) } });
    } else {
      const parent = this.byId(this.parentId);
      lines.push(parent ? { key: 'life.summary.child', vars: { parent: villagerName(parent.id) } } : { key: 'life.summary.alone' });
    }
    if (l.hungry) lines.push({ key: 'life.summary.granaryShort' });
    if (fines > 0) lines.push({ key: 'life.summary.fined', vars: { n: fines, lost: fines * this.p.sanctionFine } });
    if (l.sanctionsGiven > 0) lines.push({ key: 'life.summary.sanctioned', vars: { n: l.sanctionsGiven, cost: l.sanctionsGiven * this.p.sanctionCost } });
    for (const o of this.sim.state.playerSanctions) {
      if (!o.applied) lines.push({ key: 'life.summary.sanctionRefused', vars: { name: villagerName(o.targetId) } });
    }
    if (v.hungerSeasons > 0) lines.push({ key: 'life.summary.hungry', vars: { n: v.hungerSeasons, max: this.p.starvationSeasons } });
    lines.push({ key: 'life.summary.state', vars: { wealth: r1(v.wealth), granary: Math.round(this.sim.state.granary), lake: pct(this.lakeLevel()) } });
    lines.push(...news);
    return {
      season: this.sim.state.season,
      ageYears: this.ageYears,
      actor: l.actor,
      chief,
      caught: l.caught,
      need,
      surplus: l.surplus,
      deposited: l.deposited,
      dueFish,
      paid: l.paid,
      gift: l.gift,
      relief: l.relief,
      chiefTake: l.chiefTake,
      hungry: l.hungry,
      fines,
      wealth: v.wealth,
      lines: [{ key: season }, ...lines],
    };
  }

  /** Naissances et morts dans la famille. */
  private familyNews(before: Map<number, { age: number; life: number }>): Line[] {
    const out: Line[] = [];
    const s = this.sim.state;
    const now = new Set(s.villagers.map((v) => v.id));
    const spy = this.p.seasonsPerYear;
    const age = this.player ? Math.floor(this.player.ageSeasons / spy) : this.deathAge;
    for (const [id, b] of before) {
      if (now.has(id) || id === this.playerId) continue;
      if (id !== this.parentId && !this.knownChildren.has(id)) continue;
      const died = Math.floor((b.age + 1) / spy);
      const starved = (b.age + 1) / spy < b.life;
      const key = id === this.parentId ? (starved ? 'life.news.parentStarved' : 'life.news.parentDied') : starved ? 'life.news.childStarved' : 'life.news.childDied';
      out.push({ key, vars: { name: villagerName(id), age: died, you: age } });
      this.knownChildren.delete(id);
    }
    for (const v of s.villagers) {
      if (!before.has(v.id) && v.parentId === this.playerId) {
        this.knownChildren.add(v.id);
        out.push({ key: 'life.news.birth', vars: { name: villagerName(v.id), you: age } });
      }
    }
    return out;
  }

  /** Mauvaises années, nouveaux venus, chefs. */
  private villageNews(before: Map<number, unknown>): Line[] {
    const out: Line[] = [];
    const s = this.sim.state;
    const history = s.history;
    const age = this.ageYears;
    if (history.at(-1)?.leanYear && !history.at(-2)?.leanYear) out.push({ key: 'life.news.leanYear', vars: { you: age } });
    if (history.at(-1)?.arrivals) {
      const names = s.villagers.filter((v) => !before.has(v.id) && v.parentId === null).map((v) => villagerName(v.id));
      if (names.length > 0) out.push({ key: 'life.news.arrivals', vars: { n: names.length, names: names.join(', '), you: age } });
    }
    const e = s.chiefEvent;
    if (e && e.chiefId !== this.playerId) {
      out.push({ key: `life.news.chief.${e.path}` as TextKey, vars: { name: villagerName(e.chiefId), k: this.p.chiefCandidates, you: age } });
      const term = this.chiefTerm('life.news.chiefTerm');
      if (term) out.push(term);
      if (e.rules) {
        out.push({ key: 'life.rules.due', vars: { due: e.rules.due } });
        out.push({ key: rulesKey(e.rules.granary, e.rules.lake, 'life.rules') });
      }
    }
    return out;
  }

  /**
   * Ce que dure la place du chef en place : un mandat, l'intérim jusqu'à la majorité de l'héritier, ou la coutume
   * qui la passe aux enfants (fiche 0032). Rien pour un chef qui vient de succéder à son parent.
   */
  private chiefTerm(prefix: 'life.news.chiefTerm' | 'life.card.chiefTerm'): Line | null {
    const s = this.sim.state;
    const c = s.chief;
    if (!c || c.path === 'heir') return null;
    if (c.awaitedHeirId != null) return { key: `${prefix}.interim`, vars: { heir: villagerName(c.awaitedHeirId) } };
    if (!Number.isFinite(c.until)) return { key: `${prefix}.lineage`, vars: { age: this.p.chiefHandoverAge } };
    return { key: `${prefix}.term`, vars: { years: Math.round((c.until - s.season) / this.p.seasonsPerYear) } };
  }

  private cooled(id: string): boolean {
    const last = this.lastCard.get(id);
    return last === undefined || this.sim.state.season - last >= LIFE_PACING.cooldown;
  }

  private push(card: Card): void {
    this.lastCard.set(card.id, this.sim.state.season);
    this.cards.push(card);
  }

  /** Les moments graves : une sanction reçue, la faim, un enfant possible, la place de chef. */
  private graveMoments(v: Villager, wealthBefore: number): void {
    const p = this.p;
    const l = v.last;
    const changeOrKeep: CardChoice[] = [
      { id: 'conduct', label: { key: 'life.card.changeConduct' } },
      { id: 'keep', label: { key: 'life.card.keep' } },
    ];

    if ((l.sanctionsReceived > 0 || l.lakeSanctionsReceived > 0) && this.cooled('sanctioned')) {
      const lake = l.sanctionsReceived === 0;
      const actors = this.sim.state.villagers.filter((a) => a.last.actor);
      const lines: Line[] = lake
        ? [{ key: 'life.card.sanctionedLake', vars: { mine: pct(l.restraint), avg: pct(mean(actors.map((a) => a.last.restraint))) } }]
        : [{ key: 'life.card.sanctionedGranary', vars: { paid: r1(l.paid), due: l.owed } }];
      const lost = (l.sanctionsReceived + l.lakeSanctionsReceived) * p.sanctionFine;
      const others = [...new Set(l.punishedBy.slice(1))].filter((id) => id !== l.punishedBy[0]);
      lines.push(
        others.length > 0
          ? { key: 'life.card.sanctionedCostMany', vars: { lost, cost: p.sanctionCost, names: namesOf(others) } }
          : { key: 'life.card.sanctionedCost', vars: { lost, cost: p.sanctionCost } },
      );
      lines.push({ key: 'life.card.sanctionedReserve', vars: { before: Math.round(wealthBefore), after: Math.round(v.wealth) } });
      this.push({ id: 'sanctioned', title: { key: 'life.card.sanctionedTitle' }, speaker: l.punishedBy[0], lines, choices: changeOrKeep });
    }

    if (v.hungerSeasons > 0 && this.cooled('hunger')) {
      this.push({
        id: 'hunger',
        title: { key: 'life.card.hungerTitle' },
        lines: [{ key: 'life.card.hunger', vars: { n: v.hungerSeasons, max: p.starvationSeasons, need: this.sim.need(v), granary: Math.round(this.sim.state.granary) } }],
        choices: this.playerIsChief ? [{ id: 'keep', label: { key: 'life.card.keep' } }] : changeOrKeep,
      });
    }

    // Plus de condition de réserve pour avoir un enfant (fiche 0031) : on demande une fois par chapitre en âge fertile.
    const fertile = this.fertile(v);
    const askAgain = this.childAnswer === null || (this.childAnswer === 'later' && this.childAskedAt !== this.rendezvousCount);
    if (fertile && askAgain) {
      this.childAskedAt = this.rendezvousCount;
      const answer = (a: 'yes' | 'later' | 'never') => () => {
        this.childAnswer = a;
        this.setConduct({ children: a === 'yes' });
      };
      this.push({
        id: 'child',
        title: { key: 'life.card.childTitle' },
        lines: [
          { key: 'life.card.child', vars: { upkeep: p.childConsumption, adult: p.adultAge } },
          { key: 'life.card.childOdds', vars: { odds: Math.round(1 / Math.max(p.birthProbability, 1e-9)), max: p.fertileAgeMax } },
        ],
        choices: [
          { id: 'yes', label: { key: 'life.card.childYes' }, run: answer('yes') },
          { id: 'later', label: { key: 'life.card.childLater' }, run: answer('later') },
          { id: 'never', label: { key: 'life.card.childNever' }, run: answer('never') },
        ],
      });
    }

    // Le village choisit le joueur : deux cartes à la suite, le dû puis les sanctions.
    const e = this.sim.state.chiefEvent;
    if (e && e.chiefId === this.playerId) {
      this.push({
        id: 'chief',
        title: { key: e.path === 'heir' ? 'life.card.chiefTitleHeir' : 'life.card.chiefTitle' },
        lines: [
          { key: `life.card.chief.${e.path}` as TextKey, vars: { k: p.chiefCandidates } },
          ...[this.chiefTerm('life.card.chiefTerm')].filter((l): l is Line => l !== null),
          { key: 'life.card.chiefLife', vars: { granary: Math.round(this.sim.state.granary) } },
          { key: 'life.card.chiefDue', vars: { due: this.due, max: p.dueAmountMax, need: p.consumption } },
          ...this.chiefFacts(),
        ],
        choices: dueChoices(p.dueAmountMax).map((due) => ({
          id: `due-${due}`,
          label: due > 0 ? { key: 'life.card.dueValue', vars: { due } } : { key: 'life.card.dueNone' },
          run: () => this.setRules(this.p.sanctionsEnabled, this.p.lakeSanctionsEnabled, due),
        })),
      });
      const set = (g: boolean, lake: boolean) => () => this.setRules(g, lake, this.sim.state.due);
      this.push({
        id: 'chiefRules',
        title: { key: 'life.card.chiefRulesTitle' },
        lines: [{ key: 'life.card.chiefRules', vars: { cost: p.sanctionCost, fine: p.sanctionFine } }],
        choices: [
          { id: 'none', label: { key: 'life.rules.choice.none' }, run: set(false, false) },
          { id: 'granary', label: { key: 'life.rules.choice.granary' }, run: set(true, false) },
          { id: 'lake', label: { key: 'life.rules.choice.lake' }, run: set(false, true) },
          { id: 'both', label: { key: 'life.rules.choice.both' }, run: set(true, true) },
        ],
      });
    }

    // Le joueur chef désigne son héritier : quand un de ses enfants devient adulte, s'il en a au moins deux (fiche 0032).
    if (this.playerIsChief) {
      const children = this.sim.state.villagers.filter((c) => c.parentId === this.playerId);
      const newlyAdult = children.filter((c) => isAdult(c, p) && !this.heirOffered.has(c.id));
      for (const c of newlyAdult) this.heirOffered.add(c.id);
      if (children.length >= 2 && newlyAdult.length > 0) {
        const eldest = [...children].sort((a, b) => b.ageSeasons - a.ageSeasons)[0]!;
        const heir = children.find((c) => c.id === this.sim.state.heirId) ?? eldest;
        const spy = p.seasonsPerYear;
        this.push({
          id: 'heir',
          title: { key: 'life.card.heirTitle' },
          lines: [{ key: 'life.card.heir', vars: { name: villagerName(heir.id), age: p.chiefHandoverAge } }],
          choices: [
            ...[...children]
              .sort((a, b) => b.ageSeasons - a.ageSeasons)
              .map((c) => ({
                id: `heir-${c.id}`,
                label: { key: 'life.card.heirChoice' as TextKey, vars: { name: villagerName(c.id), age: Math.floor(c.ageSeasons / spy) } },
                run: () => void this.sim.act({ kind: 'heir', heirId: c.id }),
              })),
            { id: 'keep', label: { key: 'life.card.heirKeep' } },
          ],
        });
      }
    }
  }

  /**
   * Des faits pour le choix du dû, sans conseil (fiche 0041) : le dernier mort de faim enterré et ce que gardait alors le
   * grenier ; ce que rapporterait chaque dû possible, par saison, avec les foyers d'aujourd'hui.
   */
  private chiefFacts(): Line[] {
    const p = this.p;
    const out: Line[] = [];
    const st = this.lastStarved;
    if (st) out.push({ key: 'life.card.chiefMemory', vars: { name: villagerName(st.id), granary: st.granary } });
    const households = this.adults().filter((v) => v.id !== this.playerId).length;
    const list = dueChoices(p.dueAmountMax)
      .filter((d) => d > 0)
      .map((d) => `${d} → ${d * households}`)
      .join(', ');
    out.push({ key: 'life.card.dueYield', vars: { n: households, list, need: Math.round(this.need) } });
    return out;
  }

  private openingCard(): Card {
    const parent = this.byId(this.parentId);
    const p = this.p;
    const name = parent ? villagerName(parent.id) : '—';
    const n = this.sim.state.villagers.length;
    const born = this.bornChild;
    const chief = this.sim.state.chief;
    const parentChief = parent !== undefined && chief?.id === parent.id;
    if (born) {
      // À la naissance, deux phrases : les règles s'apprennent dans les journées de l'enfance (fiche 0039).
      const first = LIFE_PACING.childDays[0];
      return {
        id: 'opening',
        title: { key: 'life.open.birthTitle' },
        lines: [
          { key: parentChief ? 'life.open.bornChief' : 'life.open.born', vars: { parent: name, n } },
          { key: 'life.open.passing', vars: { age: first } },
        ],
        choices: [{ id: 'go', label: { key: 'life.open.grow' } }],
      };
    }
    const lines: Line[] = [{ key: 'life.open.home', vars: { parent: name, n } }];
    // Le parent du joueur n'est chef dès la naissance que si la place passe aux enfants (fiche 0032).
    if (parentChief && p.hereditaryChief) lines.push({ key: 'life.open.chiefParent', vars: { parent: name, age: p.chiefHandoverAge } });
    lines.push(p.playerStartAge < p.adultAge ? { key: 'life.open.later', vars: { age: p.adultAge } } : { key: 'life.open.now' });
    lines.push({ key: 'life.open.granary', vars: { due: this.due } });
    lines.push({ key: 'life.open.goal' });
    return {
      id: 'opening',
      title: { key: 'life.open.title', vars: { age: this.ageYears } },
      lines,
      choices: [{ id: 'go', label: { key: 'life.open.go' } }],
    };
  }

  /**
   * Une journée de l'enfance (fiche 0039) : le parent dit une règle du village, et le joueur va la voir à pied. Tout ce
   * qui est dit vient de l'état de la partie. Sans parent en vie, c'est le village qui le dit.
   */
  private childDay(age: number): void {
    const parent = this.byId(this.parentId);
    const p = this.p;
    const days = LIFE_PACING.childDays;
    const lines: Line[] = [];
    if (age === days[0]) {
      // Les adultes des maisons d'à côté, hors de son foyer : un de chaque côté, le plus souvent.
      const home = this.player?.home;
      const near = this.sim.neighbors(this.playerId, 8).filter((v) => v.home !== home && isAdult(v, p)).slice(0, 2);
      lines.push(...this.memories());
      lines.push({ key: 'life.day.fish' });
      if (near.length >= 2) lines.push({ key: 'life.day.neighbors', vars: { a: villagerName(near[0]!.id), b: villagerName(near[1]!.id) } });
      else if (near.length === 1) lines.push({ key: 'life.day.neighbor', vars: { a: villagerName(near[0]!.id) } });
    } else if (age === days[1]) {
      lines.push({ key: 'life.day.granary', vars: { due: this.due } });
      lines.push({ key: 'life.day.granaryGo' });
    } else {
      if (this.winter) lines.push({ key: 'life.day.winter' });
      lines.push({ key: 'life.day.adult', vars: { age: p.adultAge } });
      lines.push({ key: rulesKey(p.sanctionsEnabled, p.lakeSanctionsEnabled, 'life.day.rules'), vars: { due: this.due } });
      if (parent && this.sim.state.chief?.id === parent.id && p.hereditaryChief) lines.push({ key: 'life.day.heir', vars: { age: p.chiefHandoverAge } });
    }
    this.firstDayDone = true;
    this.cards.push({
      id: 'childDay',
      title: { key: 'life.day.title', vars: { age } },
      ...(parent ? { speaker: parent.id } : {}),
      lines,
      choices: [{ id: 'go', label: { key: 'life.open.go' } }],
    });
  }

  /** Vrai si le villageois est en âge d'avoir un enfant. */
  private fertile(v: Villager): boolean {
    const age = v.ageSeasons / this.p.seasonsPerYear;
    return age >= this.p.fertileAgeMin && age <= this.p.fertileAgeMax;
  }

  /**
   * La ligne de conduite, dite en clair, pour rappeler ce qui s'appliquera dans les saisons rapides : rien pour un
   * enfant, seulement les enfants pour le chef, qui ne porte rien au grenier et ne pêche que ce qui lui manque.
   */
  conductLines(): Line[] {
    const c = this.conduct;
    if (!c || !this.playerAdult) return [];
    const children: Line = { key: c.children ? 'life.conduct.childrenYes' : 'life.conduct.childrenNo' };
    if (this.playerIsChief) return [children];
    const share: Line =
      c.share === 'neighbors'
        ? { key: 'life.conduct.shareNeighbors' }
        : c.gift > 0
          ? { key: 'life.conduct.shareGift', vars: { pct: pct(c.share), gift: pct(c.gift) } }
          : { key: 'life.conduct.shareValue', vars: { pct: pct(c.share) } };
    const fish: Line =
      c.restraint === 'neighbors'
        ? { key: 'life.conduct.fishNeighbors' }
        : { key: 'life.conduct.fishValue', vars: { casts: Math.round((1 - c.restraint) * LIFE_PACING.maxCasts), max: LIFE_PACING.maxCasts } };
    return [share, fish, children];
  }

  /** Les voisins dont on compare la conduite d'un rendez-vous à l'autre : ceux que le joueur observe, sinon ses deux plus proches. */
  private observedAround(): Villager[] {
    const k = Math.max(2, this.p.observedNeighbors);
    return this.sim.neighbors(this.playerId, k).filter((v) => v.id !== this.playerId && isAdult(v, this.p));
  }

  /**
   * Un rendez-vous, tous les cinq ans au printemps à partir de l'âge adulte : ce qui s'est passé depuis le précédent,
   * l'état du village, ce qui a changé chez les voisins et les enfants. On peut y revoir sa ligne de conduite, et le
   * chef ses règles.
   */
  private rendezvous(age: number): void {
    const v = this.player!;
    const first = this.rendezvousCount === 0;
    const lines: Line[] = [];
    if (this.news.length > 0) lines.push(...this.news.slice(-8));
    else lines.push({ key: first ? 'life.rdv.quietChildhood' : 'life.rdv.quiet' });
    lines.push({
      key: 'life.rdv.state',
      vars: { wealth: Math.round(v.wealth), n: this.sim.state.villagers.length, lake: pct(this.lakeLevel()), granary: Math.round(this.sim.state.granary), due: this.due },
    });
    // Ce qui a changé autour de toi : les voisins se comparent à ce qu'ils faisaient au rendez-vous précédent.
    const around = this.observedAround();
    for (const n of around) {
      const share = this.lastShare.get(n.id);
      if (share === undefined) continue;
      const before = this.previousShares.get(n.id);
      if (before === undefined) lines.push({ key: 'life.rdv.newNeighbor', vars: { name: villagerName(n.id), now: r1(share) } });
      else lines.push({ key: 'life.rdv.neighbor', vars: { name: villagerName(n.id), now: r1(share), before: r1(before), age: this.previousAge } });
    }
    const grown = this.sim.state.villagers.filter((c) => c.parentId === this.playerId && isAdult(c, this.p) && this.lastShare.has(c.id));
    for (const c of grown) lines.push({ key: 'life.rdv.grownChild', vars: { name: villagerName(c.id), now: r1(this.lastShare.get(c.id)!) } });
    this.previousShares = new Map(around.flatMap((n) => (this.lastShare.has(n.id) ? [[n.id, this.lastShare.get(n.id)!]] : [])));
    this.previousAge = age;
    this.news = [];
    this.lastRendezvousAge = age;
    this.rendezvousCount++;
    const choices: CardChoice[] = [];
    if (this.playerIsChief) {
      // Le chef ne porte rien au grenier et ne pêche que ce qui lui manque : de sa ligne de conduite, seuls les enfants comptent.
      choices.push({ id: 'rules', label: { key: 'life.rdv.rules' } });
      if (this.fertile(v)) choices.push({ id: 'conduct', label: { key: 'life.rdv.children' } });
    } else if (this.conductLearned) choices.push({ id: 'conduct', label: { key: 'life.card.changeConduct' } });
    // Tant que le joueur n'a rien fait de ses mains, sa ligne de conduite n'est pas encore apprise : il fait comme ses
    // voisins, et le rendez-vous le dit (fiche 0044).
    if (!this.playerIsChief && !this.conductLearned) lines.push({ key: 'life.rdv.notLearned' });
    choices.push({ id: 'go', label: { key: 'life.rdv.go' } });
    this.cards.push({ id: 'rendezvous', title: { key: 'life.open.title', vars: { age } }, lines, choices });
  }

  private die(): void {
    this.phase = 'dead';
    const heirs = this.sim.state.villagers.filter((v) => v.parentId === this.playerId);
    const lines: Line[] = [{ key: this.starved ? 'life.death.starved' : 'life.death.old', vars: { age: this.deathAge } }];
    lines.push(
      heirs.length > 0
        ? { key: 'life.death.heirs', vars: { wealth: Math.round(this.deathWealth), n: heirs.length } }
        : { key: 'life.death.noHeirs', vars: { wealth: Math.round(this.deathWealth) } },
    );
    this.cards.push({ id: 'death', title: { key: 'life.death.title' }, lines, choices: [{ id: 'epilogue', label: { key: 'life.death.go' }, run: () => this.epilogue() }] });
  }

  /** Après la mort : ce que deviennent la lignée et le village, décennie par décennie. */
  private epilogue(): void {
    const sim = this.sim;
    this.funeral = null;
    const spy = this.p.seasonsPerYear;
    const show = (x: number | null) => (x === null ? '—' : `${pct(x)} %`);
    const start = show(shareOver(sim.state.history.slice(-spy)));
    const lines: Line[] = [];
    for (let d = 1; d <= LIFE_PACING.epilogueDecades && !sim.state.extinct; d++) {
      const decade = sim.runYears(10);
      const lineage = sim.state.villagers.filter((v) => v.isPlayer);
      const vars = {
        years: d * 10,
        n: sim.state.villagers.length,
        heirs: lineage.length,
        share: show(shareOver(decade.slice(-spy))),
        start,
        due: sim.state.due,
        lake: pct(this.lakeLevel()),
        granary: Math.round(sim.state.granary),
      };
      lines.push({ key: lineage.length > 0 ? 'life.epilogue.lineage' : 'life.epilogue.noLineage', vars });
      const starved = decade.reduce((a, m) => a + m.starved, 0);
      if (starved > 0) lines.push({ key: 'life.epilogue.starved', vars: { n: starved } });
    }
    if (sim.state.extinct) lines.push({ key: 'life.epilogue.extinct' });
    lines.push({ key: 'life.epilogue.question' });
    this.lakeBefore = this.lakeNow = this.lakeLevel();
    this.granaryBefore = this.granaryNow = sim.state.granary;
    this.map = this.buildMap();
    this.phase = 'over';
    this.facts = lifeFacts({ sim, deathAge: this.deathAge, starved: this.starved, chiefSeasons: this.chiefSeasons, deathSeason: this.deathSeason, lake: this.lakeLevel() });
    this.cards.push({
      id: 'epilogue',
      title: { key: 'life.epilogue.title' },
      lines,
      choices: [
        { id: 'timeline', label: { key: 'life.epilogue.timeline' } },
        { id: 'replay', label: { key: 'life.epilogue.replay' } },
        { id: 'new', label: { key: 'life.epilogue.new' } },
      ],
    });
  }
}

/**
 * Les faits de la fin, côte à côte et sans classement (fiche 0032) : la liste est large, pour qu'aucun chiffre seul ne
 * devienne un but caché. Les libellés sont les mêmes d'une vie à l'autre, pour les comparer.
 */
function lifeFacts(s: {
  sim: Simulation;
  deathAge: number;
  starved: boolean;
  chiefSeasons: number;
  deathSeason: number;
  lake: number;
}): Fact[] {
  const st = s.sim.state;
  const p = st.params;
  const spy = p.seasonsPerYear;
  const starved = (from: number, to?: number) => st.history.slice(from, to).reduce((a, m) => a + m.starved, 0);
  const after = Math.floor((st.season - s.deathSeason) / spy);
  const decisions = new Set(st.journal.filter((e) => e.action.kind === 'rules').map((e) => e.season)).size;
  return [
    { label: 'life.fact.life', value: { key: s.starved ? 'life.fact.lifeStarved' : 'life.fact.lifeOld', vars: { age: s.deathAge } } },
    { label: 'life.fact.chiefYears', value: { key: 'life.fact.years', vars: { n: Math.floor(s.chiefSeasons / spy) } } },
    { label: 'life.fact.chiefDecisions', value: { key: 'life.fact.count', vars: { n: decisions } } },
    { label: 'life.fact.starvedLife', value: { key: 'life.fact.count', vars: { n: starved(0, s.deathSeason) } } },
    { label: 'life.fact.starvedAfter', value: { key: 'life.fact.inYears', vars: { n: starved(s.deathSeason), years: after } } },
    { label: 'life.fact.village', value: st.extinct ? { key: 'life.fact.extinct' } : { key: 'life.fact.people', vars: { n: st.villagers.length } } },
    { label: 'life.fact.descendants', value: { key: 'life.fact.count', vars: { n: st.villagers.filter((v) => v.isPlayer).length } } },
    { label: 'life.fact.lake', value: { key: 'life.fact.percent', vars: { pct: pct(s.lake) } } },
    { label: 'life.fact.granary', value: { key: 'life.fact.fish', vars: { n: Math.round(st.granary) } } },
    { label: 'life.fact.due', value: { key: 'life.fact.fish', vars: { n: st.due } } },
    { label: 'life.fact.sanctions', value: { key: rulesKey(p.sanctionsEnabled, p.lakeSanctionsEnabled, 'life.rules.choice') } },
  ];
}

/** La clé qui dit quelles sanctions sont autorisées, avec un préfixe : `${prefix}.none`, `.granary`, `.lake`, `.both`. */
function rulesKey(granary: boolean, lake: boolean, prefix: string): TextKey {
  const k = granary && lake ? 'both' : granary ? 'granary' : lake ? 'lake' : 'none';
  return `${prefix}.${k}` as TextKey;
}

/** Des noms, joints par des virgules ; au-delà de `max`, « … ». */
function namesOf(ids: readonly number[], max = 4): string {
  const names = ids.slice(0, max).map((id) => villagerName(id));
  return ids.length > max ? `${names.join(', ')}…` : names.join(', ');
}
