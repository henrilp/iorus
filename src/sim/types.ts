import type { SimParams } from './params';

export interface Villager {
  id: number;
  /** 0 = tout pour soi (I), 1 = tout pour le groupe (Us). Fixée à la naissance, bouge seulement par imitation. */
  disposition: number;
  /**
   * 0 = agit selon sa seule disposition, sans regarder les autres ;
   * 1 = règle entièrement sa conduite sur ce qu'il croit que font les autres.
   * Fixée à la naissance (héritée du parent avec une petite variation).
   */
  influence: number;
  /** Part de son surplus que le villageois croit que les autres portent au grenier. */
  beliefShare: number;
  /** Modération que le villageois croit que les autres ont au lac (1 = personne ne pêche au-delà de son besoin). */
  beliefRestraint: number;
  /** Mémoire des sanctions reçues pour avoir versé moins que le dû. */
  fearGranary: number;
  /** Mémoire des sanctions reçues pour avoir trop pêché. */
  fearLake: number;
  /** Réserve du foyer, en poissons (les claies de séchage devant sa porte). */
  wealth: number;
  /** Âge en saisons. */
  ageSeasons: number;
  /** Âge (en années) auquel il mourra de vieillesse. */
  lifespanYears: number;
  hungerSeasons: number;
  /** Revenu cumulé depuis le début de l'année (prise gardée, secours, part du chef, sanctions). Remis à zéro après l'imitation. */
  yearIncome: number;
  /** Saisons passées adulte depuis le début de l'année, pour ramener le revenu à une moyenne par saison. */
  yearSeasons: number;
  /** Parts du surplus versées dans l'année, aux saisons où il avait un surplus (pour désigner le plus généreux). */
  yearShare: number;
  /** Nombre de ces saisons. */
  yearShareSeasons: number;
  parentId: number | null;
  /**
   * Clé de ses tirages (fiche 0033) : elle vient de sa place au départ, de son rang parmi les enfants de son parent,
   * ou de son arrivée, jamais de l'ordre de création. Elle reste la même quand un choix du joueur change la partie.
   */
  rngKey: number;
  /** Nombre d'enfants qu'il a eus, pour donner sa clé au suivant. */
  childrenBorn: number;
  /**
   * Place de sa maison le long de la rive : un entier, négatif pour les maisons ajoutées au bout gauche.
   * Un enfant prend la place de son parent et s'installe donc juste à côté de lui. Les deux bouts de la rive
   * ne sont pas voisins (fiche 0031).
   */
  home: number;
  isPlayer: boolean;
  /** Dernière saison : ce qu'il a fait (pour la fiche et le rendu). */
  last: LastActions;
}

export interface LastActions {
  /** Vrai s'il a pêché et déposé cette saison (adulte et pas chef). */
  actor: boolean;
  /** Modération au lac : 0 = pêcher le plus possible, 1 = ne pêcher que le besoin de son foyer. */
  restraint: number;
  /** Effort de pêche, entre 0 et 1 (le besoin d'abord, puis 1 − modération sur le reste). */
  effort: number;
  caught: number;
  /** Ce qui reste de la prise une fois le foyer nourri pour la saison. */
  surplus: number;
  /** Part du surplus choisie. */
  share: number;
  /** Poissons portés au grenier. */
  deposited: number;
  /** Secours reçu du grenier pour son foyer. */
  relief: number;
  /** Ce que le grenier a donné au foyer du chef. */
  chiefTake: number;
  sanctionsGiven: number;
  /** Sanctions reçues pour le grenier. */
  sanctionsReceived: number;
  /** Sanctions reçues pour la pêche. */
  lakeSanctionsReceived: number;
  /** Qui l'a sanctionné cette saison, grenier et lac confondus (pour la fiche et les récits). */
  punishedBy: number[];
  /** Vrai s'il lui a manqué de quoi manger après le secours. */
  hungry: boolean;
}

export interface Traits {
  disposition: number;
  influence: number;
}

export type Composition =
  | ({ mode: 'uniform' } & Traits)
  | { mode: 'twoGroups'; shareA: number; groupA: Traits; groupB: Traits }
  | { mode: 'mix'; mean: Traits; spread: Traits };

export type PlayerProfile = Traits;

/**
 * Ce que le joueur a décidé pour son villageois quand il vit sa vie (fiche 0022).
 * « neighbors » : faire comme il croit que font ses voisins, c'est-à-dire suivre sa croyance.
 */
export interface PlayerConduct {
  /** Part du surplus portée au grenier, entre 0 et 1, ou « comme mes voisins ». */
  share: number | 'neighbors';
  /**
   * Modération au lac, entre 0 (pêcher le plus possible) et 1 (ne pêcher que le besoin de son foyer),
   * ou « comme mes voisins ». Comme pour les autres, le besoin du foyer est pêché d'abord.
   */
  restraint: number | 'neighbors';
  /** Vrai : la règle commune des naissances s'applique à lui. Faux : il n'aura pas d'enfant. */
  children: boolean;
}

export type SanctionDomain = 'granary' | 'lake';

/** Une décision du joueur. Elle s'applique à la saison suivante. */
export type PlayerAction =
  | { kind: 'conduct'; conduct: PlayerConduct }
  | { kind: 'sanction'; targetId: number; domain: SanctionDomain }
  /** Seulement s'il est chef : les sanctions autorisées au village et le dû (borné par `dueRateMax`). */
  | { kind: 'rules'; granary: boolean; lake: boolean; due: number }
  /** Seulement s'il est chef, avec la chefferie héréditaire : celui de ses enfants qui lui succédera. */
  | { kind: 'heir'; heirId: number };

