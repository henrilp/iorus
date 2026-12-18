/**
 * Registre des paramètres du moteur : la source unique de ce qui est montré au joueur
 * (labo, « Comment ça marche ? ») et de ce qui reste à sourcer.
 *
 * Le type `Record<keyof SimParams, ParamSpec>` oblige à décrire chaque paramètre :
 * en oublier un fait échouer la compilation.
 */
import type { SimParams } from './params';

export interface Text {
  fr: string;
  en: string;
}

/**
 * - `source` : valeur vérifiée dans une publication.
 * - `a-sourcer` : la littérature donne une valeur ou une forme, pas encore vérifiée.
 * - `hypothese` : choix de conception (équilibre du jeu, lisibilité), sans source directe.
 */
export type ParamStatus = 'source' | 'a-sourcer' | 'hypothese';

export type ParamGroup = 'time' | 'economy' | 'environment' | 'behavior' | 'sanctions' | 'generations';

export interface ParamSpec {
  group: ParamGroup;
  label: Text;
  help: Text;
  unit?: Text;
  min?: number;
  max?: number;
  step?: number;
  status: ParamStatus;
  /** Justification du choix, ou piste de source. */
  note?: Text;
  /**
   * Valeurs proposées au joueur dans les réglages simples, parmi lesquelles la valeur par défaut.
   * Le paramètre reste réglable librement dans le labo.
   */
  presets?: { label: Text; value: number }[];
}

export const GROUPS: { id: ParamGroup; label: Text }[] = [
  { id: 'environment', label: { fr: 'Le lac et les saisons', en: 'The lake and the seasons' } },
  { id: 'economy', label: { fr: 'Repas et grenier', en: 'Meals and granary' } },
  { id: 'behavior', label: { fr: 'Comportement', en: 'Behaviour' } },
  { id: 'sanctions', label: { fr: 'Sanctions et chef', en: 'Sanctions and chief' } },
  { id: 'generations', label: { fr: 'Générations', en: 'Generations' } },
  { id: 'time', label: { fr: 'Temps', en: 'Time' } },
];

export const STATUS_LABELS: Record<ParamStatus, Text> = {
  source: { fr: 'sourcé', en: 'sourced' },
  'a-sourcer': { fr: 'à sourcer', en: 'to be sourced' },
  hypothese: { fr: 'hypothèse', en: 'assumption' },
};

const FOOD: Text = { fr: 'poissons', en: 'fish' };
const PER_SEASON: Text = { fr: 'poissons / saison', en: 'fish / season' };
const YEARS: Text = { fr: 'ans', en: 'years' };
const SEASONS: Text = { fr: 'saisons', en: 'seasons' };
const PROBA: Text = { fr: 'probabilité', en: 'probability' };
const FRACTION: Text = { fr: 'fraction', en: 'fraction' };

/** Ce qui tient le dilemme du lac : le rapport entre la pêche maximale et la capacité, avec l'hiver (fiche 0031). */
const LAKE_NOTE: Text = {
  fr: 'Aucune source : ces valeurs sont choisies par mesure (fiche 0031, étape 2). Tout le dilemme du lac tient au rapport pêche maximale ÷ capacité par villageois, qui doit valoir environ 0,20 avec un hiver à 0,5 : en dessous, pêcher autant qu’on peut est aussi le mieux pour tous tant que le village n’a pas grandi ; au-dessus, le lac s’effondre dès le départ si tous pêchent au maximum. Avec 200 et 40, au départ, le plein effort de tous donne 0,82 fois la prise du meilleur effort commun, et le lac ne s’effondre à plein effort qu’au-delà de 1,27 fois le village de départ. La fenêtre est étroite : ce résultat dépend d’une valeur précise, non sourcée. L’exemple que donnait la fiche (24 et 150) ne fait aucun dilemme.',
  en: 'No source: these values are chosen by measurement (decision 0031, step 2). The whole lake dilemma rests on the ratio maximum catch ÷ capacity per villager, which must be about 0.20 with a winter at 0.5: below it, fishing as much as one can is also best for everyone as long as the village has not grown; above it, the lake collapses from the start if everyone fishes at most. With 200 and 40, at the start, full effort by all yields 0.82 times the catch of the best common effort, and the lake only collapses at full effort beyond 1.27 times the starting village. The window is narrow: this result depends on a precise, unsourced value. The example the decision gave (24 and 150) makes no dilemma.',
};

/** Ce qui tient l'équilibre entre ce que donne le lac et ce que mange un foyer (fiche 0031, cible 1). */
const BALANCE_NOTE: Text = {
  fr: 'Choisi avec la taille du lac et la pêche maximale : au meilleur effort commun, un adulte du village de départ pêche environ 15 poissons par saison, hiver compris, de quoi manger (8) et nourrir un enfant (3) avec un peu de reste (fiche 0031, cible 1). Le lac plafonne la population : il faut environ 160 poissons de capacité par villageois de départ pour nourrir durablement un adulte et un enfant.',
  en: 'Chosen together with lake size and maximum catch: at the best common effort, an adult of the starting village catches about 15 fish per season, winter included, enough to eat (8) and to feed a child (3) with a little left over (decision 0031, target 1). The lake caps the population: about 160 fish of capacity per starting villager are needed to feed an adult and a child durably.',
};

