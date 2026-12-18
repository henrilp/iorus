# 0031. Un village de pêcheurs au bord d'un lac : une seule nourriture, un grenier qui stocke, un dû fixé par le chef

- Statut : Acceptée, en partie remplacée par 0035, 0036, 0037 et 0042
- Date : 2026-12-10

## Contexte

En jouant la vie à pied ([0030](0030-une-vie-a-pied.md)), le système champ, grenier, étang se révèle trop compliqué pour ce qu'il raconte :

- **Deux nourritures pour deux questions que le jeu ne nomme pas.** Le champ donne une récolte privée, l'étang une pêche dans un bien commun. Le joueur voit deux sources, deux unités (des sacs, des poissons) et une réserve qui les mélange, sans comprendre que l'une pose la question de donner et l'autre celle de prendre.
- **Le grenier ne fait pas ce que dit son nom.** Il ne stocke rien : tout ce qui est versé est multiplié par `granaryMultiplier` et rendu dans la saison. Rien dans la fiction n'explique ce multiplicateur, et le grenier n'amortit ni l'hiver ni une sécheresse ([0024](0024-secheresse-en-option.md) le note).
- **Verser n'a aucun repère.** « 5 sacs sur 11 » ne se lit ni comme peu ni comme beaucoup, et la sanction vise « nettement moins que la moyenne », une norme qui glisse avec les comportements.
- **Le plan ne montre pas le modèle.** L'anneau des maisons est une convention du moteur ; le champ et l'étang sont hors du cercle.

Cette fiche propose un autre modèle, plus simple à dire, et la carte qui va avec. Elle décrit des règles ; elle ne fixe aucune valeur. L'implémentation sera faite à part, après mesure.

## Options envisagées

Le monde :