/** Les chemins vers la place de chef (fiches 0026 et 0027). */
export type ChiefPath = 'eldest' | 'highestIncome' | 'mostGenerous' | 'heir';

export interface Chief {
  id: number;
  /** Le chemin tiré quand il a été choisi. */
  path: ChiefPath;
  /** Saison à partir de laquelle son mandat est fini (Infinity avec la chefferie héréditaire). */
  until: number;
  /** Chef d'intérim : l'héritier encore enfant qui prendra la place à sa majorité. */
  awaitedHeirId?: number | null;
}

/** Un changement de chef, ou de règles, survenu pendant la dernière saison. */
export interface ChiefEvent {
  chiefId: number;
  path: ChiefPath;
  /** Les sanctions autorisées et le dû après sa décision ; null si c'est le joueur, qui décide lui-même. */
  rules: { granary: boolean; lake: boolean; due: number } | null;
}

/** Le journal des choix : avec la graine et les réglages, il suffit à rejouer exactement la même vie. */
export interface JournalEntry {
  /** Saison écoulée au moment du choix (le choix vaut pour la saison suivante). */
  season: number;
  action: PlayerAction;
}

/** Ce qu'est devenue une sanction voulue par le joueur. */
export interface PlayerSanctionOutcome {
  targetId: number;
  domain: SanctionDomain;
  /** Faux si la cible n'était plus en faute, avait déjà reçu toutes ses amendes, ou si le joueur ne pouvait pas payer. */
  applied: boolean;
}

export interface SimConfig {
  seed: number;
  size: number;
  composition: Composition;
  /** Villageois du joueur conduit par la règle commune, avec les traits issus de l'intro (mode observateur). */
  player?: PlayerProfile;
  /**
   * Le joueur vit une vie : son villageois naît enfant d'un villageois de départ et suit ses choix (fiche 0022).
   * Prend le pas sur `player`.
   */
  life?: { conduct: PlayerConduct };
  params?: Partial<SimParams>;
}

export interface SeasonMetrics {
  season: number;
  year: number;
  /** Vrai pendant la dernière saison de l'année, l'hiver. */
  winter: boolean;
  /** Vrai pendant une mauvaise année. */
  leanYear: boolean;
  population: number;
  adults: number;
  meanWealth: number;
  /** Stock du lac en fraction de sa capacité. */
  lake: number;
  lakeDepleted: boolean;
  /** Poissons dans le grenier, à la fin de la saison. */
  granary: number;
  /** Le dû en vigueur. */
  due: number;
  hasChief: boolean;
  /** Prise moyenne d'un adulte qui pêche. */
  meanCatch: number;
  meanEffort: number;
  meanRestraint: number;
  /** Part de ceux qui pêchent qui ont un surplus. */
  withSurplus: number;
  /** Part moyenne du surplus portée au grenier, chez ceux qui en ont un. */
  meanShare: number;
  /** Part de ceux qui ont un surplus qui en versent moins que le dû moins l'écart de sanction. */
  belowDue: number;
  deposited: number;
  relief: number;
  chiefTake: number;
  /** Foyers qui ont eu besoin du secours, et ce que le grenier n'a pas pu leur donner. */
  reliefHouseholds: number;
  reliefUncovered: number;
  /** Personnes à qui il a manqué de quoi manger après le secours. */
  hungry: number;
  meanDisposition: number;
  meanInfluence: number;
  /** Répartition des dispositions de toute la population en 10 tranches de 0,1 (parts qui somment à 1). */
  dispositionBins: number[];
  /** Inégalités de patrimoine : Gini des réserves des adultes (âge et héritage compris). */
  wealthGini: number;
  /** Inégalités de revenu : Gini de ce que chaque adulte a gagné cette saison, avant les repas. */
  incomeGini: number;
  /** Sanctions de la saison, grenier et lac confondus. */
  sanctions: number;
  lakeSanctions: number;
  births: number;
  deaths: number;
  /** Morts de faim de la saison (comptées dans `deaths`). */
  starved: number;
  /** Nouveaux venus installés à la fin de la saison. */
  arrivals: number;
}

export interface SimState {
  params: SimParams;
  season: number;
  villagers: Villager[];
  lakeStock: number;
  lakeCapacity: number;
  /** Poissons gardés au grenier, d'une saison et d'une année sur l'autre. */
  granary: number;
  /** Le dû : part du surplus que chacun est censé porter au grenier. Fixé par le chef, sinon `dueRate`. */
  due: number;
  nextId: number;
  history: SeasonMetrics[];
  extinct: boolean;
  /** Le chef du village, s'il y en a un. */
  chief: Chief | null;
  /** Avec la chefferie héréditaire : le chef mort dont la place attend son héritier à la fin de l'année. */
  lastChiefId: number | null;
  /** L'héritier désigné du chef : le joueur au départ d'une vie, puis celui que le joueur chef choisit ; null : l'aîné. */
  heirId: number | null;
  /** Le chef choisi pendant la dernière saison, s'il y en a eu un. */
  chiefEvent: ChiefEvent | null;
  /** Saisons de mauvaise année qui restent, celle en cours comprise ; 0 sinon. */
  leanLeft: number;
  /** Le villageois que le joueur conduit, tant qu'il vit ; null sinon. */
  controlledId: number | null;
  /** Sa ligne de conduite actuelle. */
  conduct: PlayerConduct | null;
  journal: JournalEntry[];
  /** Les sanctions voulues par le joueur pendant la dernière saison, et leur sort. */
  playerSanctions: PlayerSanctionOutcome[];
}