export const PARAM_SPECS: Record<keyof SimParams, ParamSpec> = {
  // --- Temps ---
  seasonsPerYear: {
    group: 'time',
    label: { fr: 'Saisons par an', en: 'Seasons per year' },
    help: {
      fr: 'Nombre de saisons dans une année ; la dernière est l’hiver. Pêche, dépôt au grenier et repas ont lieu chaque saison ; naissances, imitation et chef une fois par an. Le changer modifie le sens de tous les paramètres « par saison ».',
      en: 'Number of seasons in a year; the last one is winter. Fishing, deposits at the granary and meals happen every season; births, imitation and the chief once a year. Changing it changes the meaning of every “per season” parameter.',
    },
    unit: SEASONS,
    min: 1,
    max: 12,
    step: 1,
    status: 'hypothese',
  },

  // --- Le lac et les saisons ---
  lakeCapacityPerVillager: {
    group: 'environment',
    label: { fr: 'Taille du lac', en: 'Lake size' },
    help: {
      fr: 'Nombre maximal de poissons dans le lac, par villageois présent au départ. La capacité est fixée au lancement et ne grandit pas avec la population : c’est elle qui décide combien de gens le village peut nourrir.',
      en: 'Maximum number of fish in the lake, per villager present at the start. Capacity is set at launch and does not grow with the population: it decides how many people the village can feed.',
    },
    unit: { fr: 'poissons / villageois', en: 'fish / villager' },
    min: 0,
    max: 1000,
    step: 10,
    status: 'hypothese',
    presets: [
      { label: { fr: 'Petit lac', en: 'Small lake' }, value: 150 },
      { label: { fr: 'Lac moyen', en: 'Medium lake' }, value: 200 },
      { label: { fr: 'Grand lac', en: 'Large lake' }, value: 300 },
    ],
    note: {
      fr: `${LAKE_NOTE.fr} La taille du lac est le premier réglage du monde, laissé au joueur ; à pêche maximale égale, elle change aussi le moment où le dilemme apparaît (mesuré sur le lac seul, 30 pêcheurs au même effort). Petit lac (150) : le plein effort de tous vide le lac dès le départ. Lac moyen (200) : le dilemme existe dès le départ. Grand lac (300) : pêcher au maximum ne coûte rien au départ ; le lac ne s’effondre à plein effort qu’au-delà de 1,9 fois le village de départ, et le dilemme vient avec la croissance du village.`,
      en: `${LAKE_NOTE.en} Lake size is the first setting of the world, left to the player; with the same maximum catch, it also changes when the dilemma appears (measured on the lake alone, 30 fishers at the same effort). Small lake (150): full effort by all empties the lake from the start. Medium lake (200): the dilemma exists from the start. Large lake (300): fishing at most costs nothing at the start; the lake only collapses at full effort beyond 1.9 times the starting village, and the dilemma comes as the village grows.`,
    },
  },
  maxCatch: {
    group: 'environment',
    label: { fr: 'Pêche maximale', en: 'Maximum catch' },
    help: {
      fr: 'Ce que pêche en une saison, hors hiver, un villageois qui ne se modère pas du tout, quand le lac est plein. Sa prise baisse avec le stock : à moitié plein, il en attrape moitié moins (modèle de Schaefer). Un poisson vaut une unité de nourriture.',
      en: 'What a villager who shows no restraint at all catches in one season, outside winter, when the lake is full. Their catch falls with the stock: half full, they catch half as much (Schaefer model). One fish is worth one unit of food.',
    },
    unit: PER_SEASON,
    min: 0,
    max: 200,
    step: 1,
    status: 'hypothese',
    note: LAKE_NOTE,
  },
  lakeGrowth: {
    group: 'environment',
    label: { fr: 'Croissance du lac', en: 'Lake growth' },
    help: {
      fr: 'Vitesse à laquelle les poissons se reproduisent (croissance logistique) : rapide quand le lac est à moitié plein, lente quand il est presque vide ou presque plein. Sans hiver, le lac rend au plus 0,075 fois sa capacité par saison, quand le village prend chaque saison environ 13 % du stock ; au-delà de croissance ÷ (1 + croissance), soit 23 %, il ne se renouvelle plus.',
      en: 'How fast fish reproduce (logistic growth): fast when the lake is half full, slow when it is nearly empty or nearly full. Without winter, the lake yields at most 0.075 times its capacity per season, when the village takes about 13% of the stock each season; beyond growth ÷ (1 + growth), that is 23%, it no longer renews.',
    },
    unit: { fr: 'par saison', en: 'per season' },
    min: 0,
    max: 1,
    step: 0.05,
    status: 'a-sourcer',
    note: {
      fr: 'La croissance logistique et la prise proportionnelle à l’effort et au stock forment le modèle standard des ressources halieutiques (Schaefer, 1954) ; la valeur choisie est une hypothèse. Voir les décisions 0010 et 0031.',
      en: 'Logistic growth and a catch proportional to effort and stock form the standard fish-stock model (Schaefer, 1954); the chosen value is an assumption. See decisions 0010 and 0031.',
    },
  },
  lakeDepletedThreshold: {
    group: 'environment',
    label: { fr: 'Seuil « lac épuisé »', en: '“Depleted lake” threshold' },
    help: {
      fr: 'En dessous de cette fraction de sa capacité, le lac est compté comme épuisé. C’est un indicateur pour les courbes et les tests : il ne change rien à la simulation.',
      en: 'Below this fraction of its capacity, the lake counts as depleted. It is an indicator for charts and tests: it changes nothing in the simulation.',
    },
    unit: FRACTION,
    min: 0,
    max: 0.5,
    step: 0.01,
    status: 'hypothese',
  },
  winterSeverity: {
    group: 'environment',
    label: { fr: 'Rigueur de l’hiver', en: 'Harshness of winter' },
    help: {
      fr: 'Part de la prise perdue pendant la dernière saison de l’année, l’hiver. 0,5 : on pêche moitié moins. C’est l’hiver qui fait servir la réserve et le grenier.',
      en: 'Share of the catch lost during the last season of the year, winter. 0.5: one catches half as much. Winter is what makes the reserve and the granary useful.',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
    note: {
      fr: 'Pas une valeur observée. L’hiver resserre la fenêtre du dilemme du lac : avec 0,5, le rapport pêche maximale ÷ capacité par villageois doit valoir environ 0,20 ; sans hiver, la fenêtre va de 0,13 à 0,23 (fiche 0031).',
      en: 'Not an observed value. Winter narrows the window of the lake dilemma: with 0.5, the ratio maximum catch ÷ capacity per villager must be about 0.20; without winter, the window runs from 0.13 to 0.23 (decision 0031).',
    },
  },
  leanYearProbability: {
    group: 'environment',
    label: { fr: 'Mauvaises années', en: 'Lean years' },
    help: {
      fr: 'Probabilité qu’une mauvaise année commence au début d’une année : le poisson se fait rare et tout le monde pêche moins. 0 : jamais.',
      en: 'Probability that a lean year starts at the beginning of a year: fish become scarce and everyone catches less. 0: never.',
    },
    unit: PROBA,
    min: 0,
    max: 1,
    step: 0.01,
    status: 'hypothese',
    note: {
      fr: 'Désactivées par défaut : les faits stylisés se vérifient sans elles. Le jeu en propose 0,04 par an, environ deux dans une vie de 45 ans, pour qu’on en rencontre une ou deux. Ce n’est pas une fréquence observée. Elles remplacent la sécheresse (fiches 0024 et 0031).',
      en: 'Off by default: the stylised facts are checked without them. The game offers 0.04 per year, about two in a 45-year life, so that one meets one or two. This is not an observed frequency. They replace droughts (decisions 0024 and 0031).',
    },
    presets: [
      { label: { fr: 'Jamais', en: 'Never' }, value: 0 },
      { label: { fr: 'Parfois (environ deux par vie)', en: 'Sometimes (about two per life)' }, value: 0.04 },
    ],
  },
  leanYearSeasons: {
    group: 'environment',
    label: { fr: 'Durée d’une mauvaise année', en: 'Length of a lean year' },
    help: {
      fr: 'Nombre de saisons pendant lesquelles on pêche moins.',
      en: 'Number of seasons during which one catches less.',
    },
    unit: SEASONS,
    min: 1,
    max: 40,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Une année entière : assez pour qu’une réserve faible ne suffise plus, pas assez pour vider un village (fiches 0024 et 0031).',
      en: 'A whole year: long enough for a small reserve to run out, not long enough to empty a village (decisions 0024 and 0031).',
    },
  },
  leanYearSeverity: {
    group: 'environment',
    label: { fr: 'Force d’une mauvaise année', en: 'Strength of a lean year' },
    help: {
      fr: 'Part de la prise perdue pendant une mauvaise année. Elle s’ajoute à l’hiver : avec 0,5 et un hiver à 0,5, on ne prend qu’un quart en hiver.',
      en: 'Share of the catch lost during a lean year. It adds to winter: with 0.5 and a winter at 0.5, one only takes a quarter in winter.',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
    note: {
      fr: 'Moitié moins : au meilleur effort, la prise tombe sous ce que mange un adulte. Pêcher plus ne suffit plus ; il faut puiser dans sa réserve ou dans le grenier (fiches 0024 et 0031).',
      en: 'Half as much: at the best effort, the catch falls below what an adult eats. Fishing more is no longer enough; one must draw on one’s reserve or the granary (decisions 0024 and 0031).',
    },
  },

  // --- Repas et grenier ---
  consumption: {
    group: 'economy',
    label: { fr: 'Repas d’un adulte', en: 'Adult’s meals' },
    help: {
      fr: 'Poissons mangés par un adulte chaque saison. On les pêche d’abord ; si sa réserve et le secours du grenier ne suffisent pas, il a faim.',
      en: 'Fish eaten by an adult every season. They are caught first; if their reserve and the granary’s relief are not enough, they go hungry.',
    },
    unit: PER_SEASON,
    min: 0,
    max: 50,
    step: 0.5,
    status: 'hypothese',
    note: BALANCE_NOTE,
  },
  childConsumption: {
    group: 'economy',
    label: { fr: 'Repas d’un enfant', en: 'Child’s meals' },
    help: {
      fr: 'Poissons mangés par un enfant chaque saison, pris sur la réserve de son parent (ou sur la sienne s’il est orphelin ou si le parent n’a plus rien). Les enfants ne pêchent pas ; leurs repas comptent dans ce que le parent pêche d’abord et dans le secours.',
      en: 'Fish eaten by a child every season, taken from their parent’s reserve (or their own if orphaned or if the parent has nothing left). Children do not fish; their meals count in what the parent catches first and in the relief.',
    },
    unit: PER_SEASON,
    min: 0,
    max: 50,
    step: 0.5,
    status: 'hypothese',
    note: BALANCE_NOTE,
  },
  startingWealth: {
    group: 'economy',
    label: { fr: 'Réserve de départ', en: 'Starting reserve' },
    help: {
      fr: 'Poissons séchés que possède chaque villageois au lancement de la partie.',
      en: 'Dried fish each villager owns when the game starts.',
    },
    unit: FOOD,
    min: 0,
    max: 500,
    step: 1,
    status: 'hypothese',
  },
  dueAmount: {
    group: 'economy',
    label: { fr: 'Le dû', en: 'The due' },
    help: {
      fr: 'Poissons que chaque foyer doit porter au grenier à chaque saison, le même nombre pour tous. Il se paie sur ce qui reste une fois les repas de la saison assurés : le surplus, puis la réserve. Un chef le fixe pendant son mandat ; sans chef, il vaut ce réglage. Chacun en paie une part selon son envie ; la peur des sanctions pousse à le payer en entier. Est en faute celui qui paie nettement moins que le dû, qu’il ait pu payer ou non.',
      en: 'Fish every household must bring to the granary each season, the same number for all. It is paid from what remains once the season’s meals are secured: the surplus, then the reserve. A chief sets it during their term; without a chief, it is this setting. Everyone pays a share of it according to their willingness; fear of sanctions pushes them to pay it in full. Whoever pays clearly less than the due is at fault, whether they could pay or not.',
    },
    unit: FOOD,
    min: 0,
    max: 8,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Sans source. Un dû fixe par foyer plutôt qu’une part du surplus (fiche 0035) : personne dans un village ne connaît la prise et les repas des autres, alors qu’un nombre de poissons se vérifie à vue, et il pèse dans les mauvaises saisons. Valeur à choisir par la mesure du grenier, du secours et des morts de faim.',
      en: 'Without source. A fixed due per household rather than a share of the surplus (decision 0035): nobody in a village knows the others’ catch and meals, whereas a number of fish can be checked at a glance, and it weighs in bad seasons. Value to be chosen by measuring the granary, relief and starvation deaths.',
    },
  },
  dueAmountMax: {
    group: 'economy',
    label: { fr: 'Dû maximal', en: 'Maximum due' },
    help: {
      fr: 'Le dû le plus haut qu’un chef peut fixer, en poissons par foyer et par saison. Un chef non joueur fixe sa disposition × ce maximum, arrondi au poisson ; le joueur chef choisit entre 0 et ce maximum. Sans chef, sans effet.',
      en: 'The highest due a chief can set, in fish per household and per season. A non-player chief sets their disposition × this maximum, rounded to the fish; the player as chief chooses between 0 and this maximum. Without a chief, no effect.',
    },
    unit: FOOD,
    min: 0,
    max: 8,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Sans source. Un adulte mange 8 poissons par saison : le maximum doit laisser au chef un dû qui pèse vraiment, y compris un dû qui affame (fiche 0035).',
      en: 'Without source. An adult eats 8 fish per season: the maximum must leave the chief a due that really weighs, including one that starves (decision 0035).',
    },
  },
  giftShare: {
    group: 'economy',
    label: { fr: 'Don au grenier', en: 'Gift to the granary' },
    help: {
      fr: 'Don le plus haut d’un villageois très généreux, en plus du dû, en part des repas de son foyer. Il se prend sur ce qui reste de la prise une fois les repas, le dû payé et la réserve d’hiver assurés : on ne se prive pas pour donner. Chacun en donne une part selon la même envie que pour le dû ; la peur ne pousse pas le don, et ne pas donner n’est jamais une faute. Le joueur peut toujours donner un poisson s’il lui en reste un.',
      en: 'Highest gift of a very generous villager, on top of the due, as a share of their household’s meals. It is taken from what is left of the catch once meals, the due paid and the winter reserve are secured: nobody goes without in order to give. Everyone gives part of it with the same willingness as for the due; fear does not push the gift, and not giving is never an offence. The player can always give one fish if one remains.',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
    note: {
      fr: 'Sans source. Le grenier sert au secours : les généreux peuvent donner un peu plus que le dû, mais pas beaucoup plus (choix d’Henri, fiche 0035). Rapporté aux repas du foyer depuis la fiche 0040 : un dixième, c’est un peu moins d’un poisson par saison pour un adulte seul.',
      en: 'Without source. The granary is there for relief: generous people can give a little more than the due, but not much more (Henri’s choice, decision 0035). Measured against household meals since decision 0040: a tenth is a little under one fish per season for a single adult.',
    },
  },
  winterReserve: {
    group: 'economy',
    label: { fr: 'Réserve d’hiver', en: 'Winter reserve' },
    help: {
      fr: 'Réserve que chaque foyer veut avoir, en saisons de ses repas. Tant qu’elle n’est pas pleine, on pêche aussi pour la compléter, et on ne donne rien au grenier en plus du dû.',
      en: 'Reserve each household wants to have, in seasons of its meals. As long as it is not full, one also fishes to top it up, and gives nothing to the granary beyond the due.',
    },
    unit: SEASONS,
    min: 0,
    max: 4,
    step: 0.5,
    status: 'hypothese',
    note: {
      fr: 'Sans source chiffrée. L’hiver divise la pêche par deux : une saison de repas d’avance couvre un hiver. Les sociétés qui stockent le font surtout là où les saisons sont marquées (Testart 1982, voir docs/SOURCES.md).',
      en: 'No figure from a source. Winter halves the catch: one season of meals in advance covers a winter. Societies that store food mostly do so where seasons are marked (Testart 1982, see docs/SOURCES.md).',
    },
  },
  excessShare: {
    group: 'behavior',
    label: { fr: 'Pêche en trop', en: 'Overfishing' },
    help: {
      fr: 'Ce qu’un villageois sans aucune modération pêche en plus de ce qu’il lui faut (ses repas, le dû, sa réserve d’hiver), en part des repas de son foyer. Un villageois tout à fait modéré ne pêche que ce qu’il lui faut ; les autres, entre les deux, selon leur modération.',
      en: 'What a villager with no restraint at all catches beyond what they need (their meals, the due, their winter reserve), as a share of their household’s meals. A fully restrained villager catches only what they need; the others, in between, according to their restraint.',
    },
    unit: FRACTION,
    min: 0,
    max: 3,
    step: 0.25,
    status: 'hypothese',
    note: {
      fr: 'Sans source chiffrée. Un foyer qui produit pour lui-même s’arrête bien avant ce qu’il pourrait produire (Chayanov, Sahlins) ; dans les expériences sur les ressources communes, on prélève pourtant plus que l’optimum du groupe (Ostrom, Gardner et Walker). Le double de son besoin, au plus, est un choix d’Henri (fiche 0040). Voir docs/SOURCES.md.',
      en: 'No figure from a source. A household producing for itself stops well before what it could produce (Chayanov, Sahlins); yet in common-pool resource experiments, people take more than the group optimum (Ostrom, Gardner and Walker). Twice one’s need, at most, is Henri’s choice (decision 0040). See docs/SOURCES.md.',
    },
  },
  spoilage: {
    group: 'economy',
    label: { fr: 'Poisson perdu', en: 'Spoiled fish' },
    help: {
      fr: 'Part des réserves des foyers et du grenier qui s’abîme chaque saison, une fois les repas pris. Sans elle, ce qu’on ne mange pas s’accumulerait sans fin.',
      en: 'Share of household reserves and of the granary that spoils each season, once meals are eaten. Without it, whatever is not eaten would pile up forever.',
    },
    unit: FRACTION,
    min: 0,
    max: 0.5,
    step: 0.05,
    status: 'a-sourcer',
    note: {
      fr: 'La FAO indique que le poisson séché ou fumé artisanal se garde jusqu’à plusieurs mois, et se perd par les insectes, les rats, la moisissure et l’oxydation des graisses ; la part perdue par saison reste à chiffrer (FAO, Post-harvest losses in small-scale fisheries). Voir docs/SOURCES.md.',
      en: 'FAO states that artisanal dried or smoked fish keeps for up to several months and is lost to insects, rats, mould and fat oxidation; the share lost per season is still to be quantified (FAO, Post-harvest losses in small-scale fisheries). See docs/SOURCES.md.',
    },
  },
  initialMaxAge: {
    group: 'generations',
    label: { fr: 'Âge maximal au départ', en: 'Maximum starting age' },
    help: {
      fr: 'Au lancement, l’âge de chaque villageois est tiré au hasard entre l’âge adulte et cette valeur.',
      en: 'At launch, each villager’s age is drawn at random between adulthood and this value.',
    },
    unit: YEARS,
    min: 15,
    max: 90,
    step: 1,
    status: 'hypothese',
  },

  // --- Comportement ---
  conditionalSlope: {
    group: 'behavior',
    label: { fr: 'Pente de la coopération conditionnelle', en: 'Conditional cooperation slope' },
    help: {
      fr: 'Quand un villageois suit les autres (selon son influençabilité), il fait ce qu’il croit qu’ils font, multiplié par cette pente. En dessous de 1, il rend un peu moins que ce qu’il voit : c’est ce qui fait décliner la coopération dans un groupe sans règles.',
      en: 'When a villager follows others (according to their susceptibility to influence), they do what they believe others do, multiplied by this slope. Below 1, they give back a little less than they see: this is what makes cooperation decline in a group without rules.',
    },
    min: 0,
    max: 1.5,
    step: 0.05,
    status: 'hypothese',
    note: {
      fr: 'La forme est sourcée, la valeur non. Fischbacher et Gächter (2010, American Economic Review 100(1), p. 550 et 554) observent que la plupart des gens contribuent en fonction des autres mais un peu moins qu’eux (« sous la diagonale »). La pente moyenne qu’ils mesurent, tous profils confondus, passagers clandestins compris, est de 0,425 (p. 552). Ici, la pente ne s’applique qu’à la part influencée du comportement, les profiteurs étant représentés par une disposition basse : elle n’est donc pas directement comparable. 0,9 décrit des suiveurs plutôt fidèles ; aucune source ne donne la pente des seuls coopérateurs conditionnels. Avec 0,675, le village généreux verse nettement moins (voir la décision 0017).',
      en: 'The shape is sourced, the value is not. Fischbacher and Gächter (2010, American Economic Review 100(1), pp. 550 and 554) observe that most people contribute according to others but a little less than them (“below the diagonal”). The average slope they measure across all profiles, free riders included, is 0.425 (p. 552). Here, the slope applies only to the influenced part of behaviour, free riders being represented by a low disposition, so it is not directly comparable. 0.9 describes fairly faithful followers; no source gives the slope of conditional cooperators alone. With 0.675, the generous village contributes markedly less (see decision 0017).',
    },
  },
  beliefLearningRate: {
    group: 'behavior',
    label: { fr: 'Vitesse d’ajustement des croyances', en: 'Belief learning rate' },
    help: {
      fr: 'Poids donné à ce qu’on vient d’observer quand on révise ce qu’on croit des autres. 0 : on ne change jamais d’avis ; 1 : on ne retient que la dernière saison.',
      en: 'Weight given to what was just observed when updating what we believe about others. 0: never change one’s mind; 1: only remember the last season.',
    },
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
  },
  observedNeighbors: {
    group: 'behavior',
    label: { fr: 'Voisins observés', en: 'Observed neighbours' },
    help: {
      fr: 'Nombre de voisins sur lesquels chacun se fait une idée de ce que font les autres, au grenier comme au lac. Les plus proches le long de la rive, alternativement d’un côté et de l’autre ; au bout de la rive, tous du même côté. 0 : chacun voit tout le village.',
      en: 'Number of neighbours from whom each villager forms an idea of what others do, at the granary and the lake. The closest along the shore, alternately on either side; at the end of the shore, all on the same side. 0: everyone sees the whole village.',
    },
    min: 0,
    max: 20,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Désactivé par défaut (0) : le modèle vérifié par les faits stylisés est celui où chacun voit tout le village. Le jeu l’active pour que l’influence du joueur se voie là où elle agit. Sa valeur décide de la force de l’influence locale : elle devra être choisie pour ce que la recherche dit de la taille des réseaux qu’on observe, pas pour rendre le joueur plus puissant (fiches 0023 et 0029).',
      en: 'Off by default (0): the model checked by the stylised facts is the one where everyone sees the whole village. The game turns it on so that the player’s influence shows where it acts. Its value sets the strength of local influence: it must be chosen for what research says about the size of observed networks, not to make the player more powerful (decisions 0023 and 0029).',
    },
    presets: [
      { label: { fr: 'Tout le village', en: 'The whole village' }, value: 0 },
      { label: { fr: '2 voisins', en: '2 neighbours' }, value: 2 },
      { label: { fr: '6 voisins', en: '6 neighbours' }, value: 6 },
    ],
  },

  // --- Sanctions ---
  sanctionsEnabled: {
    group: 'sanctions',
    label: { fr: 'Sanctions entre villageois', en: 'Sanctions between villagers' },
    help: {
      fr: 'Autorise un villageois à payer pour faire perdre des poissons à un autre qui avait un surplus et en a porté au grenier nettement moins que le dû. La faute ne dépend pas de ce que font les autres. La surpêche a sa propre option de sanction.',
      en: 'Allows a villager to pay to make another one, who had a surplus and brought clearly less than the due to the granary, lose fish. The fault does not depend on what others do. Overfishing has its own sanction option.',
    },
    status: 'hypothese',
    note: {
      fr: 'Dans les jeux de bien public, la possibilité de sanctionner fait monter les contributions (Fehr et Gächter, 2000 et 2002). Ici, le grenier n’est pas un bien public à multiplicateur mais une assurance contre la faim : les faits qui en viennent sont des hypothèses, pas des faits observés (fiche 0031). Avec un dû, la norme ne glisse plus quand tout le monde verse moins ; la disposition peut en revanche descendre jusqu’au dû sans être punie.',
      en: 'In public goods games, the possibility of punishing raises contributions (Fehr and Gächter, 2000 and 2002). Here, the granary is not a public good with a multiplier but an insurance against hunger: the facts drawn from those games are assumptions, not observed facts (decision 0031). With a due, the norm no longer slides when everyone gives less; disposition can however fall down to the due without being punished.',
    },
  },
  chiefEnabled: {
    group: 'sanctions',
    label: { fr: 'Un chef pour le village', en: 'A chief for the village' },
    help: {
      fr: 'Le village a un chef, qui fixe le dû et décide quelles sanctions sont autorisées. Il est choisi par l’un de trois chemins tiré au hasard : l’âge, le revenu de l’année ou ce qu’on a apporté au grenier dans l’année. Pendant son mandat, il ne verse rien : le grenier nourrit son foyer en premier, et quand il ne suffit pas, le chef pêche ce qui manque (fiche 0042). Les deux options de sanctions ne valent alors qu’au départ ; le dû réglé vaut au départ et quand la place est libre.',
      en: 'The village has a chief, who sets the due and decides which sanctions are allowed. They are chosen through one of three paths drawn at random: age, the year’s income or what one brought to the granary during the year. During their term, they give nothing: the granary feeds their household first, and when it is not enough, the chief catches what is missing (record 0042). The two sanction options then only apply at the start; the set due applies at the start and while the place is empty.',
    },
    status: 'hypothese',
    note: {
      fr: 'Désactivé par défaut : les faits stylisés fixent eux-mêmes les sanctions, qu’un chef changerait. Trois chemins tirés au hasard plutôt qu’un seul, pour qu’aucun (le gain, la générosité, l’âge) ne soit présenté comme la voie vers le pouvoir (fiches 0026 et 0027). Un chef non joueur fixe le dû selon sa seule disposition, sans regarder son propre repas : un chef qui fixe un dû nul vide le grenier dont il mange, puis doit pêcher (fiches 0031 et 0042).',
      en: 'Off by default: the stylised facts set the sanctions themselves, which a chief would change. Three paths drawn at random rather than one, so that none (gain, generosity, age) is presented as the way to power (decisions 0026 and 0027). A non-player chief sets the due from their disposition alone, without looking at their own meals: a chief who sets a zero due empties the granary they eat from, then has to fish (decisions 0031 and 0042).',
    },
  },
  chiefTermYears: {
    group: 'sanctions',
    label: { fr: 'Mandat du chef', en: 'Chief’s term' },
    help: {
      fr: 'Nombre d’années avant qu’un nouveau chef soit choisi, si le chef n’est pas mort avant. Le même peut être choisi à nouveau, mais pas par le chemin des apports au grenier, puisqu’en place il ne verse rien.',
      en: 'Number of years before a new chief is chosen, unless the chief dies earlier. The same person can be chosen again, but not through the path of contributions to the granary, since in office they give nothing.',
    },
    unit: YEARS,
    min: 1,
    max: 100,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Dix ans : un chapitre de la vie du joueur, assez pour que les règles d’un chef aient le temps d’agir (fiche 0026).',
      en: 'Ten years: one chapter of the player’s life, long enough for a chief’s rules to have time to act (decision 0026).',
    },
  },
  chiefCandidates: {
    group: 'sanctions',
    label: { fr: 'Candidats par chemin', en: 'Candidates per path' },
    help: {
      fr: 'Le chef est tiré au sort parmi ce nombre de premiers du chemin tiré. 1 : le tout premier.',
      en: 'The chief is drawn at random among this many top people of the drawn path. 1: the very first.',
    },
    min: 1,
    max: 20,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Trois : avec le seul premier, le joueur qui verse beaucoup devenait chef deux fois plus souvent que les autres, parce qu’une part fixe dépasse presque tous les villageois. Avec les trois premiers et le revenu plutôt que la réserve, celui qui verse beaucoup et celui qui verse presque rien le deviennent à peu près aussi souvent (fiche 0027).',
      en: 'Three: with only the first, a player who gives a lot became chief twice as often as others, because a fixed share beats almost every villager. With the top three and income rather than reserve, the player who gives a lot and the one who gives almost nothing become chief about as often (decision 0027).',
    },
  },
  hereditaryChief: {
    group: 'sanctions',
    label: { fr: 'Chefferie héréditaire', en: 'Hereditary chiefdom' },
    help: {
      fr: 'Si le village a un chef, la place passe du parent à l’enfant, sans mandat. L’héritier est l’aîné des enfants vivants du chef, ou celui que le joueur chef a désigné. Le chef lui passe la place quand il atteint l’âge de la passation ; si le chef meurt avant, l’héritier adulte lui succède aussitôt, et un héritier encore enfant attend sa majorité pendant qu’un chef choisi par les trois chemins assure l’intérim. Sans héritier, un chef est choisi par les trois chemins et fonde une nouvelle lignée. Quand le joueur vit une vie, son parent est le chef dès le départ, et le joueur est son héritier désigné, même s’il a des aînés.',
      en: 'If the village has a chief, the place passes from parent to child, with no term. The heir is the chief’s eldest living child, or the one the player, as chief, has designated. The chief hands over when the heir reaches the handover age; if the chief dies earlier, an adult heir succeeds at once, and a heir who is still a child waits for adulthood while a chief chosen through the three paths acts in the interim. Without an heir, a chief is chosen through the three paths and founds a new line. When the player lives a life, their parent is the chief from the start, and the player is the designated heir, even with older siblings.',
    },
    status: 'hypothese',
    note: {
      fr: 'Désactivé par défaut. La vie jouée l’active pour que le joueur, enfant du chef, gouverne à coup sûr : c’est un choix de jeu, présenté comme la coutume de ce village, pas comme une évidence (fiches 0001 et 0032).',
      en: 'Off by default. The played life turns it on so that the player, the chief’s child, is sure to govern: a game choice, presented as this village’s custom, not as self-evident (decisions 0001 and 0032).',
    },
  },
  chiefHandoverAge: {
    group: 'sanctions',
    label: { fr: 'Âge de la passation', en: 'Handover age' },
    help: {
      fr: 'Avec la chefferie héréditaire, le chef passe la place à son héritier quand celui-ci atteint cet âge.',
      en: 'With a hereditary chiefdom, the chief hands the place over to the heir when the heir reaches this age.',
    },
    unit: YEARS,
    min: 15,
    max: 100,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Trente ans : une jeunesse d’une quinzaine d’années sous les règles du parent, puis une chefferie d’environ vingt-cinq ans, dans une vie d’une soixantaine d’années (fiche 0032).',
      en: 'Thirty: a youth of about fifteen years under the parent’s rules, then about twenty-five years as chief, in a life of about sixty (decision 0032).',
    },
  },
  lakeSanctionsEnabled: {
    group: 'sanctions',
    label: { fr: 'Sanctions contre la surpêche', en: 'Sanctions against overfishing' },
    help: {
      fr: 'Autorise un villageois à payer pour faire perdre des poissons à un autre qui pêche nettement plus que les autres (dont la modération est nettement inférieure à la moyenne). La modération ne porte que sur ce qu’on pêche au-delà du besoin de son foyer. Mêmes coût, perte, écart toléré et propension que pour le grenier ; une mémoire de la peur distincte.',
      en: 'Allows a villager to pay to make another one, who fishes clearly more than others (whose restraint is clearly below average), lose fish. Restraint only bears on what one catches beyond one’s household’s needs. Same cost, fine, tolerated gap and propensity as for the granary; a separate memory of fear.',
    },
    status: 'hypothese',
    note: {
      fr: 'Dans les expériences sur les ressources communes, la possibilité de sanctionner réduit la surexploitation (Ostrom, Walker et Gardner, 1992, à vérifier) ; la surveillance et les sanctions graduées font partie des principes d’Ostrom pour gérer un commun (1990). Voir les décisions 0011 et 0031. Les naissances étant sans condition, un lac mieux tenu nourrit plus d’enfants, et l’écart dû aux sanctions finit par se perdre dans la population : le fait se mesure sur les années 5 à 20.',
      en: 'In common-pool resource experiments, the possibility of sanctioning reduces overuse (Ostrom, Walker and Gardner, 1992, to be checked); monitoring and graduated sanctions are among Ostrom’s design principles for managing a commons (1990). See decisions 0011 and 0031. Births being unconditional, a better-kept lake feeds more children, and the gap due to sanctions ends up lost in the population: the fact is measured over years 5 to 20.',
    },
  },
  sanctionCost: {
    group: 'sanctions',
    label: { fr: 'Coût d’une sanction', en: 'Cost of a sanction' },
    help: {
      fr: 'Ce que paie celui qui sanctionne.',
      en: 'What the punisher pays.',
    },
    unit: FOOD,
    min: 0,
    max: 20,
    step: 0.5,
    status: 'hypothese',
    note: {
      fr: 'L’échelle est un choix : une sanction coûte un poisson, un huitième de ce que mange un adulte en une saison. Le rapport avec la perte infligée vient d’expériences (voir la perte infligée).',
      en: 'The scale is a choice: a sanction costs one fish, an eighth of what an adult eats in a season. Its ratio to the loss inflicted comes from experiments (see the loss inflicted).',
    },
  },
  sanctionFine: {
    group: 'sanctions',
    label: { fr: 'Perte infligée', en: 'Fine' },
    help: {
      fr: 'Ce que perd le villageois sanctionné.',
      en: 'What the punished villager loses.',
    },
    unit: FOOD,
    min: 0,
    max: 50,
    step: 0.5,
    status: 'a-sourcer',
    note: {
      fr: 'Trois fois le coût payé par celui qui sanctionne, comme dans Fehr et Gächter (2002, Nature 415, p. 137) : « Each point assigned cost the punished member 3 MUs and the punishing member 1 MU ». Cette expérience porte sur un bien public à multiplicateur, pas sur un stock partagé : la valeur est à vérifier pour une ressource commune, par exemple dans Ostrom, Walker et Gardner (1992), avant de redevenir sourcée (fiche 0031).',
      en: 'Three times the cost paid by the punisher, as in Fehr and Gächter (2002, Nature 415, p. 137): “Each point assigned cost the punished member 3 MUs and the punishing member 1 MU”. That experiment is about a public good with a multiplier, not a shared stock: the value is to be checked for a common-pool resource, for instance in Ostrom, Walker and Gardner (1992), before it becomes sourced again (decision 0031).',
    },
  },
  sanctionGap: {
    group: 'sanctions',
    label: { fr: 'Écart toléré', en: 'Tolerated gap' },
    help: {
      fr: 'On ne peut être sanctionné que si l’on est sous la norme d’au moins cet écart : au grenier, la part du dû qu’on n’a pas payée ; au lac, sa modération sous la moyenne de ceux qui pêchent (0,1 = 10 points). Il sert aussi à graduer les sanctions : au plus une amende par tranche de cet écart sous la norme (à 0, plus aucune limite).',
      en: 'One can only be punished if one is below the norm by at least this gap: at the granary, the share of the due one did not pay; at the lake, one’s restraint below the average of those who fish (0.1 = 10 points). It also grades sanctions: at most one fine per step of this gap below the norm (at 0, no limit at all).',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
  },
  sanctionPropensity: {
    group: 'sanctions',
    label: { fr: 'Propension à sanctionner', en: 'Propensity to punish' },
    help: {
      fr: 'Probabilité, chaque saison, qu’un villageois de disposition 1 sanctionne quelqu’un quand il y a une cible. Elle est multipliée par la disposition : un villageois de disposition 0 ne sanctionne jamais.',
      en: 'Probability, each season, that a villager with disposition 1 punishes someone when there is a target. It is multiplied by the disposition: a villager with disposition 0 never punishes.',
    },
    unit: PROBA,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
    note: {
      fr: 'Simplification : dans les expériences, certains sanctionnent aussi les généreux (punition antisociale, Herrmann, Thöni et Gächter 2008). Ce n’est pas modélisé en v1.',
      en: 'Simplification: in experiments, some people also punish generous contributors (antisocial punishment, Herrmann, Thöni and Gächter 2008). Not modelled in v1.',
    },
  },
  fearDecay: {
    group: 'sanctions',
    label: { fr: 'Mémoire des sanctions', en: 'Memory of sanctions' },
    help: {
      fr: 'Part de la « peur » d’être sanctionné qui reste d’une saison à l’autre (une peur pour le grenier, une pour le lac). 0,8 : la peur s’estompe de 20 % par saison sans nouvelle sanction.',
      en: 'Share of the “fear” of being punished that carries over from one season to the next (one fear for the granary, one for the lake). 0.8: fear fades by 20% per season without a new sanction.',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
  },
  fearSaturation: {
    group: 'sanctions',
    label: { fr: 'Seuil de dissuasion', en: 'Deterrence threshold' },
    help: {
      fr: 'Niveau de peur (en poissons perdus récemment) à partir duquel un villageois s’aligne complètement sur la norme : le dû au grenier, la modération qu’il croit être celle des autres au lac. En dessous, il s’aligne en partie. La peur ne pousse jamais au-delà de la norme.',
      en: 'Fear level (in fish recently lost) at which a villager fully aligns with the norm: the due at the granary, the restraint they believe others show at the lake. Below it, they partly align. Fear never pushes beyond the norm.',
    },
    unit: FOOD,
    min: 0.1,
    max: 50,
    step: 0.5,
    status: 'hypothese',
  },

  // --- Générations ---
  adultAge: {
    group: 'generations',
    label: { fr: 'Âge adulte', en: 'Adult age' },
    help: {
      fr: 'Âge à partir duquel on pêche, verse au grenier, sanctionne et mange sur sa propre réserve.',
      en: 'Age from which one fishes, gives to the granary, punishes and eats from one’s own reserve.',
    },
    unit: YEARS,
    min: 1,
    max: 30,
    step: 1,
    status: 'hypothese',
    note: {
      fr: '15 ans : le premier chapitre de la vie du joueur commence à 15 ans, et il y pêche dès sa première saison (fiche 0031). Un enfant met donc 15 ans à pêcher : la génération née dans l’abondance arrive quand le lac baisse déjà.',
      en: '15 years: the first chapter of the player’s life starts at 15, and they fish from their first season (decision 0031). A child thus takes 15 years to fish: the generation born in plenty arrives when the lake is already falling.',
    },
  },
  lifeExpectancy: {
    group: 'generations',
    label: { fr: 'Espérance de vie', en: 'Life expectancy' },
    help: {
      fr: 'Âge moyen de mort de vieillesse. Chaque villageois tire son âge de mort à la naissance, jamais avant l’âge adulte.',
      en: 'Average age of death from old age. Each villager draws their age of death at birth, never before adulthood.',
    },
    unit: YEARS,
    min: 20,
    max: 100,
    step: 1,
    status: 'hypothese',
  },
  lifeExpectancySd: {
    group: 'generations',
    label: { fr: 'Variabilité de l’espérance de vie', en: 'Life expectancy spread' },
    help: {
      fr: 'Écart type de l’âge de mort autour de l’espérance de vie.',
      en: 'Standard deviation of the age of death around life expectancy.',
    },
    unit: YEARS,
    min: 0,
    max: 30,
    step: 1,
    status: 'hypothese',
  },
  starvationSeasons: {
    group: 'generations',
    label: { fr: 'Résistance à la faim', en: 'Starvation tolerance' },
    help: {
      fr: 'Nombre de saisons de faim consécutives avant de mourir. Une saison où l’on mange à sa faim remet le compteur à zéro.',
      en: 'Number of consecutive hungry seasons before dying. A season with enough food resets the counter.',
    },
    unit: SEASONS,
    min: 1,
    max: 20,
    step: 1,
    status: 'hypothese',
  },
  fertileAgeMin: {
    group: 'generations',
    label: { fr: 'Début de l’âge fertile', en: 'Start of fertile age' },
    help: {
      fr: 'Âge à partir duquel on peut avoir un enfant. C’est aussi l’âge du villageois du joueur à son arrivée.',
      en: 'Age from which one can have a child. It is also the player’s villager’s age on arrival.',
    },
    unit: YEARS,
    min: 1,
    max: 60,
    step: 1,
    status: 'hypothese',
  },
  fertileAgeMax: {
    group: 'generations',
    label: { fr: 'Fin de l’âge fertile', en: 'End of fertile age' },
    help: {
      fr: 'Âge après lequel on n’a plus d’enfant.',
      en: 'Age after which one no longer has children.',
    },
    unit: YEARS,
    min: 1,
    max: 80,
    step: 1,
    status: 'hypothese',
  },
  birthProbability: {
    group: 'generations',
    label: { fr: 'Probabilité d’avoir un enfant', en: 'Probability of having a child' },
    help: {
      fr: 'Chaque année, probabilité qu’un adulte en âge fertile ait un enfant, quelle que soit sa réserve. L’enfant naît sans rien et mange sur la réserve de son parent. Ce qui freine le village, c’est la faim. Simplification : un enfant n’a qu’un parent.',
      en: 'Each year, probability that an adult of fertile age has a child, whatever their reserve. The child is born with nothing and eats from their parent’s reserve. What holds the village back is hunger. Simplification: a child has only one parent.',
    },
    unit: PROBA,
    min: 0,
    max: 1,
    step: 0.01,
    status: 'hypothese',
    note: {
      fr: 'Une valeur sur le fil, présentée comme telle (fiche 0031, mesurée dans un village mélangé sans dû) : à 0,04, le village grandit à peine (sa plus haute population vaut 1,45 fois le départ) ; à 0,05, il monte à 2,45 fois le départ, puis connaît souvent une famine ; à 0,06, la moitié des villages disparaît. C’est l’un des réglages les plus parlants du monde, et la valeur par défaut n’en est pas la bonne réponse.',
      en: 'A value on the edge, presented as such (decision 0031, measured in a mixed village without a due): at 0.04, the village barely grows (its highest population is 1.45 times the start); at 0.05, it rises to 2.45 times the start, then often suffers a famine; at 0.06, half the villages die out. It is one of the most telling settings of the world, and the default value is not the right answer to it.',
    },
  },
  imitationProbability: {
    group: 'generations',
    label: { fr: 'Probabilité d’imiter', en: 'Imitation probability' },
    help: {
      fr: 'Chaque année, probabilité qu’un adulte se compare à un autre adulte tiré au hasard, et rapproche sa disposition de la sienne si celui-ci a gagné davantage au cours de l’année. L’influençabilité n’est pas imitée.',
      en: 'Each year, probability that an adult compares themselves with another randomly drawn adult, and moves their disposition towards theirs if the other earned more over the year. Susceptibility to influence is not imitated.',
    },
    unit: PROBA,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
  },
  imitationRate: {
    group: 'generations',
    label: { fr: 'Force de l’imitation', en: 'Imitation strength' },
    help: {
      fr: 'Part de l’écart de disposition comblée quand on imite quelqu’un. 1 : on adopte entièrement sa disposition.',
      en: 'Share of the disposition gap closed when imitating someone. 1: one fully adopts their disposition.',
    },
    unit: FRACTION,
    min: 0,
    max: 1,
    step: 0.05,
    status: 'hypothese',
  },
  arrivalProbability: {
    group: 'generations',
    label: { fr: 'Nouveaux venus', en: 'Newcomers' },
    help: {
      fr: 'Probabilité, à la fin d’une année, que des gens venus d’ailleurs s’installent au village. 0 : jamais.',
      en: 'Probability, at the end of a year, that people from elsewhere settle in the village. 0: never.',
    },
    unit: PROBA,
    min: 0,
    max: 1,
    step: 0.01,
    status: 'hypothese',
    note: {
      fr: 'Désactivé par défaut : les faits stylisés se vérifient sans eux. Le jeu propose 0,03 par an, une ou deux arrivées dans une vie. Les nouveaux venus sont tirés comme les villageois de départ : le moteur ne leur prête aucun trait particulier. Leurs maisons prolongent la rive par ses deux bouts, et le lac ne grandit pas avec eux (fiches 0025 et 0031).',
      en: 'Off by default: the stylised facts are checked without them. The game offers 0.03 per year, one or two arrivals in a life. Newcomers are drawn like the starting villagers: the engine gives them no particular trait. Their houses extend the shore at both ends, and the lake does not grow with them (decisions 0025 and 0031).',
    },
    presets: [
      { label: { fr: 'Jamais', en: 'Never' }, value: 0 },
      { label: { fr: 'Parfois (une ou deux fois par vie)', en: 'Sometimes (once or twice per life)' }, value: 0.03 },
    ],
  },
  arrivalSize: {
    group: 'generations',
    label: { fr: 'Nombre de nouveaux venus', en: 'Number of newcomers' },
    help: {
      fr: 'Combien de personnes s’installent à chaque arrivée.',
      en: 'How many people settle at each arrival.',
    },
    min: 1,
    max: 50,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Cinq : assez pour qu’on les remarque dans un village de 30 à 90 habitants, sans le changer d’un coup (fiche 0025).',
      en: 'Five: enough to be noticed in a village of 30 to 90, without changing it at once (decision 0025).',
    },
  },
  playerParentAgeMax: {
    group: 'generations',
    label: { fr: 'Âge maximal du parent du joueur', en: 'Maximum age of the player’s parent' },
    help: {
      fr: 'Quand le joueur vit une vie, son parent est tiré parmi les villageois de départ qui avaient entre l’âge fertile minimal et cet âge à sa naissance (jamais plus que l’âge fertile maximal). S’il n’y en a aucun, c’est le plus jeune en âge d’avoir un enfant. Sans effet en mode observateur.',
      en: 'When the player lives a life, their parent is drawn among the starting villagers who were between the minimum fertile age and this age at their birth (never above the maximum fertile age). If there is none, it is the youngest of fertile age. No effect in observer mode.',
    },
    unit: YEARS,
    min: 18,
    max: 60,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Par défaut, l’âge fertile maximal : aucune restriction. La vie jouée le fixe à 25 ans, pour que le parent, chef du village, vive le plus souvent jusqu’aux 15 ans du joueur : il meurt avant dans 0 à 2 % des vies, contre 12 à 19 % pour un parent de 26 à 45 ans (fiche 0032, mesures du 2026-12-11).',
      en: 'By default, the maximum fertile age: no restriction. The played life sets it to 25, so that the parent, the village chief, usually lives until the player is 15: they die earlier in 0 to 2% of lives, against 12 to 19% for a parent aged 26 to 45 (decision 0032, measurements of 2026-12-11).',
    },
  },
  initialChildren: {
    group: 'generations',
    label: { fr: 'Enfants au départ', en: 'Children at the start' },
    help: {
      fr: 'Nombre d’enfants dans le village de départ, en plus des villageois adultes. Chacun a un âge tiré entre 0 et l’âge adulte, et un parent parmi les adultes de départ en âge de l’avoir eu. Il naît sans rien et mange sur la réserve de son parent. La capacité du lac compte aussi ces enfants, qui pêcheront bientôt.',
      en: 'Number of children in the starting village, in addition to the adult villagers. Each has an age drawn between 0 and adulthood, and a parent among the starting adults old enough to have had them. They start with nothing and eat from their parent’s reserve. The lake’s capacity also counts these children, who will soon fish.',
    },
    min: 0,
    max: 100,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'Aucun par défaut, comme avant. La vie jouée en met pour que le joueur ait des gens de son âge : dans un village de 12 adultes sans enfants, il n’en a aucun à 3 ans près dans un quart des vies (fiche 0032).',
      en: 'None by default, as before. The played life adds some so that the player has people their age: in a village of 12 adults without children, they have none within 3 years in a quarter of lives (decision 0032).',
    },
  },
  playerStartAge: {
    group: 'generations',
    label: { fr: 'Âge du joueur au début de sa vie', en: 'Player’s age at the start of their life' },
    help: {
      fr: 'Quand le joueur vit une vie, son villageois commence à cet âge, enfant d’un villageois de départ. Sans effet en mode observateur.',
      en: 'When the player lives a life, their villager starts at this age, as the child of a starting villager. No effect in observer mode.',
    },
    unit: YEARS,
    min: 0,
    max: 60,
    step: 1,
    status: 'hypothese',
    note: {
      fr: 'L’âge adulte : le joueur pêche dès la première saison de sa vie (fiches 0020 et 0031).',
      en: 'Adult age: the player fishes from the first season of their life (decisions 0020 and 0031).',
    },
  },
};