1. **Garder champ, grenier, étang, et mieux le dire.** Aucun changement de modèle, mais les défauts du grenier restent.
2. **Un village de pêcheurs en simple habillage** (la mer qui nourrit, un lagon qui s'épuise). Il reste deux sources, toutes deux du poisson : plus confus qu'aujourd'hui.
3. **Une seule nourriture, pêchée dans un lac, et un grenier qui stocke.** Un seul flux, une seule unité, et le grenier devient un vrai stock.

Pourquoi verser au grenier :

1. **Un avantage de conservation** (le poisson se garderait mieux au fumoir commun). Écarté : sécher ou fumer se fait à l'échelle d'une famille, l'avantage serait un multiplicateur déguisé.
2. **Un versement libre, sans repère**, comme aujourd'hui.
3. **Un prélèvement d'office par le moteur.** Il n'y aurait plus de geste, plus de dilemme, plus de caractère visible au grenier.
4. **Un dû fixé par le chef, que chacun verse ou non.** Le geste reste entier ; chaque dépôt se lit par rapport au dû.

Ce que le grenier rend :

1. **Des parts égales en hiver seulement** : quelqu'un pourrait mourir de faim en été à côté d'un grenier plein.
2. **Au prorata de ce qu'on a versé** : c'est une banque, sans dilemme.
3. **Le secours, et le partage à parts égales de ce qui dépasse une réserve.** Écarté par Henri : une règle et un paramètre de plus, pour revenir au partage d'aujourd'hui.
4. **Le secours seul** : le grenier nourrit celui qui n'a plus rien, et ne rend rien d'autre.

Sur quoi porte le dépôt :

1. **Une part de la prise**, comme la part de la récolte aujourd'hui. Avec le secours seul, on pourrait verser son propre repas puis se faire nourrir par le grenier, et le dû pèserait sur celui qui n'a déjà pas de quoi manger.
2. **Une part du surplus**, ce qui reste de la prise une fois le foyer nourri. On mange d'abord ; on ne verse rien quand il ne reste rien.

Les naissances : aujourd'hui, il faut une réserve pour avoir un enfant, et l'enfant en reçoit une part en dot. Écarté par Henri : dans la réalité, on n'attend pas d'avoir une réserve ; ce qui compte, c'est que l'enfant, une fois né, est une bouche à nourrir.

La nourriture qui se perd ([0028](0028-la-nourriture-se-perd.md), 2 % de la réserve par saison) : écartée par Henri, comme une complexité inutile.

Les accidents : des pirates ont été envisagés à la place de la sécheresse. Écartés : un ennemi extérieur déplace le sujet de « moi ou nous » vers « nous contre eux », appelle une mécanique de défense, et voisine mal avec les nouveaux venus pacifiques ([0025](0025-nouveaux-venus-en-option.md)).

La carte :

1. **Un lac rond, le bâtiment commun au milieu sur pilotis.** Belle image, mais il masque le lac, demande une passerelle, et un cercle parfait ne donne aucun repère pour retrouver sa maison.
2. **Un cercle fermé de maisons**, comme l'anneau du moteur : aucune place pour grandir.
3. **Sans barques, le bâtiment commun sur une presqu'île.** Le lac serait un obstacle : il faudrait en faire le tour pour aller d'une maison à l'autre.
4. **Un arc de maisons sur une rive irrégulière, des barques pour traverser, le bâtiment commun sur un îlot.**

## Décision

Monde : option 3. Grenier : un dû (option 4), le secours seul (option 4), un dépôt pris sur le surplus (option 2). Carte : option 4.

### Le monde

- **Une seule nourriture, le poisson, et une seule unité.** Les champs, la récolte et les sacs disparaissent.
- **Un lac**, bien commun, qui se repeuple selon la règle actuelle de l'étang ([0010](0010-peche-de-schaefer.md)) : croissance logistique, prise proportionnelle à l'effort et au stock.
- **Chacun pêche depuis chez soi**, d'une cabane au bord de l'eau. On traverse le lac en barque, mais la barque ne sert qu'à se déplacer : elle ne change pas la prise.
- **Une réserve par villageois**, chez lui, comme aujourd'hui.
- **Un grenier commun, qui est un stock** : une nouvelle variable d'état, vide au lancement. Il ne multiplie rien.
- **Les maisons sont rangées le long de la rive**, sur une ligne et non plus sur un anneau.

### Une saison, dans l'ordre

Les noms entre crochets sont des paramètres ; ceux qui sont nouveaux sont listés plus bas.

1. **La saison.** La dernière saison de l'année est l'hiver : la prise de tous est réduite. Si les mauvaises années sont activées, l'une d'elles peut commencer au début de l'année, tirée de la graine, comme la sécheresse d'aujourd'hui.
   `facteur = (1 − [winterSeverity] en hiver) × (1 − [leanYearSeverity] pendant une mauvaise année)`
2. **La pêche.** Chaque adulte décide de sa modération par la règle actuelle (disposition, croyance sur la modération de ses voisins, influençabilité, peur des sanctions de la surpêche). Rien ne change dans cette règle. *Modifié le 2026-12-10 après mesure : on pêche d'abord de quoi nourrir son foyer, et la modération ne porte que sur l'effort au-delà (voir « Mesures du prototype et décisions du 2026-12-10 »).*
   `prise = [maxCatch] × (1 − modération) × stock ÷ capacité × facteur × (1 + normale(0, [catchNoise]))`, jamais plus que le stock.
3. **Le dépôt.** On mange d'abord : le surplus est ce qui reste de la prise une fois le foyer nourri pour la saison. Le dû est une part du surplus, la même pour tous : `[dueRate]`. Chaque adulte choisit la part de son surplus qu'il porte au grenier, par la règle actuelle de la part versée, à une différence près : la peur d'une sanction le pousse vers le dû, et non plus vers ce qu'il croit que font les autres.
   `base = (1 − influençabilité) × disposition + influençabilité × [conditionalSlope] × croyance ; part = base + max(0, [dueRate] − base) × peur + normale(0, [behaviorNoise])`, bornée entre 0 et 1.
   `surplus = max(0, prise − [consumption] − [childConsumption] × enfants à sa charge) ; grenier += part × surplus ; réserve += prise − part × surplus`
4. **Les sanctions**, si elles sont autorisées. Au grenier, le fautif est celui qui a un surplus et en verse moins que le dû, et non plus moins que la moyenne ; le reste est inchangé (sanctions graduées de [0021](0021-sanctions-graduees.md), coût pour celui qui sanctionne, amende perdue).
   `cibles = adultes qui ont un surplus et dont la part < [dueRate] − [sanctionGap] ; amendes au plus = partie entière(([dueRate] − part) ÷ [sanctionGap])`
   Au lac, rien ne change : le fautif est celui dont la modération est nettement sous la moyenne.
5. **Les repas et le secours.** Chacun mange sur sa réserve, comme aujourd'hui. Celui à qui il manque de quoi manger est nourri par le grenier. Si le grenier ne suffit pas pour tous, il est réparti au prorata de ce qui manque à chacun. Une saison de faim est comptée seulement s'il manque encore quelque chose après le secours. Le grenier ne rend rien d'autre. Rien ne se perd, ni dans les réserves ni au grenier : le poisson séché se garde.
6. **Les croyances, la mémoire des sanctions, le lac qui se repeuple, vieillir et mourir** : inchangés. Chacun observe ses voisins le long de la rive.

### À la fin de l'année

- **Les naissances ne demandent plus de réserve.** Un adulte en âge fertile a chaque année une chance d'avoir un enfant, quelle que soit sa réserve. L'enfant naît sans rien et mange sur la réserve de son parent ; devenu adulte, il commence avec une réserve vide, comme le villageois du joueur. Le joueur peut toujours refuser d'avoir des enfants.
  `si [fertileAgeMin] ≤ âge ≤ [fertileAgeMax] : probabilité [birthProbability]`
- **L'imitation, les nouveaux venus** : inchangés. Le revenu que l'imitation compare devient : prise gardée + secours reçu − sanctions.
- **Le chef** est choisi comme aujourd'hui ([0026](0026-le-chef.md), [0027](0027-chemins-du-chef-equilibres.md)). En plus des sanctions autorisées, il fixe le dû pour son mandat. Un chef non joueur le fixe selon sa disposition : `[dueRate] = disposition × [dueRateMax]`, arrondi au dixième. Le joueur chef choisit le dû entre 0 et `[dueRateMax]`, par dixièmes.
- **Le chef ne pêche pas.** Pendant son mandat, il ne prend rien au lac et ne verse rien. Le grenier nourrit son foyer à chaque saison, avant le secours des autres. Si le grenier ne suffit pas, il mange sur sa réserve, puis a faim comme tout le monde. Son revenu, pour l'imitation, est ce que le grenier lui donne.
- Sans chef, le dû est celui du réglage.

### Le voisinage, sur une ligne

- Les voisins d'un villageois sont les adultes les plus proches le long de la rive, alternativement d'un côté et de l'autre. Au bout de la rive, ils sont tous du même côté. Les deux bouts ne sont pas voisins.
- Un enfant prend la maison de son parent, comme aujourd'hui.
- Les maisons des nouveaux venus s'ajoutent aux deux bouts de la rive, un groupe à un bout, le suivant à l'autre.

### Les paramètres

| Paramètre | Sort | Statut proposé |
|---|---|---|
| `baseHarvest`, `farmlandCapacity`, `granaryMultiplier` | supprimés | |
| `birthWealthThreshold`, `birthEndowment` | supprimés : une naissance ne demande plus de réserve, et l'enfant naît sans dot | |
| `birthProbability` | gardé, à recalibrer : il ne valait que pour ceux qui avaient la réserve | à revoir |
| `spoilage` | supprimé : la nourriture ne se perd plus | |
| `harvestNoise` | devient `catchNoise` | inchangé |
| `pond*` | deviennent `lake*`, textes « lac » | inchangé |
| `drought*` | deviennent `leanYear*`, textes « mauvaise année » | `hypothese` |
| `winterSeverity` | nouveau : part de la prise perdue en hiver | `hypothese` |
| `dueRate` | nouveau : le dû, part du surplus | `hypothese` |
| `dueRateMax` | nouveau : le dû le plus haut qu'un chef peut fixer | `hypothese` |

Les paramètres dont la source vient d'expériences de bien public à multiplicateur (à commencer par `conditionalSlope`) s'appliquent ici à un stock partagé : c'est une extrapolation. Leur statut est à revoir un par un ; aucun ne reste `source` sans que la source dise quelque chose d'un stock.

### Ce que l'arithmétique du lac impose

Calcul fait hors dépôt, vérifié par simulation d'un lac seul (effort constant, sans hiver, sans enfants, sans aléa). À refaire dans l'outil de robustesse.

Soit `u` la part du stock que le village prend en une saison : `u = [maxCatch] × somme des efforts ÷ capacité`. Le stock se stabilise à `stock ÷ capacité = (1 + r − 1 ÷ (1 − u)) ÷ (r × (1 − u))`, avec `r = [pondGrowth]`. Avec la valeur actuelle de 0,3 :

- **Le lac rend au plus 0,075 × sa capacité par saison**, pour `u` proche de 0,13 (stock à 57 %).
- **Au-delà de `u = r ÷ (1 + r)`, soit 0,23, le lac ne se renouvelle plus.**
- **Le lac plafonne la population.** Il n'y a plus de champs pour nourrir un village qui grandit. Avec 8 mangés par adulte et par saison, il faut une capacité d'au moins 107 par villageois de départ pour nourrir durablement les seuls adultes de départ, et plus de 320 pour que le village triple comme aujourd'hui. Au plafond, se retenir coûte des repas.
- **Le dilemme du lac n'existe dès le départ que si `[maxCatch] ÷ capacité par villageois` est entre 0,13 et 0,23.** En dessous, pêcher autant qu'on peut est aussi le mieux pour tous, tant que le village n'a pas grandi. Aujourd'hui ce rapport vaut 0,08 avec le grand étang et 0,20 avec le petit.
- Exemple, pour fixer les idées et non comme proposition : `maxCatch` 24 et une capacité de 150 par villageois de départ. Au départ, si tous pêchent au maximum, chacun prend 10,4 par saison ; au meilleur effort commun, 11,2. Avec une fois et demie plus d'adultes, le plein effort vide le lac, et le meilleur effort commun ne donne plus que 7,5.

### Le calibrage

Les valeurs se fixent par mesure, pas dans cette fiche. Cibles à atteindre, à confirmer ou à corriger par Henri au vu des mesures :

1. Au départ, au meilleur effort commun, un adulte prend plus qu'il ne mange, avec de quoi élever un enfant.
2. Le dilemme du lac existe dès le départ : le plein effort de tous donne nettement moins que le meilleur effort commun.
3. Un villageois qui ne verse rien et pêche comme les autres passe l'hiver sur sa propre réserve. *Devenue un indicateur le 2026-12-10 (étape 2, plus bas).*
4. La surpêche appauvrit avant de tuer : il faut que le village ait grandi, ou que presque tous pêchent au maximum, pour que le lac s'effondre.
5. Dans un village mélangé, avec un dû modéré, le grenier couvre le secours d'un hiver ordinaire sans se vider. *Devenue un indicateur le 2026-12-10 (étape 2, plus bas).*
6. Le village grandit vers ce que le lac peut nourrir sans le dépasser d'un coup puis s'effondrer. *Allégée le 2026-12-10 : le village peut grandir ; dépasser puis connaître une famine, et même disparaître dans certaines graines, est permis (voir plus bas).*

Chaque résultat montré au joueur doit tenir quand on fait varier les paramètres. Un seuil de fait stylisé ne s'assouplit pas sans le dire à Henri.

### Le joueur

- **Deux gestes.** Chez lui, il lance sa ligne de 0 à 5 fois : son effort est lancers ÷ 5, comme aujourd'hui. *Précisé le 2026-12-11 (étape 5, plus bas) : il pêche d'abord ce que mange son foyer, et lance de 0 à 5 fois en plus ; sa modération est 1 − lancers ÷ 5.* Au grenier, il voit sa prise, ce que mange son foyer et ce qui reste, puis choisit combien de poissons il porte ; le dû est affiché à côté (« tu as pêché 11, ton foyer en mange 8, il en reste 3 ; le dû : 1 »).
- **La prise se voit à chaque lancer**, au lieu de n'être connue qu'à la fin de la saison. Il faut pour cela que le nombre et l'ordre des tirages du moteur ne dépendent pas de ce que décide le joueur : la saison prévue sur une copie (0030) reste alors exacte, et la prise d'un lancer se lit dans la prévision.
- **La ligne de conduite** ([0022](0022-le-joueur-conduit-son-villageois.md)) ne change pas de forme : une part versée, une modération, des enfants ou non. S'il est chef, il fixe aussi le dû.
- **Le secours n'est pas un geste** : le moteur l'applique, et le bilan de la saison le dit.

### La carte

- **Un lac à la rive légèrement irrégulière**, toujours à l'écran ou sur la petite carte : son niveau de poisson doit se lire sans tableau.
- **Les maisons font un arc le long d'une rive**, environ la moitié du tour au départ, dans l'ordre du moteur : deux maisons voisines à l'écran sont voisines dans le moteur. L'arc grandit par ses deux bouts.
- **Un déversoir sépare les deux bouts de la rive** : l'arc ne se referme jamais, ce qui dit à l'écran que les deux bouts ne sont pas voisins.
- **Chaque maison a sa cabane de pêche sur l'eau**, avec une longue ligne, et sa barque. On voit pêcher ses voisins.
- **On traverse le lac en barque.** Le joueur embarque sans y penser : avancer sur l'eau depuis sa cabane fait apparaître la barque, avec les mêmes touches et la même vitesse qu'à pied. Les villageois vont au grenier de la même façon. La barque ne pêche pas, et l'aide du jeu le dit.
- **Le bâtiment commun (le grenier) est sur un îlot**, face au milieu de l'arc et un peu décentré, visible de partout. Son niveau se voit.
- **Chacun dépose à son tour, dans l'ordre de la rive.** On voit ce que versent ceux qui passent juste avant et juste après soi, c'est-à-dire ses voisins. C'est une mise en scène : la règle reste « on voit ses voisins », elle ne dépend d'aucune durée.
- **La carte montre l'état du village sans tableau** : le poisson qui se raréfie dans le lac, le niveau du grenier, des claies de séchage devant chaque porte pour la réserve du foyer, les maisons vides, une bannière devant la maison du chef, qui change de porte avec lui.
- **De légères irrégularités** (un arbre, un rocher, une maison de travers) servent de repères. Elles viennent de l'identifiant, jamais du hasard du moteur, comme les teintes des habits.
- **En hiver, le lac gèle.** On marche sur la glace au lieu de prendre la barque, à la même vitesse, et on pêche par un trou devant sa cabane. C'est seulement une image : la règle de l'hiver reste la prise réduite, rien d'autre ne change.
- La cabane, la barque, la glace, l'îlot et le déversoir sont du décor : ils ne changent aucune règle.

## Conséquences

- **C'est un nouveau modèle, pas un réglage.** Il revient sur le gel de [0015](0015-modele-v1-fige.md). Si la fiche est acceptée, elle remplace en partie [0006](0006-premier-calibrage.md) (le calibrage, et la réserve demandée pour avoir un enfant), [0007](0007-sanctions-limitees-au-grenier.md) et [0021](0021-sanctions-graduees.md) (la référence des sanctions au grenier), [0016](0016-taille-de-l-etang-au-choix.md) (les tailles proposées), [0023](0023-voisinage-en-option.md) (l'anneau), [0024](0024-secheresse-en-option.md) (la sécheresse), [0025](0025-nouveaux-venus-en-option.md) (où vont les maisons), [0026](0026-le-chef.md) (ce que décide le chef), [0028](0028-la-nourriture-se-perd.md) (en entier : la nourriture ne se perd plus) et [0030](0030-une-vie-a-pied.md) (le plan et les gestes). Leurs statuts ne changent qu'à l'acceptation.
- **Les sept faits stylisés sont à rétablir, et leur place à décider.** Les faits sur le lac (tragédie des communs, sanctions de la surpêche) gardent leur sens. Les faits sur le grenier (passager clandestin, sanctions, invasion) viennent d'expériences de bien public à multiplicateur ; ici, le grenier assure contre la faim ; il ne multiplie rien et ne rend rien à parts égales. Henri décide lesquels restent dans `stylizedFacts.ts` et lesquels passent dans `calibrationHypotheses.ts`.
- **La décision ouverte de [0029](0029-configuration-du-jeu.md) se repose à neuf.** Avec deux voisins, trois faits cassent dans le modèle actuel ; il faut refaire la mesure dans celui-ci avant de choisir entre ses trois voies.
- **Le « nous » ne rapporte plus la même chose aux deux endroits.** Au lac, se retenir ensemble donne plus de poisson à tous. Au grenier, verser ne crée rien : cela protège de la faim. Le grand dilemme est au lac ; celui du grenier ressemble à une assurance que certains ne paient pas.
- **Le grenier garde ce qu'il reçoit d'une année sur l'autre.** Ce qui n'a pas servi au secours reste pour l'hiver suivant ou le prochain accident. Si le dû rapporte durablement plus que le secours ne coûte, le grenier grossit sans que rien n'en revienne aux foyers, en dehors de la table du chef, tant qu'il n'a pas d'autre usage (un officier de justice). Un grenier qui déborde est un signe lisible que le dû est plus haut que nécessaire.
- **Plus rien n'use les réserves.** [0028](0028-la-nourriture-se-perd.md) avait ajouté la perte pour que les réserves ne grossissent pas sans limite : sans elle, les inégalités de patrimoine remontent (indice de Gini d'environ 0,6 au lieu de 0,4 dans le modèle actuel) et reflètent surtout l'âge et l'héritage. L'effet est moins gênant ici, puisque la réserve ne décide plus des naissances et que l'imitation compare les revenus ([0014](0014-imitation-du-revenu.md)). À mesurer : des réserves et un grenier qui ne cessent de grossir.
- **La richesse ne décide plus des naissances.** [0020](0020-une-vie-puis-l-histoire.md) mesurait que le chiche laisse des dizaines de descendants et le généreux presque aucun, parce que seule la réserve permettait un enfant. Cette asymétrie disparaît. Ce qui limite le village, c'est la faim : chaque enfant est une bouche de plus, prise sur le surplus de son parent, puis sur le secours. La population peut dépasser ce que le lac nourrit, puis chuter. À mesurer en premier : c'est la sixième cible du calibrage, et `birthProbability` en est le réglage.
- **Un foyer nombreux ne verse rien.** Le dû porte sur le surplus : celui qui a beaucoup d'enfants n'en a pas, et peut vivre du secours. Le jeu doit le laisser voir sans le commenter.
- **Un dû que personne ne fait respecter ne change rien.** Il n'agit que par la peur des sanctions et par ce que chacun voit faire à ses voisins. C'est voulu : cela prépare l'officier de justice. Mais un chef qui fixe un dû sans autoriser les sanctions ne fait qu'afficher un nombre, et le jeu doit le laisser voir.
- **Une norme qui ne glisse plus.** Aujourd'hui, quand tout le monde verse moins, la moyenne baisse et plus personne n'est fautif. Avec un dû, la faute ne dépend plus des autres : les sanctions tiendront sans doute mieux, et pas au-dessus du dû. À mesurer.
- **Un nouveau profiteur.** Pêcher peu, verser peu et se faire nourrir par le secours devient possible. Le secours compte dans le revenu que l'imitation compare : à mesurer, et à revoir si cela suffit à faire imiter ceux qui vivent du grenier.
- **Le lac peut s'effondrer et des villageois mourir de faim.** [0006](0006-premier-calibrage.md) et [0020](0020-une-vie-puis-l-histoire.md) écartaient une survie écrite dans un chiffre. Cette fiche lit le principe autrement : ce qu'on refuse, c'est un résultat fabriqué par une valeur cachée ou une conclusion dictée au joueur, pas un modèle dont les comportements ont des conséquences. « On survit toujours seul » était aussi une thèse écrite dans un chiffre. Si la fiche est acceptée, [0001](0001-fable-sans-etiquette-politique.md) et AGENTS.md sont à préciser dans ce sens, par une fiche.
- **La taille du lac devient le premier réglage du monde** : elle décide de la population que le village peut atteindre.
- **Les saisons à pied raccourcissent** : on pêche chez soi, il ne reste qu'un trajet, en barque, vers le grenier. `LIFE_PACING` est à remesurer.
- **La barque invite à croire qu'elle compte** (aller plus loin, trouver un bon coin). Elle ne compte pas : il n'y a qu'un stock. Le lac doit aussi rester assez grand pour ne pas être encombré quand le village grandit.
- **Le chef vit du grenier qu'il remplit par le dû.** Trois effets à mesurer. Un chef qui fixe un dû nul vide le grenier dont il mange, puis a faim : un chef non joueur fixe le dû selon sa seule disposition, sans regarder son propre repas. Un chef en place ne pêche ni ne verse : il ne peut être choisi à nouveau que par le chemin de l'âge. Le joueur chef n'a plus de geste au lac ni au grenier pendant dix ans : ses saisons de chef ne comptent pas dans la disposition que ses enfants héritent, et il faut vérifier que ces chapitres restent intéressants à jouer.
- **Un développement possible : l'officier de justice.** Aujourd'hui, seuls les villageois sanctionnent, et d'autant plus volontiers que leur disposition est haute : dans un village d'égoïstes, personne ne fait respecter le dû. Un officier nourri par le grenier, comme le chef, sanctionnerait ceux qui versent moins que le dû, quelle que soit la disposition des autres. C'est le levier envisagé pour qu'un village d'égoïstes ne reste pas sans règle. À décider par une fiche, avec ses coûts : il mange sur un grenier que les égoïstes ne remplissent pas, et ce qu'il change doit se mesurer, pas se supposer.
- **Ce qui est reporté**, parce que le grenier est maintenant un stock avec des sorties : l'officier de justice, d'autres règles de partage que le chef pourrait choisir, un quota de pêche.
- **Hors de cette fiche**, parce qu'elles ne dépendent pas du modèle : trois idées discutées le même jour, notées ici pour ne pas les perdre, et qui restent à décider.
  - **Les âges des chapitres.** Le premier chapitre commence à 15 ans et déborde sur 16, l'âge adulte du moteur : quatre saisons sans geste, puis un saut de 16 à 25. Deux voies : commencer à 16 ans, ou passer l'âge adulte à 15 (un paramètre du moteur, donc à mesurer).
  - **Des dialogues plus riches.** Une phrase d'accueil, puis des questions que le joueur choisit de poser (ce que tu as pris, ce que tu as versé, comment ça va chez toi, ce que font les autres d'après toi). Le contenu de la phrase vient des deux traits du moteur ; le ton vient de l'identifiant, comme les habits, et jamais de la disposition, pour que le chiche ne soit pas antipathique par construction.
  - **Un registre du village chez le chef**, plutôt qu'un scribe qui serait un personnage hors du modèle. Il ne donne que des mesures du moteur (ce qui est versé, le lac, les habitants, les morts de faim, les sanctions, les chefs et leurs règles), jamais la disposition moyenne.
