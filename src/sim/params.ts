/**
 * Paramètres du moteur. Chaque valeur est provisoire tant que sa source
 * n'est pas vérifiée dans docs/SOURCES.md. Le rôle, les bornes, le statut et la justification
 * de chacun sont dans paramSpec.ts.
 */
export interface SimParams {
  seasonsPerYear: number;

  // Le lac et la nourriture (fiche 0031)
  /** Pêche maximale d'un adulte par saison, effort plein et lac plein. */
  maxCatch: number;
  /** Capacité du lac, en poissons par villageois de départ. */
  lakeCapacityPerVillager: number;
  /** Taux de croissance logistique du lac, par saison. */
  lakeGrowth: number;
  /** En dessous de cette fraction de la capacité, le lac est épuisé (indicateur seulement). */
  lakeDepletedThreshold: number;
  /** Nourriture mangée par un adulte chaque saison. */
  consumption: number;
  /** Nourriture d'un enfant par saison, prise sur la réserve de son parent (ou la sienne s'il est orphelin). */
  childConsumption: number;
  startingWealth: number;
  /** Âge maximal des villageois au lancement (les âges sont tirés entre l'âge adulte et celui-ci). */
  initialMaxAge: number;
  /** Part de la prise perdue pendant la dernière saison de l'année, l'hiver. */
  winterSeverity: number;
  /** Probabilité, au début de chaque année, qu'une mauvaise année commence ; 0 = jamais. */
  leanYearProbability: number;
  /** Durée d'une mauvaise année, en saisons. */
  leanYearSeasons: number;
  /** Part de la prise perdue pendant une mauvaise année. */
  leanYearSeverity: number;

  // Le grenier
  /** Le dû : poissons que chaque foyer doit porter au grenier à chaque saison, quand aucun chef ne l'a fixé (fiche 0035). */
  dueAmount: number;
  /** Le dû le plus haut qu'un chef peut fixer, en poissons par foyer et par saison. */
  dueAmountMax: number;
  /**
   * Don le plus haut d'un villageois très généreux, en plus du dû, en part des repas de son foyer ; pris sur ce qui
   * reste une fois les repas, le dû et la réserve d'hiver assurés (fiche 0040).
   */
  giftShare: number;
  /** Réserve qu'un foyer veut avoir pour passer l'hiver, en saisons de ses repas (fiche 0040). */
  winterReserve: number;
  /** Ce qu'un villageois sans aucune modération pêche en plus de ce qu'il lui faut, en part des repas de son foyer (fiche 0040). */
  excessShare: number;
  /** Part des réserves et du grenier qui se perd chaque saison : insectes, moisissure, rancissement (fiche 0040). */
  spoilage: number;

  // Comportement
  /**
   * Pente de la coopération conditionnelle : un coopérateur conditionnel
   * rend un peu moins que ce qu'il voit les autres faire.
   */
  conditionalSlope: number;
  /** Poids donné aux nouvelles observations dans les croyances. */
  beliefLearningRate: number;
  /** Nombre de voisins le long de la rive que chacun observe ; 0 = tout le village (fiche 0023). */
  observedNeighbors: number;

  // Sanctions
  /** Sanctions contre ceux qui versent nettement moins que le dû. */
  sanctionsEnabled: boolean;
  /** Sanctions contre la surpêche, avec les mêmes coût, perte, écart et propension. */
  lakeSanctionsEnabled: boolean;
  /** Coût payé par celui qui sanctionne. */
  sanctionCost: number;
  /** Perte infligée au villageois sanctionné. */
  sanctionFine: number;
  /** Écart sous la norme (le dû, ou la modération moyenne) à partir duquel on peut être sanctionné. */
  sanctionGap: number;
  /** Probabilité de sanctionner pour une disposition de 1. */
  sanctionPropensity: number;
  /** Mémoire des sanctions reçues (décroissance par saison). */
  fearDecay: number;
  /** Peur à partir de laquelle on s'aligne complètement sur la norme. */
  fearSaturation: number;

  // Générations
  adultAge: number;
  lifeExpectancy: number;
  lifeExpectancySd: number;
  /** Saisons de faim consécutives avant la mort. */
  starvationSeasons: number;
  fertileAgeMin: number;
  fertileAgeMax: number;
  /** Probabilité annuelle d'avoir un enfant en âge fertile, sans condition de réserve. */
  birthProbability: number;
  /** Probabilité annuelle de se comparer à un autre villageois. */
  imitationProbability: number;
  /** Fraction de l'écart de disposition comblée en imitant. */
  imitationRate: number;
  /** Âge du villageois du joueur quand il commence sa vie (fiche 0022). */
  playerStartAge: number;
  /** Âge le plus haut de son parent à sa naissance, en plus de l'âge fertile maximal (fiche 0032). */
  playerParentAgeMax: number;
  /** Nombre d'enfants dans le village de départ, chacun avec un parent parmi les adultes de départ (fiche 0032). */
  initialChildren: number;
  /** Probabilité, à la fin de chaque année, que des nouveaux venus s'installent ; 0 = jamais (fiche 0025). */
  arrivalProbability: number;
  /** Nombre de nouveaux venus à chaque arrivée. */
  arrivalSize: number;
  /** Le village a un chef, qui fixe le dû et les sanctions (fiches 0026 et 0031). */
  chiefEnabled: boolean;
  /** Durée du mandat d'un chef, en années. */
  chiefTermYears: number;
  /** Nombre de premiers du chemin tiré parmi lesquels le chef est tiré au sort. */
  chiefCandidates: number;
  /** La place de chef passe du parent à l'enfant, sans mandat (fiche 0032). */
  hereditaryChief: boolean;
  /** Âge de l'héritier auquel le chef lui passe la place, s'il vit encore. */
  chiefHandoverAge: number;
}

export const DEFAULT_PARAMS: SimParams = {
  seasonsPerYear: 4,

  maxCatch: 40,
  lakeCapacityPerVillager: 200,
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

  dueAmount: 1,
  dueAmountMax: 4,
  giftShare: 0.1,
  winterReserve: 1,
  excessShare: 1,
  spoilage: 0.15,

  conditionalSlope: 0.9,
  beliefLearningRate: 0.4,
  observedNeighbors: 0,

  sanctionsEnabled: false,
  lakeSanctionsEnabled: false,
  sanctionCost: 1,
  sanctionFine: 3,
  sanctionGap: 0.1,
  sanctionPropensity: 0.3,
  fearDecay: 0.8,
  fearSaturation: 3,

  adultAge: 15,
  lifeExpectancy: 60,
  lifeExpectancySd: 8,
  starvationSeasons: 4,
  fertileAgeMin: 18,
  fertileAgeMax: 45,
  birthProbability: 0.05,
  imitationProbability: 0.1,
  imitationRate: 0.3,
  playerStartAge: 15,
  playerParentAgeMax: 45,
  initialChildren: 0,
  arrivalProbability: 0,
  arrivalSize: 5,
  chiefEnabled: false,
  chiefTermYears: 10,
  chiefCandidates: 3,
  hereditaryChief: false,
  chiefHandoverAge: 30,
};
