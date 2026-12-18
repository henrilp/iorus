/**
 * Les règles du moteur, dans l'ordre où elles s'exécutent, écrites pour être lues.
 * Ce texte doit décrire exactement src/sim/engine.ts et src/sim/behavior.ts :
 * toute modification du moteur s'accompagne d'une modification ici.
 * Un test vérifie que chaque paramètre apparaît dans au moins une règle.
 */
import type { SimParams } from './params';
import type { Text } from './paramSpec';

export type RulePhase = 'setup' | 'season' | 'year';

export interface Rule {
  id: string;
  phase: RulePhase;
  title: Text;
  text: Text;
  /** Formule en notation lisible ; les noms entre crochets sont des paramètres. */
  formula?: string;
  params: (keyof SimParams)[];
}

export const PHASES: { id: RulePhase; label: Text }[] = [
  { id: 'setup', label: { fr: 'Au lancement', en: 'At launch' } },
  { id: 'season', label: { fr: 'Chaque saison, dans cet ordre', en: 'Every season, in this order' } },
  { id: 'year', label: { fr: 'À la fin de chaque année', en: 'At the end of every year' } },
];

export const RULES: Rule[] = [
  // --- Lancement ---
  {
    id: 'chance',
    phase: 'setup',
    title: { fr: 'Le hasard', en: 'Chance' },
    text: {
      fr: 'Tout le hasard du moteur vient de la graine : même graine, mêmes réglages et mêmes choix donnent la même partie. Chaque tirage a sa clé : ce qu’il tire (une naissance, une durée de vie, une mauvaise année…), pour qui et à quelle saison. Il ne dépend que de la graine et de cette clé, pas des tirages faits avant lui. Un villageois garde la même clé d’une partie à l’autre : celle de sa place au départ, de son rang parmi les enfants de son parent, ou de son arrivée. Si le joueur change un choix, les mauvaises années tombent aux mêmes saisons, et qui existe dans les deux parties y a la même durée de vie ; seules les conséquences de son choix diffèrent. Le tirage du village de départ, qui ne dépend d’aucun choix, se fait en une seule suite. Les tirages selon une loi normale sont calculés par les seules opérations que tous les navigateurs font de la même façon : une partie est la même, au bit près, sur toutes les machines.',
      en: 'All of the engine’s chance comes from the seed: the same seed, settings and choices give the same game. Each draw has its own key: what it draws (a birth, a lifespan, a lean year…), for whom and in which season. It depends only on the seed and that key, not on earlier draws. A villager keeps the same key from one game to another: that of their starting place, their rank among their parent’s children, or their arrival. If the player changes a choice, lean years fall in the same seasons, and whoever exists in both games has the same lifespan there; only the consequences of the choice differ. The starting village, which depends on no choice, is drawn in a single sequence. Draws from a normal distribution are computed using only operations that every browser performs the same way: a game is the same, bit for bit, on every machine.',
    },
    formula: 'tirage = générateur(empreinte(graine, ce qu’on tire, clé du villageois, saison…))',
    params: [],
  },
  {
    id: 'population',
    phase: 'setup',
    title: { fr: 'La population de départ', en: 'The starting population' },
    text: {
      fr: 'Chaque villageois reçoit deux traits, selon la composition choisie (tous pareils, deux profils de départ, ou un mélange tiré au hasard autour d’une moyenne ; les « profils » ne sont pas des groupes : personne ne sait à quel profil appartient l’autre, et les profils se mélangent dès la première génération). Sa disposition va de 0 (tout pour soi, I) à 1 (tout pour le groupe, Us) : c’est ce qu’il ferait s’il ne regardait personne. Son influençabilité va de 0 (il ne regarde pas les autres) à 1 (il règle entièrement sa conduite sur eux). Il tire son âge de mort, jamais avant l’âge adulte, puis son âge, au hasard entre l’âge adulte et l’âge maximal de départ, et il reçoit la réserve de départ. S’il y a des enfants au départ, chacun tire son âge entre 0 et l’âge adulte et un parent parmi les adultes de départ qui avaient l’âge fertile à sa naissance ; il hérite de ses traits, naît sans rien, mange sur la réserve de son parent et vit dans sa maison. Les maisons font un arc le long d’une rive du lac, dans l’ordre des villageois. Hypothèse de départ : chacun croit que les autres lui ressemblent (sa croyance initiale sur les autres est égale à sa propre disposition).',
      en: 'Each villager gets two traits, according to the chosen composition (all alike, two starting profiles, or a random mix around an average; “profiles” are not groups: nobody knows which profile anyone else belongs to, and profiles blend from the first generation). Their disposition goes from 0 (all for oneself, I) to 1 (all for the group, Us): what they would do if they watched nobody. Their susceptibility to influence goes from 0 (ignores others) to 1 (fully adjusts to them). They draw their age of death, never before adulthood, then their age, at random between adulthood and the maximum starting age, and they get the starting reserve. If there are children at the start, each draws an age between 0 and adulthood and a parent among the starting adults who were of fertile age at their birth; they inherit the parent’s traits, start with nothing, eat from the parent’s reserve and live in the parent’s house. The houses form an arc along one shore of the lake, in the order of the villagers. Starting assumption: everyone believes others are like them (their initial belief about others equals their own disposition).',
    },
    formula: 'âge de mort = max([adultAge], normale([lifeExpectancy], [lifeExpectancySd])) ; âge ~ uniforme([adultAge], [initialMaxAge]) ; réserve = [startingWealth] ; croyances = disposition ; [initialChildren] enfants : âge ~ uniforme(0, [adultAge]), parent tiré parmi les adultes de départ dont l’âge moins celui de l’enfant est entre [fertileAgeMin] et [fertileAgeMax]',
    params: ['adultAge', 'initialMaxAge', 'startingWealth', 'lifeExpectancy', 'lifeExpectancySd', 'initialChildren', 'fertileAgeMin', 'fertileAgeMax'],
  },
  {
    id: 'player',
    phase: 'setup',
    title: { fr: 'Le villageois du joueur', en: 'The player’s villager' },
    text: {
      fr: 'Deux façons de l’inclure. En observateur, il remplace le premier villageois : il arrive jeune adulte, au début de l’âge fertile, avec la disposition et l’influençabilité issues de l’intro (sa réciprocité mesure son influençabilité), et suit ensuite la règle commune. Quand le joueur vit sa vie, il naît à part : enfant d’un villageois de départ qui l’a eu entre l’âge fertile minimal et un âge maximal réglé (sinon le plus jeune en âge d’avoir un enfant), il commence à un âge choisi, sans réserve, avec les traits de son parent, et sa maison est celle de son parent. Ses choix remplacent alors la règle commune (voir les étapes 2, 3 et 4, le chef et les naissances). Ses traits ne décident plus de rien pour lui : ils sont tenus à jour à partir de ce qu’il fait réellement, et ce sont eux que ses enfants héritent et que les autres imitent. Ses saisons de chef, où il ne verse rien, n’y comptent pas. Ses choix sont inscrits dans un journal : la graine, les réglages et le journal redonnent exactement la même vie. Avec la chefferie héréditaire, son parent est le chef du village dès le départ, et le joueur est son héritier désigné, même s’il a des aînés. Dans les deux cas, ses descendants sont marqués pour qu’on puisse suivre sa lignée.',
      en: 'Two ways to include them. As an observer, they replace the first villager: they arrive as a young adult, at the start of fertile age, with the disposition and susceptibility to influence measured in the intro (their reciprocity measures their susceptibility), then follow the common rule. When the player lives their life, they are born separately: as the child of a starting villager who had them between the minimum fertile age and a set maximum age (otherwise the youngest of fertile age), they start at a chosen age, with no reserve, their parent’s traits, and their parent’s house. Their choices then replace the common rule (see steps 2, 3 and 4, the chief and births). Their traits no longer decide anything for them: they are kept up to date from what they actually do, and they are what their children inherit and what others imitate. Their seasons as chief, when they give nothing, do not count. Their choices are written to a journal: seed, settings and journal give back exactly the same life. With a hereditary chiefdom, their parent is the village chief from the start, and the player is the designated heir, even with older siblings. In both cases, their descendants are marked so their lineage can be followed.',
    },
    formula:
      'vie jouée : âge de départ = [playerStartAge] ; parent tiré parmi les villageois âgés de [fertileAgeMin] + [playerStartAge] à min([fertileAgeMax], [playerParentAgeMax]) + [playerStartAge] (sinon le plus jeune d’au moins [fertileAgeMin] + [playerStartAge] ans, sinon le plus âgé) ; avec [hereditaryChief], ce parent est chef et le joueur son héritier désigné ; réserve = 0 ; disposition = (part du dû choisie moyenne, aux saisons où le dû n’était pas nul + modération moyenne) ÷ 2, sur les saisons où il a pêché ; influençabilité = part de ses choix « comme mes voisins »',
    params: ['fertileAgeMin', 'fertileAgeMax', 'playerStartAge', 'playerParentAgeMax', 'hereditaryChief'],
  },
  {
    id: 'lake-setup',
    phase: 'setup',
    title: { fr: 'Le lac et le grenier', en: 'The lake and the granary' },
    text: {
      fr: 'Le lac commence plein. Sa capacité est fixée au lancement selon la taille du village de départ, enfants de départ compris, et ne change plus ensuite, même si la population grandit : c’est lui qui décide combien de gens le village peut nourrir. Le grenier commence vide. Le dû vaut sa valeur sans chef.',
      en: 'The lake starts full. Its capacity is set at launch from the size of the starting village, starting children included, and never changes afterwards, even if the population grows: it decides how many people the village can feed. The granary starts empty. The due takes its value without a chief.',
    },
    formula: 'capacité = [lakeCapacityPerVillager] × (taille de départ + enfants de départ) ; grenier = 0 ; dû = [dueAmount]',
    params: ['lakeCapacityPerVillager', 'dueAmount'],
  },

  // --- Saison ---
  {
    id: 'season',
    phase: 'season',
    title: { fr: '1. La saison', en: '1. The season' },
    text: {
      fr: 'La dernière saison de l’année est l’hiver : on y pêche moins. Si les mauvaises années sont activées, une mauvaise année peut commencer au début de chaque année, sauf pendant une mauvaise année ; elle dure quelques saisons, pendant lesquelles tout le monde pêche moins. Personne ne sait d’avance quand elle viendra.',
      en: 'The last season of the year is winter: fishing yields less. If lean years are enabled, a lean year may start at the beginning of each year, except during one; it lasts a few seasons, during which everyone catches less. Nobody knows in advance when it will come.',
    },
    formula:
      'mauvaise année : au début de chaque année, avec probabilité [leanYearProbability], pour [leanYearSeasons] saisons ; facteur de la saison = (1 − [winterSeverity] en hiver) × (1 − [leanYearSeverity] pendant une mauvaise année) ; une année = [seasonsPerYear] saisons',
    params: ['seasonsPerYear', 'winterSeverity', 'leanYearProbability', 'leanYearSeasons', 'leanYearSeverity'],
  },
  {
    id: 'fishing',
    phase: 'season',
    title: { fr: '2. La pêche', en: '2. Fishing' },
    text: {
      fr: 'Chaque adulte pêche. Le chef, que le grenier nourrit, ne pêche que ce qui manque à ses repas (fiche 0042) : les repas de son foyer que ni le grenier, tel qu’il est au début de la saison, ni sa réserve ne couvrent ; rien quand le grenier suffit, et jamais d’excès. Les autres visent une prise (fiche 0040) : ce qu’il lui faut, c’est-à-dire les repas de son foyer cette saison (les siens et ceux des enfants à sa charge), le dû, et ce qui manque à sa réserve d’hiver ; plus un excès, au plus un multiple fixé de ses repas, que sa modération retient. Personne ne pêche davantage sans raison : un villageois tout à fait modéré ne pêche que ce qu’il lui faut. Chacun décide de sa modération en mélangeant ce qu’il ferait seul (sa disposition) et ce qu’il croit de la modération des autres, un peu moins qu’eux (coopération conditionnelle) ; son influençabilité dose le mélange, et la peur des sanctions contre la surpêche le pousse vers ce qu’il croit que font les autres. Deux villageois aux mêmes traits et aux mêmes croyances se modèrent pareil (fiche 0036). La prise par unité d’effort est proportionnelle au stock (modèle de Schaefer) : moins il reste de poissons, plus il faut d’effort pour la même prise, jusqu’à ne plus y arriver même à plein effort. On ne peut jamais pêcher plus que le stock. Le villageois du joueur, quand il vit sa vie, prend la modération de sa ligne de conduite, ou, s’il a choisi de faire comme ses voisins, celle qu’il croit être la leur, sans peur. Quand il vit une saison à pied sans aller pêcher, il ne pêche rien cette saison, adulte ou chef ; les saisons qui passent sans être vécues, sa ligne de conduite pêche pour lui. La pêche ne tire rien au hasard (fiche 0037).',
      en: 'Every adult fishes. The chief, whom the granary feeds, only fishes what their meals lack (record 0042): the household’s meals that neither the granary, as it stands at the start of the season, nor their reserve cover; nothing when the granary is enough, and never any excess. The others aim at a catch (record 0040): what they need, that is their household’s meals this season (their own and those of the children in their care), the due, and what is missing from their winter reserve; plus an excess, at most a set multiple of their meals, which their restraint holds back. Nobody catches more without reason: a fully restrained villager catches only what they need. Each decides their restraint by mixing what they would do alone (their disposition) and what they believe about others’ restraint, a little less than them (conditional cooperation); their susceptibility to influence sets the mix, and fear of sanctions against overfishing pushes them towards what they believe others do. Two villagers with the same traits and the same beliefs show the same restraint (record 0036). The catch per unit of effort is proportional to the stock (Schaefer model): the fewer fish remain, the more effort it takes for the same catch, until even full effort is not enough. One can never catch more than the stock. The player’s villager, when living their life, takes the restraint of their line of conduct, or, if they chose to do as their neighbours do, what they believe theirs to be, with no fear. When they live a season on foot without going fishing, they catch nothing that season, as an adult or as chief; in seasons that pass without being lived, their line of conduct fishes for them. Fishing draws nothing at random (record 0037).',
    },
    formula:
      'besoin = [consumption] + [childConsumption] × enfants à charge ; réserve manquante = max(0, [winterReserve] × besoin − réserve) ; modération = (1 − influençabilité) × disposition + influençabilité × [conditionalSlope] × croyance, puis + max(0, croyance − modération) × min(1, peur du lac ÷ [fearSaturation]), bornée entre 0 et 1 ; prise visée = besoin + dû + réserve manquante + (1 − modération) × [excessShare] × besoin ; prise par unité d’effort = [maxCatch] × stock ÷ capacité × facteur de la saison ; effort = min(1, prise visée ÷ prise par unité d’effort) ; prise = prise par unité d’effort × effort ; chef : prise visée = max(0, besoin − grenier − réserve) ; joueur qui a vécu la saison sans pêcher : effort = 0',
    params: ['maxCatch', 'consumption', 'childConsumption', 'winterReserve', 'excessShare', 'conditionalSlope', 'fearSaturation'],
  },
  {
    id: 'deposit',
    phase: 'season',
    title: { fr: '3. Le dépôt au grenier', en: '3. Bringing fish to the granary' },
    text: {
      fr: 'Le dû est un nombre de poissons, le même pour chaque foyer, à porter au grenier à chaque saison. Il se paie sur ce qui reste une fois les repas de la saison assurés : le surplus de la prise, puis la réserve. Chaque pêcheur a une envie de donner, qui suit la même logique que la modération : sa disposition, ce qu’il croit que les autres donnent, et son influençabilité pour doser les deux. De lui-même, il paie du dû son envie fois ce qui lui reste une fois les repas assurés, au plus le dû : un dû petit devant ce qu’on a est payé par presque tous. La peur des sanctions du grenier le pousse à le payer en entier. S’il n’a pas de quoi, il paie ce qu’il peut. Puis il donne, selon la même envie, au plus une petite part des repas de son foyer, prise sur ce qui reste de sa prise une fois les repas, le dû payé et sa réserve d’hiver assurés ; la peur ne pousse pas ce don, et on ne se prive pas pour donner. Le grenier garde ce qu’il reçoit d’une saison et d’une année sur l’autre ; il ne multiplie rien et ne redistribue rien à parts égales. Le joueur paie la part du dû et donne ce que dit sa ligne de conduite, ou fait comme un villageois dont l’envie serait ce qu’il croit des autres ; comme il porte des poissons entiers, il peut toujours donner un poisson s’il lui en reste un.',
      en: 'The due is a number of fish, the same for every household, to be brought to the granary each season. It is paid from what remains once the season’s meals are secured: the surplus of the catch, then the reserve. Each fisher has a willingness to give, which follows the same logic as restraint: their disposition, what they believe others give, and their susceptibility to influence to weigh the two. Of their own accord, they pay of the due their willingness times what remains once meals are secured, at most the due: a due that is small compared with what one has is paid by almost everyone. Fear of granary sanctions pushes them to pay it in full. If they cannot afford it, they pay what they can. Then, with the same willingness, they give at most a small share of their household’s meals, taken from what is left of their catch once meals, the due paid and their winter reserve are secured; fear does not push this gift, and nobody goes without in order to give. The granary keeps what it receives from one season and one year to the next; it multiplies nothing and shares nothing out equally. The player pays the share of the due and gives what their line of conduct says, or acts like a villager whose willingness would be what they believe of the others; since they carry whole fish, they can always give one fish if one remains.',
    },
    formula:
      'surplus = max(0, prise − besoin) ; de quoi payer = max(0, réserve + prise − besoin) ; envie = (1 − influençabilité) × disposition + influençabilité × [conditionalSlope] × croyance, bornée entre 0 et 1 ; part du dû = de soi-même + (1 − de soi-même) × min(1, peur du grenier ÷ [fearSaturation]), où de soi-même = min(1, envie × de quoi payer ÷ dû) ; dû payé = min(part du dû × dû, de quoi payer) ; reste pour le don = max(0, surplus − dû payé − réserve manquante) ; don le plus haut = min(reste, [giftShare] × besoin) (joueur : au moins min(1, reste)) ; don = envie × don le plus haut ; grenier += dû payé + don ; réserve += prise − dû payé − don',
    params: ['dueAmount', 'giftShare', 'winterReserve', 'conditionalSlope', 'fearSaturation'],
  },
  {
    id: 'sanctions',
    phase: 'season',
    title: { fr: '4. Les sanctions (si elles sont autorisées)', en: '4. Sanctions (if allowed)' },
    text: {
      fr: 'Deux domaines, autorisés séparément. Au grenier, le fautif a payé nettement moins que le dû, qu’il ait pu payer ou non : seul compte ce qu’il a apporté, et la faute ne dépend pas de ce que font les autres. Le don n’entre pas en compte. Au lac, le fautif s’est modéré nettement moins que la moyenne de ceux qui pêchent. Dans chaque domaine, chaque adulte qui a de quoi payer est prêt, avec une probabilité qui grandit avec sa disposition, à sanctionner l’un des fautifs (au plus un par domaine et par saison). Les sanctions sont graduées : un fautif reçoit au plus une amende par tranche d’écart toléré sous la norme, si bien que la peine grandit avec la faute et non avec la taille du village. Les fautifs se partagent les sanctionneurs prêts, chacun tiré au hasard. Le sanctionneur paie un coût, l’autre perd davantage. Un sanctionneur peut lui-même être ciblé. Les sanctions ont lieu après la pêche et le dépôt, avant les repas : une amende peut donc faire basculer quelqu’un dans la faim, ou dans le secours (sa réserve ne descend pas sous zéro, il n’y a pas de dette). Elles ne changent le comportement que par la peur (étapes 2, 3 et 7). Un dû que personne ne fait respecter ne change rien. Limite assumée : personne ne sanctionne les généreux, alors que les expériences observent aussi ce comportement. Quand le joueur vit sa vie, son villageois ne sanctionne jamais de lui-même ; il peut vouloir sanctionner un villageois précis, au plus une fois par domaine et par saison. Sa sanction passe avant celles des autres, aux mêmes conditions : la cible doit être en faute cette saison-là et ne pas avoir reçu toutes ses amendes, et il doit avoir de quoi payer. Sinon, elle n’a pas lieu.',
      en: 'Two domains, allowed separately. At the granary, the offender paid clearly less than the due, whether they could pay or not: only what they brought counts, and the offence does not depend on what others do. The gift does not count. At the lake, the offender showed clearly less restraint than the average of those fishing. In each domain, each adult who can afford it is willing, with a probability that grows with their disposition, to punish one of the offenders (at most one per domain and per season). Sanctions are graduated: an offender receives at most one fine per step of tolerated gap below the norm, so the penalty grows with the offence, not with the size of the village. Offenders share the willing punishers, each drawn at random. The punisher pays a cost, the other loses more. A punisher can be targeted by someone else. Sanctions happen after fishing and giving, before meals: a fine can therefore push someone into hunger, or into relief (their reserve does not go below zero, there is no debt). They change behaviour only through fear (steps 2, 3 and 7). A due nobody enforces changes nothing. Accepted limit: nobody punishes generous people, although experiments also observe this behaviour. When the player lives their life, their villager never punishes on their own; they may want to punish one specific villager, at most once per domain and per season. Their sanction comes before the others’, under the same conditions: the target must be at fault that season and not have received all their fines, and the player must be able to pay. Otherwise it does not happen.',
    },
    formula:
      'grenier si [sanctionsEnabled] et dû > 0 : écart = (dû − dû payé) ÷ dû, cibles = pêcheurs dont l’écart > [sanctionGap] ; lac si [lakeSanctionsEnabled] : cibles = pêcheurs dont la modération < moyenne − [sanctionGap], écart = moyenne − modération ; probabilité d’être prêt à sanctionner = disposition × [sanctionPropensity] ; amendes au plus = partie entière(écart ÷ [sanctionGap]) par cible ; pour chaque amende : sanctionneur −[sanctionCost], sanctionné −[sanctionFine]',
    params: ['sanctionsEnabled', 'lakeSanctionsEnabled', 'sanctionGap', 'sanctionPropensity', 'sanctionCost', 'sanctionFine'],
  },
  {
    id: 'meals',
    phase: 'season',
    title: { fr: '5. Les repas et le secours', en: '5. Meals and relief' },
    text: {
      fr: 'Le grenier nourrit d’abord le foyer du chef, s’il y en a un. Puis chaque foyer (un adulte et les enfants à sa charge, ou un orphelin seul) dont la réserve ne suffit pas à ses repas de la saison reçoit du grenier ce qui lui manque. Si le grenier ne suffit pas pour tous, chacun en reçoit la même part de ce qui lui manque. Ensuite chacun mange : l’adulte sur sa réserve, puis chaque enfant sur la réserve de son parent si elle suffit, sinon sur la sienne. À qui il manque de quoi manger, la saison compte comme une saison de faim ; une saison sans faim remet le compteur à zéro. Le secours n’est pas un choix : il s’applique à tous. Après les repas, une part des réserves et du grenier se perd : le poisson séché se garde des mois, pas des années (fiche 0040).',
      en: 'The granary first feeds the chief’s household, if there is a chief. Then each household (an adult and the children in their care, or an orphan alone) whose reserve does not cover its meals for the season receives what it lacks from the granary. If the granary is not enough for everyone, each receives the same share of what they lack. Then everyone eats: the adult from their reserve, then each child from their parent’s reserve if it is enough, otherwise from their own. For whoever lacks food, the season counts as a hungry season; a season without hunger resets the counter. Relief is not a choice: it applies to everyone. After meals, part of the reserves and of the granary spoils: dried fish keeps for months, not years (record 0040).',
    },
    formula:
      'chef : grenier −= min(grenier, besoin du chef) ; manque d’un foyer = max(0, besoin − réserve) ; secours = manque × min(1, grenier ÷ total des manques) ; adulte : réserve −= [consumption] ; enfant : réserve du parent (ou la sienne) −= [childConsumption] ; réserve ramenée à 0 et saison de faim si elle ne suffit pas ; puis chaque réserve et le grenier × (1 − [spoilage])',
    params: ['consumption', 'childConsumption', 'spoilage'],
  },
  {
    id: 'beliefs',
    phase: 'season',
    title: { fr: '6. Ce qu’on croit des autres', en: '6. What we believe about others' },
    text: {
      fr: 'Chaque pêcheur révise ce qu’il croit de la générosité des autres au grenier et de leur modération au lac, à partir de la moyenne de ce qu’ils viennent de faire. Au grenier, il juge chacun sur son écart au dû : payer le dû est la norme et ne compte ni en plus ni en moins ; ce qu’il n’a pas payé de ce qu’il pouvait payer compte en moins, si bien que celui qui n’avait pas de quoi n’est pas pris pour un égoïste ; son don compte en plus. Celui qui refuse le dû fait donc baisser la croyance plus que celui qui ne donne rien au-delà. La croyance reste entre 0 et 1. Au lac, chacun voit la modération des autres, pas seulement leur prise. Par défaut, chacun voit tout le village. Si le nombre de voisins observés est réglé au-dessus de zéro, chacun ne voit que ses voisins : les plus proches le long de la rive, alternativement d’un côté et de l’autre. Les villageois y sont rangés par maison, et un enfant prend la maison de son parent : il s’installe à côté de lui. Les deux bouts de la rive ne sont pas voisins : au bout, tous les voisins sont du même côté.',
      en: 'Each fisher updates what they believe about others’ generosity at the granary and their restraint at the lake, from the average of what others just did. At the granary, they judge each one by their gap to the due: paying the due is the norm and counts neither for nor against; what they did not pay of what they could pay counts against, so someone who could not pay is not taken for selfish; their gift counts for. Someone who refuses the due thus lowers the belief more than someone who gives nothing beyond it. The belief stays between 0 and 1. At the lake, everyone sees others’ restraint, not just their catch. By default, everyone sees the whole village. If the number of observed neighbours is set above zero, each villager only sees their neighbours: the closest along the shore, alternately on either side. Villagers are ordered by house there, and a child takes their parent’s house: they settle next to them. The two ends of the shore are not neighbours: at the end, all neighbours are on the same side.',
    },
    formula:
      'croyance = (1 − [beliefLearningRate]) × croyance + [beliefLearningRate] × moyenne des autres ; « les autres » = tous les pêcheurs si [observedNeighbors] = 0 (ou plus grand que le village), sinon ses [observedNeighbors] voisins ; au grenier : payable = min(dû, ce qui reste une fois les repas assurés) ; écart au dû = niveau du don − (payable − dû payé) ÷ payable, entre −1 et 1, avec niveau du don = don ÷ don le plus haut (0 s’il ne pouvait rien donner) ; moyenne chez ceux qui pouvaient payer ou donner, croyance ramenée entre 0 et 1 ; inchangée si personne ne le pouvait',
    params: ['beliefLearningRate', 'observedNeighbors', 'giftShare'],
  },
  {
    id: 'fear',
    phase: 'season',
    title: { fr: '7. La mémoire des sanctions', en: '7. Memory of sanctions' },
    text: {
      fr: 'La peur d’être sanctionné s’estompe avec le temps et grandit avec chaque sanction reçue. Il y a deux peurs distinctes : une pour le grenier, une pour le lac.',
      en: 'The fear of being punished fades over time and grows with every sanction received. There are two separate fears: one for the granary, one for the lake.',
    },
    formula: 'pour chaque domaine : mémoire = mémoire × [fearDecay] + sanctions reçues dans ce domaine × [sanctionFine]',
    params: ['fearDecay', 'sanctionFine'],
  },
  {
    id: 'lake-growth',
    phase: 'season',
    title: { fr: '8. Le lac se repeuple', en: '8. The lake restocks' },
    text: {
      fr: 'Les poissons se reproduisent selon une croissance logistique. Un lac très bas se repeuple lentement, mais il se repeuple si l’on pêche peu, puisque la prise baisse avec le stock.',
      en: 'Fish reproduce following logistic growth. A very low lake restocks slowly, but it does restock if fishing is light, since the catch falls with the stock.',
    },
    formula: 'stock = min(capacité, stock + [lakeGrowth] × stock × (1 − stock ÷ capacité))',
    params: ['lakeGrowth'],
  },
  {
    id: 'death',
    phase: 'season',
    title: { fr: '9. Vieillir et mourir', en: '9. Ageing and dying' },
    text: {
      fr: 'Tout le monde vieillit d’une saison. On meurt de faim après trop de saisons de faim consécutives, ou de vieillesse à l’âge tiré à la naissance. La réserve d’un mort est partagée à parts égales entre ses enfants vivants ; s’il n’en a pas, elle est perdue. À la mort du chef, la place reste libre jusqu’à la fin de l’année et le dû reprend sa valeur sans chef.',
      en: 'Everyone ages by one season. One dies of hunger after too many consecutive hungry seasons, or of old age at the age drawn at birth. A dead villager’s reserve is shared equally among their living children; if they have none, it is lost. When the chief dies, the place stays free until the end of the year and the due goes back to its value without a chief.',
    },
    formula: 'mort si saisons de faim ≥ [starvationSeasons] ou âge ≥ âge de mort ; à la mort du chef : dû = [dueAmount]',
    params: ['starvationSeasons', 'dueAmount'],
  },

  // --- Année ---
  {
    id: 'births',
    phase: 'year',
    title: { fr: 'Les naissances', en: 'Births' },
    text: {
      fr: 'Un adulte en âge fertile a une chance d’avoir un enfant, quelle que soit sa réserve. L’enfant naît sans rien et mange sur la réserve de son parent, puis sur le secours. Il reçoit la disposition et l’influençabilité de son parent, telles quelles (le jeu ne dit pas si cette transmission est génétique ou éducative), et habite la maison de son parent. Elles ne changent ensuite que par l’imitation. Avoir un enfant, c’est fonder son foyer (fiche 0045) : un parent qui partage encore sa maison avec un autre adulte que ses propres enfants (le plus souvent son propre parent, ou un frère, une sœur) s’installe chez lui avant la naissance, avec ses enfants qui ne sont pas encore adultes, dans la maison vide la plus proche de la sienne le long de la rive ; s’il n’y en a pas, il en bâtit une au bout de la rive le plus proche. Ses voisins changent donc : avec le voisinage, ce sont ceux de sa nouvelle maison qu’il observe et qui l’observent. Ce qui freine le village, c’est la faim : chaque enfant est une bouche de plus, et il met des années à pêcher. Le village peut donc dépasser ce que le lac nourrit, puis connaître une famine. Simplification : un enfant n’a qu’un parent. Quand le joueur vit sa vie, il peut refuser d’avoir des enfants ; s’il les accepte, la même règle s’applique à lui, sans pouvoir en forcer un.',
      en: 'An adult of fertile age has a chance of having a child, whatever their reserve. The child is born with nothing and eats from their parent’s reserve, then from relief. They receive their parent’s disposition and susceptibility to influence, unchanged (the game does not say whether this transmission is genetic or educational), and live in their parent’s house. These then change only through imitation. Having a child means founding one’s own household (record 0045): a parent who still shares their house with another adult than their own children (usually their own parent, or a sibling) moves out before the birth, with their children who are not yet adults, to the empty house nearest to theirs along the shore; if there is none, they build one at the nearest end of the shore. Their neighbours therefore change: with the neighbourhood option, those of the new house are the ones they observe and who observe them. What holds the village back is hunger: each child is one more mouth, and takes years to fish. The village can therefore outgrow what the lake feeds, then suffer a famine. Simplification: a child has only one parent. When the player lives their life, they can refuse to have children; if they accept, the same rule applies to them, and they cannot force one.',
    },
    formula:
      'si [fertileAgeMin] ≤ âge ≤ [fertileAgeMax] : probabilité [birthProbability] ; trait de l’enfant = trait du parent, pour la disposition comme pour l’influençabilité ; réserve = 0 ; adulte à [adultAge] ans ; si un autre adulte que ses enfants vit dans la maison du parent : maison du parent et de ses enfants non adultes = la maison vide la plus proche, sinon une maison neuve au bout de la rive le plus proche',
    params: ['fertileAgeMin', 'fertileAgeMax', 'birthProbability', 'adultAge'],
  },
  {
    id: 'chief',
    phase: 'year',
    title: { fr: 'Le chef (si l’option est activée)', en: 'The chief (if enabled)' },
    text: {
      fr: 'Si la place de chef est libre (au début, à la mort du chef, ou à la fin de son mandat), on tire au hasard l’un de trois chemins, puis le chef au hasard parmi les premiers adultes de ce chemin : les plus âgés, ceux qui ont le plus gagné dans l’année, ou ceux qui ont apporté le plus au grenier dans l’année, dû et don compris, en moyenne par saison. Aucun chemin n’est privilégié, et être le tout premier d’un chemin ne donne pas plus de chances que d’en être l’un des premiers. Le chef fixe le dû et décide quelles sanctions sont autorisées : à son arrivée, il autorise chaque domaine (grenier, lac) avec une probabilité égale à sa disposition, et fixe le dû, en poissons, à proportion de sa disposition, sans regarder son propre repas. Ses règles restent jusqu’au chef suivant. En place, il ne verse rien : le grenier le nourrit, et quand le grenier ne suffit pas, il va pêcher ce qui manque à ses repas (fiche 0042). Le chemin des apports au grenier ne peut donc pas le choisir à nouveau. Si le chef est le joueur, il décide lui-même, quand il veut pendant son mandat, sans dépasser le dû maximal. Avec la chefferie héréditaire, la place n’a pas de mandat : elle passe du parent à l’enfant. L’héritier est l’enfant vivant du chef qui a été désigné (le joueur, au départ de sa vie, ou celui que le joueur chef choisit), sinon l’aîné. Le chef lui passe la place, à la fin de l’année, quand l’héritier atteint l’âge de la passation. Si le chef meurt avant, son héritier adulte lui succède à la fin de l’année ; un héritier encore enfant attend sa majorité, pendant qu’un chef choisi par les trois chemins assure l’intérim (si cet héritier meurt, le chef d’intérim garde la place). Sans héritier, un chef est choisi par les trois chemins et fonde une nouvelle lignée. Chaque nouveau chef qui n’est pas le joueur décide des règles à son arrivée, comme plus haut.',
      en: 'If the chief’s place is free (at the start, when the chief dies, or at the end of their term), one of three paths is drawn at random, then the chief at random among the top adults of that path: the oldest, those who earned the most during the year, or those who brought the most to the granary during the year, due and gift included, on average per season. No path is favoured, and being the very first on a path gives no better chance than being one of the first. The chief sets the due and decides which sanctions are allowed: on arrival, they allow each domain (granary, lake) with a probability equal to their disposition, and set the due, in fish, in proportion to their disposition, without regard to their own meals. Their rules stay until the next chief. While in office, they give nothing: the granary feeds them, and when the granary is not enough, they go fishing for what their meals lack (record 0042). The path of contributions to the granary therefore cannot choose them again. If the chief is the player, they decide themselves, whenever they want during their term, without exceeding the maximum due. With a hereditary chiefdom, the place has no term: it passes from parent to child. The heir is the chief’s living child who has been designated (the player, at the start of their life, or the one the player, as chief, chooses), otherwise the eldest. The chief hands over at the end of the year in which the heir reaches the handover age. If the chief dies earlier, an adult heir succeeds at the end of the year; a heir who is still a child waits for adulthood, while a chief chosen through the three paths acts in the interim (if that heir dies, the interim chief keeps the place). Without an heir, a chief is chosen through the three paths and founds a new line. Each new chief who is not the player decides the rules on arrival, as above.',
    },
    formula:
      'si [chiefEnabled] et place libre : chemin tiré parmi (âge, revenu de l’année, poissons apportés au grenier par saison dans l’année), puis chef tiré parmi les [chiefCandidates] premiers de ce chemin ; mandat = [chiefTermYears] ans ; chef non joueur : [sanctionsEnabled] avec probabilité disposition, [lakeSanctionsEnabled] avec probabilité disposition, dû = disposition × [dueAmountMax] arrondi au poisson ; joueur : dû entre 0 et [dueAmountMax] ; avec [hereditaryChief] : pas de mandat, héritier = enfant désigné sinon aîné, passation quand il a [chiefHandoverAge] ans ou, adulte, à la mort du chef ; héritier enfant : intérim par les trois chemins jusqu’à ses [adultAge] ans ; sans héritier : élection par les trois chemins',
    params: ['chiefEnabled', 'chiefTermYears', 'chiefCandidates', 'sanctionsEnabled', 'lakeSanctionsEnabled', 'dueAmountMax', 'hereditaryChief', 'chiefHandoverAge', 'adultAge'],
  },
  {
    id: 'imitation',
    phase: 'year',
    title: { fr: 'L’imitation', en: 'Imitation' },
    text: {
      fr: 'Un adulte peut se comparer à un autre adulte tiré au hasard. Si l’autre a gagné plus que lui cette année, il rapproche sa disposition de la sienne. On compare ce que chacun gagne, secours compris, pas ce qu’il a amassé, qui dépend surtout de l’âge et de l’héritage. C’est le seul moyen pour une disposition de changer au cours d’une vie ; l’influençabilité, elle, reste fixe. Ce mécanisme imite la réussite, pas la vertu : si les profiteurs gagnent plus, on les imite. Le villageois du joueur, quand il vit sa vie, n’imite personne, puisqu’il décide lui-même ; les autres peuvent l’imiter.',
      en: 'An adult may compare themselves with another randomly drawn adult. If the other earned more than them this year, they move their disposition towards theirs. What each earns is compared, relief included, not what they have amassed, which mostly depends on age and inheritance. This is the only way a disposition changes during a lifetime; susceptibility to influence stays fixed. This mechanism imitates success, not virtue: if free riders earn more, they are imitated. The player’s villager, when living their life, imitates no one, since they decide for themselves; others may imitate them.',
    },
    formula:
      'revenu = revenus de l’année (prise − dû payé − don + secours + part du chef − sanctions) ÷ saisons passées adulte ; avec probabilité [imitationProbability] : si revenu du modèle > le sien, disposition += [imitationRate] × (disposition du modèle − disposition) ; puis les revenus de l’année repartent de zéro',
    params: ['imitationProbability', 'imitationRate'],
  },
  {
    id: 'arrivals',
    phase: 'year',
    title: { fr: 'Les nouveaux venus (si l’option est activée)', en: 'Newcomers (if enabled)' },
    text: {
      fr: 'À la fin de l’année, des gens venus d’ailleurs peuvent s’installer au village. Ils sont tirés exactement comme les villageois de départ : mêmes traits possibles selon la composition choisie (pour deux profils, chacun est du premier avec la probabilité de sa part), âge tiré entre l’âge adulte et l’âge maximal de départ, réserve de départ, et la croyance que les autres leur ressemblent. Leurs maisons prolongent l’arc de la rive, un groupe à un bout, le suivant à l’autre. Ensuite, ils suivent les mêmes règles que tout le monde. Le lac ne grandit pas avec eux.',
      en: 'At the end of the year, people from elsewhere may settle in the village. They are drawn exactly like the starting villagers: the same possible traits according to the chosen composition (for two profiles, each belongs to the first with the probability of its share), age drawn between adulthood and the maximum starting age, the starting reserve, and the belief that others are like them. Their houses extend the arc along the shore, one group at one end, the next at the other. Afterwards they follow the same rules as everyone. The lake does not grow with them.',
    },
    formula: 'avec probabilité [arrivalProbability] par an : [arrivalSize] nouveaux venus ; âge ~ uniforme([adultAge], [initialMaxAge]) ; réserve = [startingWealth]',
    params: ['arrivalProbability', 'arrivalSize', 'adultAge', 'initialMaxAge', 'startingWealth'],
  },
  {
    id: 'indicators',
    phase: 'year',
    title: { fr: 'Les indicateurs', en: 'Indicators' },
    text: {
      fr: 'Mesurés à la fin de chaque saison, sans effet sur la simulation. Deux mesures d’inégalités par l’indice de Gini (0 : tout le monde pareil ; proche de 1 : une personne a presque tout). Les inégalités de revenu portent sur ce que chaque adulte a gagné dans la saison : elles reflètent les comportements. Les inégalités de patrimoine portent sur les réserves accumulées : rien ne se perdant, elles reflètent surtout l’âge et l’héritage. On mesure aussi le grenier, le secours donné et ce qu’il n’a pas pu couvrir, les affamés et les morts de faim, la part du dû payée en moyenne, les dons, et la part de ceux qui paient nettement moins que le dû. La répartition des dispositions est mesurée par tranches de 0,1. Le lac est dit épuisé sous un seuil de sa capacité.',
      en: 'Measured at the end of every season, with no effect on the simulation. Two inequality measures using the Gini index (0: everyone alike; close to 1: one person has almost everything). Income inequality covers what each adult earned during the season: it reflects behaviour. Wealth inequality covers accumulated reserves: since nothing is lost, it mostly reflects age and inheritance. The granary, the relief given and what it could not cover, the hungry and those who starved, the average share of the due paid, the gifts, and the share of those paying clearly less than the due are measured too. The distribution of dispositions is measured in bands of 0.1. The lake is called depleted below a threshold of its capacity.',
    },
    formula: 'lac épuisé si stock < [lakeDepletedThreshold] × capacité',
    params: ['lakeDepletedThreshold'],
  },
];