- **Ordre de construction proposé :**
  1. un prototype de mesure du modèle seul, sans toucher au moteur publié, pour proposer des valeurs qui atteignent les cibles (fait le 2026-12-10 : `src/proto/pecheurs/`, `pnpm pecheurs`) ;
  2. Henri valide les valeurs, les cibles et la place de chaque fait stylisé (fait le 2026-12-10, voir « Étape 2 : décisions d'Henri ») ;
  3. le moteur, avec `rules.ts`, `paramSpec.ts`, les tests et `pnpm robustness` avant et après, dans le même commit ;
  4. le labo et le prototype en texte ;
  5. la carte et les gestes du jeu ;
  6. la spec, la vision et le README.

## Mesures du prototype et décisions du 2026-12-10

L'étape 1 de l'ordre de construction est faite : `src/proto/pecheurs/` suit cette fiche saison par saison, à part du moteur publié, et `pnpm pecheurs` écrit un rapport (le lac seul, les cibles, les faits du moteur transposés, des trajectoires). Les chiffres ci-dessous viennent de ce rapport, sur 5 à 10 graines, dans un village mélangé (disposition 0,5 ± 0,2, influençabilité 0,7 ± 0,15) de 30 habitants. Le prototype garde les valeurs du moteur pour tout ce que la fiche ne change pas ; les choix d'interprétation qu'il fait sont notés dans son code.

### Ce que la mesure a montré

- **L'hiver resserre la fenêtre du dilemme.** Le calcul de cette fiche (0,13 à 0,23) est fait sans hiver. Avec un hiver qui divise la prise par deux, le rapport `maxCatch` ÷ capacité par villageois doit valoir environ 0,20 pour que le dilemme existe au départ (plein effort à moins de 0,9 fois la prise du meilleur effort) sans que le lac s'effondre avant que le village ait grandi d'un cinquième. L'exemple de la fiche (24 et 150) ne donne aucun dilemme (0,99). Des valeurs qui tiennent les cibles du lac : capacité 200 par villageois et `maxCatch` 40. La capacité par villageois décide seule de ce que chacun peut manger : il en faut environ 160 pour un adulte et un enfant. La fenêtre étroite est à présenter comme telle : le résultat dépend d'une valeur précise.
- **Avec l'effort à 1 − modération, un village généreux meurt de faim.** Le poisson étant la seule nourriture, un villageois de disposition 0,9 (modération d'environ 0,85) prend 2 à 6 poissons quand il en mange 8. Au-delà d'une modération d'environ 0,2, se retenir n'aide plus le lac et affame celui qui se retient.
- **Sans condition de réserve, seule la faim freine les naissances.** Un enfant met 15 ou 16 ans à pêcher : la génération née dans l'abondance arrive quand le lac baisse déjà, et le village dépasse ce que le lac nourrit, puis connaît une famine. Avec une natalité de 0,25 (valeur du moteur), la population explose ; vers 0,05, le village monte à 80 ou 90 habitants puis perd une grande partie d'entre eux. Trois freins ont été mesurés et écartés : pas d'enfant dans un foyer qui a eu faim, pas d'enfant si la prise de l'année n'a pas couvert les repas, une natalité proportionnelle au niveau du lac (la seule qui évitait les famines, mais seulement pour une natalité de 0,06).
- **Le grenier accumule des années de repas.** Chacun verse environ la moitié de son surplus selon sa disposition, bien au-delà d'un dû modéré : le grenier monte à 15 000 ou 18 000 poissons. Le secours couvre environ 94 % des besoins sur une partie ; pendant que le lac baisse, personne n'a faim, ce qui laisse naître plus d'enfants, puis le grenier se vide d'un coup.
- **Monter le dû ne secourt pas mieux.** Sans sanctions, le dû ne change rien (mesuré). Avec sanctions, natalité 0,05, effort à 1 − modération : de 0 à 0,8, le secours donné triple, mais les morts de faim passent de 36 à 56-76 par partie et les villages disparus de 0 à 4 sur 10. Un grenier plus gros fait naître plus d'enfants avant que le lac ne lâche. *Nuancé à l'étape 2 : à une natalité de 0,04, le dû réduit les morts de faim.*
- **Les faits du moteur, transposés** (mêmes scénarios et seuils) : F2, F4 et F6 tiennent ; F3 est plafonné par le dû (0,09 à 0,11 pour un seuil de 0,1) ; F5 casse dans la plupart des réglages ; F7 casse partout. Avec la règle de modération retenue, F1 et H1 tiennent.

### Décisions d'Henri

1. **On pêche d'abord de quoi nourrir son foyer** ; la modération ne porte que sur l'effort au-delà : `effort = effort du besoin + (1 − modération) × (1 − effort du besoin)`, où l'effort du besoin est ce qu'il faut, au niveau actuel du lac et pour la saison, pour pêcher les repas du foyer (au plus 1). C'est le pendant du « on mange d'abord » du dépôt. Son prix, mesuré : quand le village est nombreux, chacun pêche au moins son besoin même si le lac s'épuise ; il descend plus bas, et plus de villages disparaissent (natalité 0,05 : 1 sur 10 sans dû, 3 sur 10 avec un dû de 0,3 et des sanctions, 10 sur 10 avec un dû de 0,6).
2. **L'âge adulte passe à 15 ans** : on commence à pêcher à 15 ans. C'est l'une des deux voies notées plus haut pour l'âge des chapitres.
3. **Les naissances restent sans condition**, comme le dit cette fiche ; `birthProbability` vers 0,05, à confirmer. *Confirmée à l'étape 2.*
4. **Le jeu est un bac à sable, pas une partie forcément stable.** Avoir trop d'enfants, ce qui fait mourir de faim la génération suivante, est un mécanisme réel que le joueur doit pouvoir constater. La sixième cible devient : le village peut grandir (plus haute population au moins 1,5 fois le départ, en moyenne sur les graines). Les famines, les chutes de population et les villages disparus sont mesurés et montrés, sans seuil : certaines graines peuvent échouer.

### Étape 2 : décisions d'Henri

Les chiffres de cette partie viennent de `pnpm pecheurs --seeds 10` (recherche et faits), dans le village mélangé, avec la règle « le besoin d'abord ».

1. **Le lac : capacité 200 par villageois, `maxCatch` 40, hiver 0,5.** Ces valeurs tiennent les quatre cibles du lac. Le statut est `hypothese` : tout le dilemme du lac dépend du rapport `maxCatch` ÷ capacité, qui doit rester vers 0,20. `paramSpec.ts` le dira dans la justification.
2. **Natalité : 0,05, une valeur sur le fil, présentée comme telle.**
   - À 0,04, le village grandit à peine : 1,45 fois le départ sans dû, sous le seuil de 1,5.
   - À 0,05, il monte à 2,45 fois le départ.
   - À 0,06, la moitié des villages disparaît sans dû.

   C'est l'un des réglages les plus parlants du bac à sable. Il est à laisser au joueur, sans présenter la valeur par défaut comme la bonne réponse.
3. **L'effet du dû change de sens avec la natalité, et le jeu le laisse trouver.**

   | Natalité | Dû | Morts de faim par partie | Villages disparus |
   |---|---|---|---|
   | 0,04 | 0 | 10 | 1 sur 10 |
   | 0,04 | 0,6 | 4 | 0 sur 10 |
   | 0,05 | 0 | 36 | 1 sur 10 |
   | 0,05 | 0,6 | 72 | 10 sur 10 |

   Dans un village qui ne dépasse pas ce que le lac nourrit, le grenier protège. Dans un village qui dépasse, il nourrit le dépassement et aggrave la famine. Le constat « monter le dû ne secourt pas mieux » ne vaut donc qu'à partir d'une natalité de 0,05. En conséquence :
   - « secourir mieux » ne devient pas une cible ;
   - le dû par défaut reste à 0,3 ;
   - `dueRateMax` reste à 0,6, à la portée du chef, même si ce choix peut être fatal. C'est une conséquence visible, pas un résultat truqué.
4. **Seuils des cibles.**
   - 0,9 pour le dilemme (cible 2), 1,2 fois le village de départ pour l'effondrement (cible 4) et 1,5 pour la croissance (cible 6) sont retenus.
   - Les cibles 3 et 5 valent 0,00 dans les 27 réglages essayés. Mesurées sur les années 1 à 20, elles s'arrêtent avant les famines et n'aident à choisir aucune valeur. Elles deviennent des indicateurs mesurés sur toute la partie, sans seuil : la part des hivers sans secours pour ceux qui n'ont rien versé, et la part des hivers où le grenier n'a pas couvert le secours.
5. **Place des faits stylisés.** Aucun seuil n'est assoupli.
   - **Restent dans `stylizedFacts.ts`** les faits sur le lac, qui ont une source.
     - F4, la tragédie des communs (Hardin, Gordon), tient.
     - F5, les sanctions de la surpêche (Ostrom, Walker et Gardner), casse : 0,04 pour un seuil de 0,05. La piste : avec le besoin d'abord, chacun pêche au moins son besoin, et les sanctions n'agissent que sur ce qui dépasse. À l'étape 3, on mesurera des sanctions au lac qui visent la pêche au-delà du besoin. Ce serait une règle nouvelle, qu'Henri décidera au vu de la mesure. Le moteur ne sera pas commité avec F5 cassé sans qu'il l'ait décidé. *Tranché à l'étape 3 (plus bas) : la cause est démographique, F5 se mesure sur les années 5 à 20.*
   - **Passent dans `calibrationHypotheses.ts`** :
     - F2 et F3 (Fehr et Gächter). Ces faits viennent de jeux de bien public à multiplicateur, alors que le grenier est ici une assurance. F3 est reformulé en « avec sanctions, presque personne ne verse moins que le dû », puisque l'écart de part versée est plafonné par le dû (0,09 pour un seuil de 0,1) ;
     - F1, le village généreux, qui n'a pas de source.
   - **H1** tient et reste une hypothèse.
   - **F6 et F7 (l'invasion)** n'ont pas de source. F6 tient et passe dans les hypothèses. F7 casse dans tous les réglages (−0,08 pour un seuil de 0,2) et quitte les vérifications. C'est un résultat mesuré, à garder dans la fiche du moteur : la disposition peut descendre jusqu'au dû sans être punie, si bien que les sanctions ne contiennent plus l'invasion. C'est l'argument pour l'officier de justice.
6. **La configuration du jeu et la question ouverte de [0029](0029-configuration-du-jeu.md)** (combien de voisins on observe) sont mesurées à l'étape 3, quand l'outil de robustesse fait tourner la configuration du jeu sur le nouveau moteur. Les trois voies de 0029 sont alors présentées à nouveau à Henri.

La fiche reste « Proposée » jusqu'au commit du moteur (étape 3), où son statut et ceux des fiches qu'elle remplace changent. *Fait au commit de l'étape 3.*

### Étape 3 : décisions d'Henri

1. **Les étapes 3 à 5 se font sur une branche, `pecheurs`.** Le nouveau moteur casse le labo, la vie en texte et le jeu, qui parlent encore de champ, de sacs et d'étang, et qui ne seront adaptés qu'aux étapes 4 et 5. Chaque étape y fait un commit, validé par Henri. `main`, déployée sur GitHub Pages à chaque push, ne change pas avant la fusion, quand le jeu tourne sur le nouveau modèle.
2. **F5 (les sanctions de la surpêche) se mesure sur les années 5 à 20, au lieu de 40 à 60.** Le seuil (0,05) ne change pas. La mesure (prototype, 10 graines, profiteurs à 15 %) montre pourquoi le scénario ancien ne convient plus :

   | Natalité | Années 5-20 | Années 10-30 | Années 20-40 | Années 40-60 |
   |---|---|---|---|---|
   | 0,04 | 0,068 | 0,052 | 0,016 | −0,056 |
   | 0,05 | 0,066 | 0,051 | 0,008 | 0,043 |
   | 0,06 | 0,063 | 0,065 | 0,056 | 0,038 |

   Au début, les sanctions préservent bien le lac. Ensuite, un lac mieux tenu nourrit plus d'enfants (à 0,04 : 34 habitants au lieu de 27 vers 40-60 ans), et l'écart sur le lac se perd dans la population. Les naissances sans condition font que la fenêtre ancienne mesure la démographie plus que les sanctions. Les années 5 à 20 couvrent surtout le temps où les enfants nés pendant la partie ne pêchent pas encore (ils commencent à 15 ans). Elles sont aussi plus proches des expériences d'Ostrom, Walker et Gardner, faites avec des groupes de taille fixe. La marge est mince (0,063 à 0,068 pour un seuil de 0,05), et l'outil de robustesse dira ce qu'elle vaut. Une autre règle de sanction au lac (viser la pêche au-delà du besoin) n'a pas été retenue : avec « le besoin d'abord », la modération porte déjà exactement sur ce qui dépasse le besoin, et la cause est démographique.

### Étape 3 : le moteur

Le moteur (`src/sim/`) suit maintenant cette fiche. Avant le commit, il a été comparé au prototype saison par saison sur 80 ans, 3 graines, deux villages et trois réglages (défaut ; sanctions ; chef, 2 voisins, mauvaises années et arrivées) : mêmes chiffres. Les chiffres ci-dessous viennent de `pnpm robustness` (5 graines).

- **Les vérifications.** Restent des faits stylisés : la tragédie des communs (F4) et les sanctions de la surpêche (F5, années 5 à 20). Deviennent des hypothèses : le village généreux, le passager clandestin, les sanctions au grenier reformulées, l'invasion, le village d'égoïstes qui survit, et quatre cibles du calibrage : le lac nourrit un adulte et un enfant au meilleur effort (cible 1), le dilemme du lac (cible 2, < 0,9), la surpêche qui appauvrit avant de tuer (cible 4, plein effort qui nourrit encore au départ, effondrement au-delà de 1,2 fois le village), le village qui peut grandir (cible 6, > 1,5). Les cibles 1, 2 et 4 se calculent sur le lac seul, sans le moteur (`src/checks/lake.ts`). F7 quitte les vérifications ; son résultat est écrit plus haut.
- **Les sanctions au grenier, reformulées.** Mesure : la part de ceux qui ont un surplus et en versent moins que le dû moins l'écart toléré, en année 10, avec 15 % de profiteurs. Elle vaut environ 0,16 sans sanctions (ce sont les profiteurs) et 0,04 avec. Seuil proposé : 0,1, qui sépare les deux cas. Un seuil de 0,2 aurait tenu sans sanctions.
- **Avec les valeurs par défaut, tout tient, mais F5 tient de justesse** : 0,054 pour un seuil de 0,05 (0,066 sur 10 graines dans le prototype). Il casse sous 25 des 115 variations, dont la moitié ou le double de la taille du lac, de la pêche maximale et de la croissance du lac. F4 casse sous 38 variations, surtout celles du lac et de la démographie (espérance de vie, âge maximal au départ).
- **Avec la configuration du jeu, F5 et le passager clandestin cassent**, comme dans l'ancien modèle : F5 à 0,039, le passager clandestin à −0,086 pour un seuil de −0,1. Les autres vérifications tiennent.
- **Le voisinage ([0029](0029-configuration-du-jeu.md)), mesuré dans la configuration du jeu.** Avec 0 voisin (tout le village), F5 et le passager clandestin tiennent, mais l'invasion casse (−0,08 de marge). Avec 2 voisins, F5 et le passager clandestin cassent de peu (−0,01 chacun). Avec 4, 6 ou 10 voisins, F5 tient à peine et le passager clandestin casse toujours de peu. Aucun nombre de voisins ne fait tout tenir.
- **La taille du lac, à pêche maximale égale (40)**, décide aussi du dilemme : petit lac (150), le plein effort vide le lac dès le départ ; lac moyen (200), dilemme dès le départ ; grand lac (300), pas de dilemme au départ, le lac ne s'effondre à plein effort qu'au-delà de 1,9 fois le village. Ce sont les trois tailles proposées au joueur, en remplacement de [0016](0016-taille-de-l-etang-au-choix.md).
- **Les cibles 3 et 5, mesurées sur toute la partie** (village mélangé, 150 ans) : le grenier ne couvre pas le secours dans 0 à 5 % des hivers ; la moitié environ des hivers d'adultes sans enfant qui n'ont rien versé de l'année demandent du secours. Ce second chiffre mêle ceux qui gardent tout et ceux qui n'avaient pas de surplus : ce n'est pas la cible 3 telle que la fiche la décrit.
- **`sanctionFine` n'est plus sourcé** (« à sourcer ») : le rapport de 1 à 3 vient d'un bien public à multiplicateur, et la fiche demande qu'aucun paramètre ne reste sourcé sans que la source dise quelque chose d'un stock.

### Étape 5 : décisions d'Henri

1. **Les lancers viennent en plus du besoin.** Le moteur pêche d'abord ce que mange le foyer ; la modération ne porte que sur l'effort au-delà. Lire les lancers comme l'effort entier (0 lancer, aucune prise) demanderait une règle à part pour le joueur, qui pourrait pêcher sous son besoin. Lire `1 − lancers ÷ 5` comme modération sans le montrer donnerait une image fausse : on rapporterait 8 poissons sans avoir lancé sa ligne. Retenu : à sa cabane, le villageois du joueur pêche d'abord, à l'écran, ce que mange son foyer ; le joueur choisit ensuite de 0 à 5 lancers en plus, et sa modération vaut 1 − lancers ÷ 5. Le moteur ne change pas.
2. **L'étape 5 se fait en deux sessions.** Le cœur du jeu (`src/game/core/`, sans Phaser, testé) et les textes sont faits d'abord ; les scènes, l'interface et les graphismes ensuite, dans une session à part.

Choix faits avec le cœur, à éprouver en jouant :

- **Un seul plan pour les deux modes.** Le village de l'observateur et la vie à pied utilisent le même plan (`villageMap.ts`) et la même journée (`walkChoreo.ts`) ; l'ancien plan de l'observateur (`layout.ts`, le champ, l'étang à l'est) est supprimé.
- **La prise se lit lancer après lancer.** Elle est proportionnelle à l'effort ; la saison prévue sur une copie donne la prise du joueur pour sa ligne de conduite, et donc pour chaque nombre de lancers. Exception rare, dite dans le code : quand le lac est presque vide, le moteur réduit la prise de tous pour ne pas pêcher plus qu'il n'y a de poissons, et la prévision des autres dépend alors de la prise du joueur.
- **Au grenier, le joueur porte des poissons entiers** sur son surplus arrondi ; sa part vaut poissons portés ÷ poissons de surplus. Le moteur compte au dixième.
- **L'ordre de la rive au grenier** : chaque maison arrive à son tour, sans décalage individuel, d'un bout de l'arc à l'autre.
- **Une saison à pied dure 60 secondes**, au lieu de 75 : il ne reste qu'un trajet. Provisoire, à remesurer en jouant.
- **Un enfant possible** est proposé une fois par chapitre en âge fertile, sans condition de réserve.

### Ce qui reste ouvert

- La question de [0029](0029-configuration-du-jeu.md), avec les mesures de l'étape 3 ci-dessus.
- La fragilité de F5 : le fait tient avec les valeurs par défaut, sans marge.
- Le seuil des sanctions au grenier (0,1), proposé.
- Préciser [0001](0001-fable-sans-etiquette-politique.md) et AGENTS.md sur « pas de morale », par une fiche.
- Les étapes 5 (scènes et interface) et 6 de l'ordre de construction. L'étape 4 est faite (le labo et la vie en texte).

