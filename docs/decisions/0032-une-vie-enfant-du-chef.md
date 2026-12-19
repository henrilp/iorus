# 0032. Une vie en trente minutes : naître enfant du chef, un temps qui ne saute pas, un petit village, aucun but annoncé

- Statut : Proposée ; [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) en remplacerait le rythme ; [0046](0046-les-regles-s-entendent-et-se-notent.md) en remplace les récits de l'enfance
- Date : 2026-12-11

## Contexte

La vie jouée suit aujourd'hui [0020](0020-une-vie-puis-l-histoire.md) et [0030](0030-une-vie-a-pied.md) : cinq chapitres d'environ une année, à 15, 25, 35, 45 et 55 ans, à pied, avec un geste au lac et au grenier à chaque saison, et dix années qui passent vite entre deux chapitres. Henri doute de l'attrait de cette structure. Les mesures et le brouillon des moments ([MOMENTS.md](../MOMENTS.md)) disent déjà pourquoi :

- **Le joueur pèse peu.** Un villageois qui verse 80 % au lieu de 20 % fait monter la part versée par les autres de 0,03 dans un village de 30, de 0,08 dans un village de 10 (mesures de 0020). Le geste répété à chaque saison change donc un nombre que personne ne voit bouger.
- **La conséquence se lit au lieu de se sentir.** Entre deux chapitres, dix ans passent : le lien entre un choix et son effet passe presque toujours par un résumé.
- **Les visages ne durent pas.** En dix ans, le village double ou triple et les voisins changent ; MOMENTS.md craint que l'ouverture d'un chapitre devienne « une liste d'inconnus ».
- **La marche ne peut pas porter une vie.** À 60 ou 75 secondes par saison, une année dure 4 à 5 minutes ; une vie de 60 ans en demanderait 4 à 5 heures. Les chapitres sont venus de cette contrainte, pas d'un choix de jeu.
- **Les années de chef sont pauvres.** Le chef ne pêche pas et ne décide que du dû et des sanctions ; il n'est chef que si le tirage le désigne, et peut ne jamais l'être.

Henri propose une autre forme : une vie entière en une trentaine de minutes, le joueur né enfant du chef, qui apprend petit à petit le fonctionnement du village puis le gouverne. Il cite Galérapagos, jeu de société coopératif où un petit groupe doit survivre ensemble, chacun pouvant aussi tirer son épingle du jeu. Il souhaite aussi un mode pour les joueurs qui veulent rejouer une graine et chercher de meilleurs choix.

## Options envisagées

Pour la forme de la vie :

1. **Garder les cinq chapitres de 0020.** Ce qui existe déjà, mais avec les défauts listés plus haut.
2. **Des chapitres plus nombreux et plus courts**, tous les cinq ans par exemple. Les sauts sont plus courts, mais ce sont toujours des sauts, et chaque chapitre doit encore réintroduire les visages.
3. **Une vie en temps continu**, qui accélère et ralentit sans jamais sauter, le joueur né enfant du chef. On voit les visages vieillir et les enfants grandir ; le levier qui pèse le plus (les règles, d'après 0020) est donné au joueur.
4. **Une dynastie** : plusieurs vies enchaînées, le joueur reprenant son héritier à sa mort. Écartée pour l'instant : trente minutes, c'est une vie. Elle reste ouverte pour plus tard.

Pour la place de chef :

1. **Le tirage du moteur** ([0026](0026-le-chef.md), [0027](0027-chemins-du-chef-equilibres.md)) : la place du joueur dans la partie dépendrait d'un tirage, et une vie pourrait passer sans jamais gouverner.
2. **Une place à gagner** : le joueur est l'enfant du chef, mais la succession suit les chemins du moteur ; sa conduite de jeune adulte compte pour l'obtenir. Plus riche, mais incertaine. Écartée pour commencer, elle pourra revenir.
3. **Une chefferie héréditaire garantie** : la coutume de ce village veut que l'enfant succède au parent. Retenue pour commencer.

Pour le but :

1. **Un but annoncé**, comme la survie du groupe dans Galérapagos. Écarté : il dirait au joueur ce qui compte. Un but « le village survit » ferait du I un simple moyen ; un but double « le village et ta lignée » présenterait les deux comme une opposition à arbitrer.
2. **Aucun but annoncé, des faits montrés.** Retenu.

Pour la taille du village : garder un village de départ de 30 (le joueur pèse 0,03) ou le réduire à une douzaine d'adultes (environ 0,08 dans les mesures de 0020, et des visages qu'on peut connaître). Galérapagos se joue à 12 au plus.

## Décision

Forme : option 3. Chef : option 3. But : option 2. Village : une douzaine d'adultes au départ.

### Une vie en temps continu

- **Le temps ne saute jamais.** Il coule à un rythme qui change selon l'âge du joueur et ce qui se passe, et s'arrête pour une décision ou une conversation. Le joueur peut le ralentir ou l'accélérer ; trente minutes est le rythme par défaut, pas une contrainte.
- **Le rythme proposé, à mesurer**, réuni dans la configuration du jeu et affiché dans l'aide comme `LIFE_PACING` aujourd'hui :

  | Période | Âges | Durée visée | Par an, environ |
  |---|---|---|---|
  | Enfance | 0 à 14 ans | 4 minutes | 17 secondes |
  | Jeunesse | 15 à 29 ans | 8 minutes | 30 secondes |
  | Chefferie | 30 ans à la mort | 14 minutes | 30 secondes |
  | Après la mort | 50 ans de chronique | 3 minutes | 4 secondes |

  À 30 secondes par an, une saison dure environ 7 secondes.
- **La ligne de conduite devient le contrôle principal** ([0022](0022-le-joueur-conduit-son-villageois.md)). À ce rythme, un geste à chaque saison n'est plus possible.
- **Le geste sert à apprendre.** Aux premières fois (première pêche à 15 ans, premier passage au grenier, première sanction possible), le temps ralentit jusqu'au rythme d'une saison à pied ; le geste fixe la ligne de conduite, comme dans 0030. Ensuite, la ligne s'applique seule, et le joueur la change depuis le panneau ou lors d'un moment.
- **On marche toujours dans le village**, pour parler, regarder le lac et le grenier, voir qui pêche et qui a faim. Pendant que le joueur parle, le temps s'arrête, comme aujourd'hui.

### Naître enfant du chef

- **Le joueur naît, à 0 an, enfant du chef du village.** Au lancement, le chef est son parent.
- **Enfance (0 à 14 ans) : on apprend en regardant.** L'enfant ne pêche pas et ne verse rien ; il suit son parent, et chaque règle du village s'apprend par une scène vue : le dû que fixe le parent, l'hiver, le grenier qui secourt, une sanction, un voisin qui a faim. Ce sont des récits, jamais de faux choix (règle des moments). C'est aussi là que le joueur rencontre ceux de son âge, qu'il retrouvera toute sa vie.
- **Jeunesse (15 à 29 ans) : on vit sous les règles de son parent.** Ligne de conduite, enfants, sanctions au cas par cas : le joueur subit comme pêcheur le dû et les sanctions que fixe son parent.
- **La passation, proposée : à 30 ans, ou à la mort du parent si elle arrive avant.** Le jeu le présente comme une coutume du village, pas comme une évidence. Un calcul rapide, sur l'espérance de vie seule (60 ans, écart 8, sans la faim), montre que la mort du parent décide souvent :
  - si le parent a entre 18 et 45 ans à la naissance du joueur, comme le moteur le tire aujourd'hui, il meurt avant les 15 ans du joueur environ une fois sur neuf, et avant ses 30 ans une fois sur deux ;
  - s'il a entre 18 et 25 ans, presque jamais avant 15 ans, et environ une fois sur sept avant 30 ans.

  Proposé : le parent est tiré parmi les adultes de 18 à 25 ans, pour que la jeunesse sous ses règles dure le plus souvent quinze ans. Si le parent meurt quand même avant les 15 ans du joueur, un chef désigné par les chemins du moteur assure l'intérim jusque-là.
- **Chefferie (30 ans à la mort) : le joueur gouverne pour la vie.** Il fixe le dû et les sanctions autorisées ([0031](0031-village-de-pecheurs.md)), peut encore sanctionner, et décide de ses enfants. Le chef ne pêche pas et le grenier nourrit son foyer en premier : un dû élevé protège d'abord sa propre maison. Le jeu le dit, sans commentaire.
- **La succession du joueur, proposée : il désigne l'héritier parmi ses enfants adultes**, l'aîné par défaut. Sans enfant adulte à sa mort, les chemins du moteur choisissent un nouveau chef. Les règles en vigueur restent jusqu'à ce que le successeur les change ([0026](0026-le-chef.md)).

### Un petit village

- **Une douzaine d'adultes au départ** dans la vie jouée. La capacité du lac reste proportionnelle au village de départ (200 par villageois, [0031](0031-village-de-pecheurs.md)) : le dilemme du lac ne change pas.
- **Quelques personnes qui durent**, nommées et toujours reconnaissables : le parent, ceux de l'âge du joueur, ses enfants. Elles sont désignées par leurs liens (« ta sœur », « le fils de Paul »), et leurs répliques sont tirées du moteur.
- **Pas de nouveaux venus dans la vie jouée.** *Ajouté le 2026-12-13, au vu des mesures (plus bas).* Le lac ne grandit pas quand ils arrivent : chaque groupe ajoute des bouches sans rien ajouter au lac, et les nouveaux venus deviennent la première cause de famine. Le jeu dirait alors que des gens venus d'ailleurs affament le village, ce que [0025](0025-nouveaux-venus-en-option.md) veut éviter. Ce serait un effet mécanique du modèle, pas un résultat qu'on veut montrer. Le bac à sable de l'observateur les garde, en option : le joueur y règle tout lui-même et en voit les conséquences.

### Aucun but annoncé

- **Le jeu ne dit jamais ce qu'il faut viser.**
- **À la fin, des faits côte à côte**, tous tirés du moteur, sans « contre » ni classement : combien de temps le village a duré et combien il compte d'habitants à la fin de la chronique, combien de tes descendants vivent, combien de gens ont eu faim de ton vivant et après, l'état du lac et du grenier, le dû et les sanctions en vigueur. Le village et la lignée y figurent parmi d'autres faits, jamais comme les deux termes d'un choix.
- **Sur une même graine, la fin compare avec les vies précédentes du joueur.** Celui qui veut faire mieux se fixe lui-même une cible. La liste des faits montrés est large, sinon le chiffre affiché seul deviendrait un but caché.
- **Rejouer une graine** : depuis le début, ou depuis un point de reprise (au moins la passation, à 30 ans). Le journal et le déterminisme le rendent possible ([0022](0022-le-joueur-conduit-son-villageois.md)).
- **Ce que le joueur trouvera en cherchant à faire mieux vaut pour ce village et cette graine**, pas pour les humains. Le jeu le dit : les valeurs dont dépend le résultat (la natalité, « sur le fil » dans [0031](0031-village-de-pecheurs.md)) sont des hypothèses.

## Conséquences

### Ce que le moteur doit gagner

Chacun de ces points demande la mise à jour de `rules.ts` et, quand il touche le modèle de tous, sa propre fiche et une nouvelle passe de `pnpm robustness`.

- **A. Le joueur naît à 0 an, enfant du chef.** `playerStartAge` existe ; il faut que le parent soit tiré parmi les adultes de 18 à 25 ans et qu'il soit le chef au lancement. *Fait le 2026-12-14 (plus bas).*
- **B. La succession héréditaire, en option** : passation à l'âge fixé ou à la mort du parent, intérim, désignation de l'héritier par le joueur. Seul le village de la vie jouée l'active ; les vérifications désactivent déjà le chef (`GAME_CHECK_PARAMS`), donc les faits stylisés ne bougent pas. *Fait le 2026-12-14.*
- **C. Un aléa qui ne se rebat pas.** Aujourd'hui, tout l'aléa passe par un seul flux (`src/sim/rng.ts`) : le nombre de tirages dépend de qui est vivant et de qui peut être sanctionné. Changer un choix à 20 ans change donc tout le hasard qui suit, jusqu'aux mauvaises années (`src/sim/engine.ts`, tirées dans le même flux). Rejouer une graine ne compare alors rien de fiable, ce que 0020 notait déjà. Il faut que chaque tirage ne dépende que de la graine, de sa nature, de qui et de quand. C'est une décision d'architecture, avec sa fiche : elle change toutes les parties, donc les chiffres de chaque fait, sans en changer la loi. À faire avant tout prototype de comparaison. *Fait le 2026-12-13 : fiche [0033](0033-alea-par-cle.md).*
- **D. Le village de la vie jouée à une douzaine d'adultes, sans nouveaux venus, avec des enfants au départ.** La configuration du jeu ([0029](0029-configuration-du-jeu.md)) sert aujourd'hui aux deux modes et active les nouveaux venus : la vie jouée a besoin de ses propres réglages par-dessus, et l'outil de robustesse doit revérifier les deux. *Fait le 2026-12-14 : `LIFE_PARAMS` et `LIFE_SIZE`.*

### Ce qu'il faut mesurer avant de construire

- **Combien de petits villages tiennent toute une vie.** Avec une douzaine d'adultes, le hasard des naissances et des morts pèse plus. Une vie qui s'arrête à 25 ans parce que le village s'est éteint est un échec de rythme. À mesurer sur 20 à 50 graines. *Mesuré le 2026-12-11 (plus bas).*
- **L'âge réel de la passation** selon l'âge du parent à la naissance, et la fréquence de l'intérim, avec la faim en plus de l'espérance de vie. *Mesuré le 2026-12-11.*
- **Combien de joueurs ont des gens de leur âge** dans un village de douze adultes, avec une natalité de 0,05. *Mesuré le 2026-12-11.*
- **Les faits stylisés et les hypothèses avec ce village**, par l'outil de robustesse. Aucun seuil ne s'assouplit sans le dire à Henri. *Mesuré le 2026-12-11.*

### Ce qui change dans le jeu

- **0020 et 0030 seraient en partie remplacées** si cette fiche est acceptée. De 0020 : les cinq chapitres, le début à 15 ans, et le chef seulement par tirage. Restent : une vie puis l'histoire, aucun but, la ligne de conduite, le voisinage, la chronique. De 0030 : le rythme (une saison à pied, les chapitres) et le geste à chaque saison. Restent : le plan, la saison prévue sur une copie (pour les gestes des premières fois), les formes en pixels, l'accueil.
- **La journée des villageois** (la chorégraphie de chaque saison, [0031](0031-village-de-pecheurs.md)) ne se joue en entier qu'aux saisons ralenties. Au rythme ordinaire, la carte montre l'état du village (le lac, le grenier, les claies de séchage) comme le fait l'observateur.
- **MOMENTS.md est à réécrire** autour de l'enfance, de la jeunesse et de la chefferie, si la fiche est acceptée. Les moments de chapitre (4, 5, 6) disparaissent ; ce qui change autour du joueur se voit en continu. Le moment 16 (des nouveaux venus) quitte la vie jouée.

### Ce qui reste fragile

- **Les années de chef restent pauvres.** Le dû et les sanctions ne remplissent sans doute pas quatorze minutes. D'autres leviers sont possibles, pris parmi les institutions observées dans la gestion des communs (Ostrom, à vérifier) : un plafond d'effort au lac, la fermeture du lac une saison, l'ordre du secours au grenier. Chacun serait une règle nouvelle, avec sa fiche. On ne les ajoute que si un prototype montre ce manque.
- **Le facteur qui décide des famines est hors de portée.** D'après [0031](0031-village-de-pecheurs.md), le dépassement vient de la natalité, que le joueur ne règle que pour ses propres enfants. Celui qui cherche les meilleurs choix finira par le voir. Un levier du chef sur les naissances sentirait le tract : pas de réponse pour l'instant.
- **L'enfance n'a pas de décision.** Quatre minutes sans choix, c'est long si les scènes sont pauvres. Elle doit rester courte et accélérable.
- **Le chef de départ ne change pas d'avis.** Un chef non joueur fixe ses règles selon sa disposition, pas selon ce qu'il voit. Pendant l'enfance et la jeunesse, le joueur verra les conséquences de règles fixes, pas un parent qui gouverne. Un chef qui réagit à l'état du village serait une règle nouvelle, à sourcer ou à poser comme hypothèse.
- **Une chefferie héréditaire est une institution.** Le jeu la présente comme la coutume de ce village, sans la commenter ([0001](0001-fable-sans-etiquette-politique.md)).
- **Le joueur ne pêche qu'une quinzaine d'années.** Devenu chef, il ne pêche plus ; la ligne de conduite au lac ne compte que de 15 à 30 ans.

### Ordre de construction proposé

1. Les mesures ci-dessus. *Faites le 2026-12-11, avec le moteur lui-même plutôt que le prototype de mesure (plus bas).*
2. L'aléa par clé (C), avec sa fiche. *Fait le 2026-12-13 ([0033](0033-alea-par-cle.md)).*
3. La naissance du joueur et la succession héréditaire (A, B), le petit village (D). *Faits le 2026-12-14 (plus bas).*
4. Un prototype en texte de la chefferie, adapté de `vie/` : une graine fixe, un point de reprise à la passation, la fin avec ses faits comparés. Si rejouer un quart d'heure de chefferie pour faire mieux n'intéresse pas en texte, le reste n'y changera rien. *Construit le 2026-12-14 (plus bas).*
5. Ensuite seulement, le rythme continu dans le jeu à pied. *Plan chiffré le 2026-12-14, à valider (plus bas).*

## Mesures du 2026-12-11

Mesures exploratoires, hors dépôt, avec le moteur lui-même et la configuration du jeu ([0029](0029-configuration-du-jeu.md)) : deux voisins observés, mauvaises années, nouveaux venus par groupes de 5 (`arrivalSize`), un chef. Le moteur n'a pas encore la succession héréditaire : le joueur naît à 0 an (`playerStartAge` = 0), enfant d'un adulte de 18 à 45 ans tiré par le moteur, suit « comme mes voisins » au lac et au grenier, et accepte d'avoir des enfants. Le chef est celui des chemins du moteur, jamais le joueur. Chaque partie dure jusqu'à 50 ans après la mort du joueur. Village mélangé, 200 graines par cas. Une mort de faim est une mort avant l'âge tiré de la durée de vie.

### Le petit village tient, mais il affame

| Cas | Village éteint du vivant du joueur | Village encore là 50 ans après sa mort | Joueur mort de faim | Joueur mort avant 30 ans | Sa génération morte de faim |
|---|---|---|---|---|---|
| 12 adultes | 3 % | 60 % | 48 % | 20 % | 59 % |
| 30 adultes | 1 % | 77 % | 20 % | 2 % | 32 % |
| 12 adultes, 15 % de profiteurs | 3 % | 51 % | 43 % | 21 % | 59 % |
| 12 adultes, natalité 0,04 | 2 % | 67 % | 38 % | 12 % | 52 % |
| 12 adultes, sans chef (dû 0,3) | 1 % | 53 % | 51 % | 24 % | 72 % |
| 12 adultes, sans nouveaux venus | 0 % | 71 % | 10 % | 0 % | 26 % |
| 12 adultes, sans mauvaises années | 1 % | 55 % | 45 % | 17 % | 60 % |
| 30 adultes, sans nouveaux venus | 0 % | 89 % | 3 % | 0 % | 8 % |

« Sa génération » : ceux nés dans les dix premières années, hors joueur. Le joueur n'est pas défavorisé : il meurt de faim à peu près comme ceux de son âge.

- **Les nouveaux venus sont la cause principale.** Ils arrivent par 5 quelle que soit la taille du village, alors que la capacité du lac est fixée par le village de départ : dans un village de 12, c'est 40 % de bouches en plus. Sans eux, la faim du joueur passe de 48 % à 10 %. Les mauvaises années ne changent presque rien.
- **Sans nouveaux venus, le petit village reste plus dur que le grand** (10 % contre 3 % de joueurs morts de faim, 26 % contre 8 % pour sa génération), mais une vie s'y joue jusqu'au bout.

### La passation

| Âge du parent à la naissance | Parent mort avant les 15 ans du joueur | Avant ses 30 ans | Âge du joueur à la mort du parent (médiane) |
|---|---|---|---|
| 18 à 25 ans | 0 à 2 % | 19 à 37 % | 33 à 37 ans |
| 26 à 45 ans | 12 à 19 % | 70 à 81 % | 21 à 24 ans |

Les fourchettes couvrent les huit cas du tableau précédent et deux autres essayés (12 adultes sans chef, sans nouveaux venus ni mauvaises années ; de même avec 30 adultes) ; 54 à 65 graines sur 200 ont un parent de 18 à 25 ans. Avec la faim, le parent meurt avant les 30 ans du joueur plus souvent que le calcul sur l'espérance de vie seule ne le disait (jusqu'à une fois sur trois au lieu d'une fois sur sept). La proposition tient : avec un parent de 18 à 25 ans, l'intérim est rare, et le joueur devient chef à 30 ans dans deux tiers à quatre cinquièmes des vies.

### Les gens de son âge

À 15 ans, le joueur a en moyenne 1,3 personne de son âge, à 3 ans près, et aucune dans un quart des vies (12 adultes). Avec 30 adultes : 3,5, et aucune dans 3 % des vies. L'ami d'enfance que prévoit cette fiche manquera souvent ; un village de départ qui compte déjà des enfants y répondrait.

### Les vérifications

L'outil de robustesse, partie « configuration du jeu », avec la taille des villages de vérification (`SIZE`) passée de 30 à 12 dans une copie. Avec 5 graines, comme le rapport habituel : F1 (la tragédie des communs) casse nettement (−0,39), ainsi que H1, H2 et H5 ; F2 tient. Cinq graines, c'est peu pour un si petit village : la base seule a été reprise sur 20 graines.

| Configuration du jeu, 20 graines | F1 | F2 | H1 | H2 | H5 |
|---|---|---|---|---|---|
| 30 adultes, nouveaux venus par 5 | **−0,08** | **−0,02** | **−0,10** | **−0,02** | 2,72 |
| 30 adultes, sans nouveaux venus | 0,07 | **−0,03** | 0,03 | **−0,03** | 0,33 |
| 12 adultes, nouveaux venus par 5 | **−0,30** | 0,02 | **−0,23** | **−0,01** | **−7,10** |
| 12 adultes, nouveaux venus par 2 | **−0,09** | 0,01 | **−0,08** | **−0,02** | **−1,13** |
| 12 adultes, sans nouveaux venus | **−0,12** | **−0,01** | **−0,02** | **−0,01** | **−0,09** |

Les autres vérifications (H3, H4, H6 à H9) tiennent dans tous ces cas. Aucun seuil n'a été changé.

- **Le problème existe déjà avec 30 adultes.** Sur 20 graines, F1 et H1 cassent avec la configuration actuelle du jeu, alors que le rapport sur 5 graines les donne comme tenant (F1 à 0,16). Les nouveaux venus les font casser : sans eux, les deux tiennent. Cela touche la question ouverte de [0029](0029-configuration-du-jeu.md), indépendamment du petit village.
- **Le petit village casse F1 à lui seul.** Sans nouveaux venus, F1 vaut −0,12 avec 12 adultes. Le fait reste vrai du modèle, mais un si petit village ne permet plus de le voir : le hasard démographique le noie.

### Ce qu'il faut décider

À trancher par Henri ; rien n'est changé dans le moteur ni dans les vérifications.

1. **Les nouveaux venus** : des groupes proportionnés au village, ou aucun dans la vie jouée. Cela vaut aussi pour le village de 30. *Tranché le 2026-12-13 : aucun dans la vie jouée ; le bac à sable les garde (voir « Un petit village »).*
2. **Les vérifications restent sur 30 adultes.** Le petit village de la vie jouée serait une configuration de jeu qui ne prouve pas les faits stylisés, et le jeu le dirait. *Tranché le 2026-12-13 : oui ; `SIZE` reste à 30 dans `src/checks/compositions.ts`.*
3. **La partie « configuration du jeu » de l'outil de robustesse passe à au moins 20 graines** : sur 5, elle est trop optimiste. *Tranché le 2026-12-13 : oui ; elle tourne sur au moins 20 graines, quel que soit `--seeds`.*
4. **Un village de départ avec des enfants**, pour que le joueur ait des gens de son âge. *Tranché le 2026-12-13 : oui, pour la vie jouée ; à construire avec D, et à mesurer.*

## Étape A, B, D : le moteur (2026-12-14)

### Ce qui est fait

- **Quatre paramètres nouveaux**, au statut `hypothese`, décrits dans `paramSpec.ts` et dans les règles : `hereditaryChief` (non par défaut), `chiefHandoverAge` (30), `playerParentAgeMax` (45 par défaut, c'est-à-dire sans restriction) et `initialChildren` (0 par défaut). Avec leurs valeurs par défaut, le moteur donne exactement les mêmes parties qu'avant : le balayage et la configuration du jeu de l'outil de robustesse sont identiques, nombre pour nombre.
- **A.** Le joueur naît à 0 an, d'un parent qui l'a eu entre 18 et 25 ans, chef dès le départ. Faute d'adulte de départ de 18 à 25 ans, le parent est le plus jeune en âge d'avoir un enfant.
- **B.** La place de chef n'a pas de mandat. L'héritier est l'enfant désigné, sinon l'aîné ; il prend la place à la fin de l'année de ses 30 ans, ou à la mort du chef s'il est adulte. Un héritier encore enfant attend sa majorité pendant qu'un chef choisi par les trois chemins assure l'intérim ; si cet héritier meurt, le chef d'intérim garde la place. Sans héritier, les trois chemins élisent un chef qui fonde une lignée. Le joueur chef peut désigner l'un de ses enfants (`{ kind: 'heir' }`).
- **D.** `LIFE_PARAMS` et `LIFE_SIZE` dans `src/sim/gameConfig.ts` : la configuration du jeu, plus 12 adultes, aucun nouveau venu, le joueur né enfant du chef, la chefferie héréditaire et 8 enfants au départ. Elle n'est pas encore branchée sur le jeu ni sur la vie en texte, qui gardent leurs chapitres à 15, 25, 35, 45 et 55 ans : elle sert aux mesures et au prototype de la chefferie.
- **L'outil de robustesse** revérifie aussi la configuration de la vie jouée (`--only life`), sur au moins 20 graines, avec le village de 30 adultes des vérifications.
- **Les textes du chef**, dans le jeu et la vie en texte, séparent le chemin (tiré au sort parmi…, ou à la suite de son parent) et ce que dure la place (un mandat, l'intérim, la coutume), pour rester justes quand la place n'a pas de mandat.

### Trois choix faits en construisant, à valider

1. **Le joueur est l'héritier désigné de son parent, même s'il a des aînés.** Les enfants de départ donnent souvent au parent un enfant plus âgé que le joueur. Avec la seule règle de l'aîné, ce frère ou cette sœur prenait la place, et le joueur ne gouvernait pas. Le jeu le dira : ton parent t'a désigné.
2. **La capacité du lac compte les enfants de départ.** Sans cela, les 8 enfants deviennent adultes en une dizaine d'années, le village passe à une vingtaine d'adultes sur un lac fait pour 12, le lac s'effondre vers 20 ans, et le joueur meurt de faim dans 99 % des vies (médiane 19,5 ans). C'est le même mécanisme que les nouveaux venus : des bouches en plus sans rien ajouter au lac. Rien ne change sans enfants de départ.
3. **8 enfants au départ.** Mesuré plus bas : c'est assez pour que le joueur ait presque toujours des gens de son âge, sans doubler les famines comme 12 enfants.

### Mesures

Hors dépôt, avec le moteur et `LIFE_PARAMS`, 200 graines, village mélangé. Le joueur suit « comme mes voisins » et accepte des enfants ; devenu chef, il garde les règles de son parent, aucune décision n'est simulée. Chaque partie dure jusqu'à 50 ans après sa mort.

| Cas | Parent hors 18-25 ans | Intérim | Joueur chef | Âge à la passation (médiane) | Années de chef (médiane) | Mort avant 30 ans | Mort de faim | Âge de mort (médiane) | Village éteint de son vivant | Village encore là 50 ans après | Gens de son âge à 15 ans (moyenne ; aucun) | Morts de faim de son vivant (moyenne) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Vie jouée, 8 enfants | 9 % | 1 % | 100 % | 30 | 25 | 0 % | 17 % | 58,5 | 0 % | 75 % | 3,1 ; 3 % | 12,8 |
| Sans enfants au départ | 9 % | 1 % | 100 % | 30 | 25 | 1 % | 10 % | 58,3 | 1 % | 77 % | 1,4 ; 22 % | 3,4 |
| 12 enfants au départ | 9 % | 1 % | 100 % | 30 | 25,3 | 0 % | 20 % | 58,5 | 0 % | 78 % | 4,0 ; 0 % | 22,5 |
| 8 enfants, natalité 0,04 | 9 % | 1 % | 100 % | 30 | 26 | 0 % | 7 % | 59,8 | 0 % | 91 % | 2,9 ; 5 % | 4,0 |

- **La structure tient** : le joueur devient chef dans toutes les vies, à 30 ans en médiane, pour environ 25 ans. L'intérim reste rare.
- **Des enfants au départ coûtent des famines.** Avec 8 enfants, 12,8 morts de faim du vivant du joueur en moyenne, contre 3,4 sans enfants ; le joueur meurt de faim dans 17 % des vies au lieu de 10 %. Le village de départ est plus nombreux, et il dépasse plus tôt ce que le lac nourrit. Avec une natalité de 0,04, les famines retombent à 4,0 : la natalité reste le réglage qui décide (voir « Ce qui reste fragile »).
- **Dans 9 % des graines, aucun adulte de départ n'a 18 à 25 ans**, et le parent est plus âgé.

### Robustesse

`pnpm robustness --only life`, 20 graines, avec la capacité du lac qui compte les enfants de départ. Les vérifications gardent leur village de 30 adultes et désactivent le chef ; la configuration de la vie jouée y ajoute donc l'absence de nouveaux venus et 8 enfants au départ. Comparée à la configuration du jeu sur les mêmes 20 graines :

| Vérification | Configuration du jeu | Configuration de la vie jouée |
|---|---|---|
| F1 | **−0,17** | 0,08 |
| F2 | **−0,03** | **−0,04** |
| H1 | **−0,06** | 0,02 |
| H2 | **−0,02** | **−0,04** |
| H4 | **−0,01** | 0,09 |
| H5 | **−20,70** | 2,90 |

H3 et H6 à H9 tiennent dans les deux. Sans nouveaux venus, F1, H1, H4 et H5 tiennent de nouveau ; F2 et H2 cassent toujours, comme dans la configuration du jeu, ce qui rejoint la question ouverte du voisinage ([0029](0029-configuration-du-jeu.md)). Sur 20 graines, la marge de H5 reste fragile (sur 100, elle cassait dans la configuration du jeu, voir [0033](0033-alea-par-cle.md)). Aucun seuil n'a été changé.

## Branchement sur le jeu et la vie en texte (2026-12-14)

La vie à pied du jeu et la vie en texte prennent maintenant `LIFE_PARAMS` et `LIFE_SIZE` : le joueur naît enfant du chef, dans un village de 12 adultes et 8 enfants, sans nouveaux venus. Le village regardé de l'observateur garde la configuration du jeu (0029), nouveaux venus compris.

C'est un branchement provisoire, en attendant le temps continu (étape 5) :

- **Les chapitres ne changent pas** (15, 25, 35, 45 et 55 ans). La vie s'ouvre sur « Ta naissance », qui dit que le parent est le chef et que la place reviendra au joueur à 30 ans, selon la coutume. L'enfance passe ensuite d'un trait jusqu'au premier chapitre, comme les dix années entre deux chapitres. Ce premier chapitre ne compare rien avec l'enfance : le joueur était trop jeune pour voir.
- **La passation tombe entre deux chapitres**, à 30 ans. Les deux cartes du chef (le dû, puis les sanctions) arrêtent alors le temps, comme le faisaient déjà les cartes graves. Leur titre devient « La place de ton parent » quand la place vient du parent.
- **Les textes ne parlent plus de mandat** pour dire que le chef ne pêche pas, puisque la place peut ne pas en avoir.
- **Le prototype en texte** part de la même configuration, avec une case pour la chefferie héréditaire et 12 villageois au départ ; ses autres réglages restent modifiables.

Sur 40 graines, les deux vies vont jusqu'à la chronique, et le joueur reçoit la place dans toutes. Le geste au lac et au grenier ne compte donc que de 15 à 30 ans, et seuls deux chapitres (15 et 25 ans) se jouent avant la chefferie : c'est la faiblesse attendue de ce branchement, que le temps continu doit corriger.

## Étape 4 : rejouer la chefferie, en texte (2026-12-14)

### Ce qui est fait

- **Un point de reprise à la passation.** La vie en texte inscrit chaque geste du joueur (une saison, laisser passer le temps, un choix, la ligne de conduite, les règles). La première fois que la place de chef lui revient, elle garde les gestes faits jusque-là. Reprendre, c'est refaire ces gestes sur les mêmes réglages : la vie est la même jusqu'à la passation, récit compris (les moments déjà vus, les séries de fautes des voisins). Un récit le dit, puis les cartes du chef s'ouvrent. On a écarté une reprise par le seul journal du moteur ([0022](0022-le-joueur-conduit-son-villageois.md)) : elle refait le village, mais pas l'état du récit, et les mêmes choix n'auraient pas toujours donné la même vie.
- **Fidèle** : sur 30 graines et deux façons de jouer, les 60 reprises faites avec les mêmes choix refont exactement les mêmes faits de fin.
- **La fin compare les vies jouées sur la graine**, côte à côte et sans classement : l'âge à la mort, les années de chef, les décisions de chef, les morts de faim du vivant du joueur et après, le village, les descendants, le lac, le grenier et les règles à la fin. Une note dit que ces faits valent pour ce village et cette graine, et qu'ils dépendent d'hypothèses, la natalité d'abord. Les vies sont gardées tant que les réglages et la graine ne changent pas, pas d'une visite à l'autre.
- **Pas encore fait** : la même chose dans le jeu à pied, et une reprise depuis la naissance avec d'autres choix de jeunesse (on peut revivre depuis la naissance, mais sans point de reprise plus tôt). *Fait le 2026-12-14 dans le jeu à pied, et plus largement : on revient à n'importe quel choix, depuis une frise de la vie ([0034](0034-comparer-les-vies-d-une-graine.md)).*

### Ce que les règles du chef changent : presque rien

Avant de juger le prototype en jouant, on a mesuré ce qu'il peut montrer. 40 graines, la configuration de la vie jouée, le joueur suit « comme mes voisins » et veut des enfants. À la passation, on essaie les 28 règles possibles (7 valeurs du dû, 4 choix de sanctions), sans autre décision, jusqu'à la mort du joueur puis 50 ans de plus.

| Fait | Moyenne | Écart entre la meilleure et la pire règle, sur une même graine (médiane ; moyenne) | Écart-type d'une graine à l'autre |
|---|---|---|---|
| Morts de faim de la passation à la mort du joueur | 14,5 | 0 ; 3,7 | 19,3 |
| Morts de faim dans les 50 ans après | 21,8 | 3 ; 7,8 | 20,2 |
| Habitants à la fin | 10,5 | 1 ; 4,9 | 13,6 |
| Descendants en vie à la fin | 0,8 | 0 ; 0,5 | 2,1 |

- **Le dû ne change rien de 0 à 50 %** (14,6 morts de faim en moyenne pour chaque valeur ; 13,8 à 60 %). Il n'agit que par la peur des sanctions au grenier ([0031](0031-village-de-pecheurs.md)), et les famines ne viennent pas du grenier.
- **Les sanctions au lac pèsent un peu** : 11,0 habitants à la fin au lieu de 9,9 sans aucune sanction.
- **Sur 10 graines sur 40, les 28 règles donnent exactement les mêmes famines et la même population.** Sur 5, le village s'éteint quelle que soit la règle.
- **Dans le prototype, les autres choix comptent davantage** que les règles : avec d'autres réponses aux moments après la passation (les enfants, les sanctions données soi-même), les faits de fin diffèrent dans 53 reprises sur 60, mais souvent de peu.

C'est le manque que « Ce qui reste fragile » annonçait : rejouer la chefferie pour faire mieux montrera presque toujours le même village, parce que ce qui décide des famines (la natalité, face à ce que le lac peut nourrir) est hors de portée du chef. Ajouter un levier sur le lac n'y suffirait pas : dans le modèle de Schaefer, aucune règle de pêche ne nourrit durablement plus de gens que le rendement maximal du lac. Une règle de pêche peut retarder la famine ou la répartir autrement, pas l'éviter. Un levier du chef serait donc plutôt sur qui a faim que sur combien : par exemple l'ordre du secours au grenier, que le chef fixe déjà en partie, puisque son foyer passe en premier. C'est une piste, pas une décision : elle demanderait sa propre fiche, et une source pour l'institution. *Décision d'Henri du 2026-12-14 : la piste est gardée pour plus tard.*

## Étape 5 : le plan du temps continu (2026-12-14, à valider)

Henri veut avancer sur le jeu avant l'équilibrage. Ce plan dit comment le jeu à pied passe des chapitres au temps continu, sans toucher au modèle : aucune règle du moteur ne change, `rules.ts` non plus. Les points marqués **À trancher** attendent Henri.

### Ce qu'on a mesuré pour le chiffrer

40 vies, la configuration de la vie jouée, le joueur garde sa ligne de conduite :

- **L'âge à la mort** : 60 ans en médiane, 46 ans pour les 10 % les plus courtes, 70 ans pour les 10 % les plus longues (de 41 à 76).
- **Les cartes graves sont rares** : en 40 vies, 5 cartes de faim et 7 de sanction reçue, une carte d'enfant et deux cartes de chef par vie. Tout le reste des arrêts vient aujourd'hui des chapitres (environ 9 cartes de chapitre par vie). Sans chapitres, le temps coulerait donc dix minutes et plus sans que rien ne demande au joueur de décider. C'est le premier problème que le plan doit régler.

### Le rythme

Les valeurs de la décision, plus haut, gardées. Avec l'âge médian à la mort :

| Période | Âges | Par an | Durée, vie médiane (60 ans) | Vie courte (46 ans) | Vie longue (70 ans) |
|---|---|---|---|---|---|
| Enfance | 0 à 14 ans | 17 s | 4 min 15 | 4 min 15 | 4 min 15 |
| Jeunesse | 15 à 29 ans | 30 s | 7 min 30 | 7 min 30 | 7 min 30 |
| Chefferie | 30 ans à la mort | 30 s | 15 min | 8 min | 20 min |
| Saisons à pied | voir plus bas | 60 s la saison | environ 3 min | environ 3 min | environ 3 min |
| **Total, sans les arrêts** | | | **environ 30 min** | **environ 23 min** | **environ 35 min** |

Ces durées valent au rythme par défaut, sans compter le temps que le joueur passe à pied : celui-là lui appartient.

- **Le temps ne saute plus.** Plus de chapitres ni de « laisser passer dix ans » : chaque saison passe, au rythme de l'âge du joueur. Une saison dure 4 secondes dans l'enfance, 7,5 secondes ensuite.
- **Le joueur règle la vitesse** : pause, ×½, ×1, ×2, ×4. En pause, il peut toujours marcher et parler ; seul le temps s'arrête. **À trancher** : faut-il aussi un « avance rapide jusqu'au prochain moment », qui ressemblerait aux sauts qu'on retire ?
- **La vitesse n'est jamais enregistrée.** Seuls les gestes le sont ([0034](0034-comparer-les-vies-d-une-graine.md)) : une saison passée à ×4 ou en marchant donne la même vie. Le déterminisme et la frise ne changent pas.
- **La chorégraphie des villageois suit déjà la fraction de saison écoulée** (`walkChoreo.ts`) : elle se joue telle quelle, plus vite. Sous 3 secondes par saison (×4 en jeunesse, ×2 dans l'enfance), la carte montre seulement l'état du village, comme l'observateur.

### Les saisons à pied

*Décision d'Henri du 2026-12-14 : on garde deux sortes de saisons, à pied et rapides. Le joueur doit pouvoir prendre son temps pour découvrir le village et parler aux gens, sans chercher à tout optimiser ; sa ligne de conduite reproduit ensuite ce qu'il a fait.*

- **Une saison à pied ne presse pas.** La journée du village se joue en 60 secondes, comme aujourd'hui (les autres pêchent, passent au grenier, rentrent). Ensuite, la saison attend : elle ne se termine que quand le joueur va dormir. Il peut marcher, parler, regarder le lac et le grenier aussi longtemps qu'il veut.
- **Aux premières fois, la saison se joue à pied**, et le geste fixe la ligne de conduite, comme aujourd'hui (0030) :
  - les deux premières saisons à 15 ans : la première pêche à la cabane, le premier passage au grenier ;
  - la première saison de chef : le joueur voit les autres pêcher et verser sans lui.
- **À la demande** : à tout moment, adulte, le joueur peut vivre la saison en cours à pied (« Vivre cette saison à pied »). C'est le seul moyen de faire un geste hors des premières fois ; sinon, sa ligne de conduite s'applique.
- **À trancher** : seulement les premières fois et la demande, ou aussi une saison à pied à chaque rendez-vous (plus bas) ?

### Une option écartée : une année par saison jouée

Proposée puis écartée le 2026-12-14 : faire jouer une année entière comme une seule saison à pied (un passage à la cabane et au grenier par an), le moteur gardant ses quatre saisons. Le joueur aurait fait un geste chaque année, mais au prix d'une course d'environ 30 secondes par an, d'une prévision sur l'année et d'un hiver invisible. Henri préfère que le joueur prenne son temps quand il marche, et que la ligne de conduite fasse le reste. Passer le moteur à une saison par an (`seasonsPerYear` = 1) a été écarté aussi : presque tous les paramètres sont comptés par saison, il faudrait tout recalibrer.

### Les rendez-vous, à la place des chapitres

Pour que le temps continu ne coule pas dix minutes sans décision, sans ajouter de règle au moteur :

- **Tous les 5 ans, au printemps, une carte « Tes N ans »**, à 15, 20, 25 ans, et ainsi de suite. Elle reprend ce que disent les cartes de chapitre d'aujourd'hui (le village, le lac, le grenier, ce qui a changé chez les voisins et les enfants), sans saut. Elle propose de revoir la ligne de conduite, et pour le chef, les règles. **À trancher** : tous les 5 ans (environ 8 arrêts par vie), ou tous les ans en plus léger (une ligne qui ne bloque pas) ?
- **Les cartes graves restent** (la faim, une sanction reçue, un enfant possible, la place de chef), avec leur délai.
- **Une carte nouvelle pour le chef : l'héritier.** Quand le premier enfant du joueur chef devient adulte, puis à chaque naissance d'un enfant qui pourrait lui succéder, le joueur peut désigner son héritier. Le moteur le permet déjà (`{ kind: 'heir' }`), l'interface ne le propose pas.
- **La carte d'enfant** est aujourd'hui posée une fois par chapitre : elle le sera une fois par rendez-vous, pour garder la même fréquence.

### L'enfance

- **On apprend en regardant** : des récits tirés d'événements réels du moteur, jamais de faux choix. Le premier hiver, le premier dû que fixe le parent, le premier secours du grenier, la première sanction vue, une mort de faim, la naissance d'un frère ou d'une sœur, un voisin de son âge.
- **Ils ne bloquent pas** : ils s'affichent en bandeau, le temps continue ; le joueur met en pause s'il veut lire. Seul le récit de la naissance et celui des 15 ans (la première pêche) arrêtent le temps.
- **L'enfant marche dans le village** et parle aux villageois, comme aujourd'hui ; parler arrête le temps.
- Les textes de ces récits demandent de réécrire [MOMENTS.md](../MOMENTS.md) pour l'enfance (étape 5c).

### La fin

- **La chronique reste en texte pour l'instant**, calculée d'un coup comme aujourd'hui, puis la frise. La jouer sur la carte (50 ans à 4 secondes par an) viendra plus tard, si le reste tient.
- **La frise ne change pas de principe** : les gestes par âge. Les fins de saison n'y sont pas ; les réponses aux rendez-vous et aux cartes graves y sont.

### Ce qui ne change pas

- Le moteur, ses règles et ses paramètres ; `LIFE_PARAMS`.
- La vie en texte (`vie/`) garde ses chapitres : c'est un prototype.
- Le village regardé de l'observateur.

### Ordre de construction

- **5a. Le temps dans la session** (`walk.ts`), *faite le 2026-12-14 (plus bas)* : le rythme par âge dans `LIFE_PACING`, la fin des chapitres, les rendez-vous, les saisons à pied aux premières fois et à la demande, la carte de l'héritier. `WALK_VERSION` passe à 2 et les vies de référence sont refaites. Tests : la durée d'une vie au rythme ×1, le nombre d'arrêts par vie sur 40 graines, le déterminisme quelle que soit la vitesse.
- **5b. L'interface**, *faite le 2026-12-14 (plus bas)* : la vitesse et la pause, la jauge de la saison, « Vivre cette saison à pied », la chorégraphie accélérée ou l'état seul.
- **5c. L'enfance**, *faite le 2026-12-14 (plus bas)* : les récits d'apprentissage, avec la réécriture de MOMENTS.md pour l'enfance.
- **5d. Jouer, puis décider** : Henri joue une vie entière ; on ajuste le rythme et les rendez-vous ; si la forme convient, cette fiche est acceptée, et 0020 et 0030 passent à « en partie remplacées ».

### Ce que le plan ne règle pas

- **Les années de chef restent celles où le joueur pèse le moins** (étape 4, plus haut) : le plan leur donne des rendez-vous et une carte de plus, pas plus de poids. C'est le premier endroit où le temps continu risque de paraître creux. L'équilibrage, ou un levier nouveau (l'ordre du secours, gardé pour plus tard), y répondra.
- **La part de la chefferie dépend de l'âge à la mort**, que le joueur ne choisit pas : 16 ans de chef sur 46 pour une vie courte, 40 sur 70 pour une vie longue, soit d'un tiers à plus de la moitié de la vie.

## Étape 5a : le temps continu dans la session (2026-12-14)

Henri a pris les choix par défaut des trois points à trancher : pas d'avance rapide jusqu'au prochain moment, pas de saison à pied automatique aux rendez-vous, des rendez-vous tous les cinq ans qui arrêtent le temps.

### Ce qui est fait

- **Plus de chapitres** (`src/game/core/walk.ts`). Chaque saison passe, au rythme de `LIFE_PACING` : une année de 17 secondes dans l'enfance, de 30 secondes ensuite, au rythme ×1. L'interface passera la vitesse choisie (étape 5b) ; la session ne la connaît pas, et elle n'est jamais enregistrée.
- **Les saisons à pied** : les deux premières saisons d'adulte et la première saison de chef, puis à la demande (« Vivre cette saison à pied », un geste enregistré). La journée du village dure 60 secondes, puis la saison attend que le joueur aille dormir. Pêcher et porter au grenier ne se font qu'à pied ; le reste du temps, la ligne de conduite s'applique. Le bilan d'une saison ne s'affiche que pour une saison vécue à pied.
- **Les rendez-vous**, à 15 ans puis tous les cinq ans, au printemps : ce qui s'est passé depuis le précédent, l'état du village, les voisins et les enfants. On peut y revoir sa ligne de conduite, et le chef ses règles. La carte d'enfant, posée une fois par chapitre, l'est une fois par rendez-vous.
- **La carte de l'héritier** : quand un enfant du joueur chef devient adulte, s'il a au moins deux enfants, il peut désigner celui qui lui succédera.
- **`WALK_VERSION` passe à 2** et les vies de référence sont refaites ; le joueur scripté vit aussi des saisons à pied et désigne un héritier.

### Mesures

40 vies, la configuration de la vie jouée, le joueur garde sa ligne de conduite et veut des enfants ; une saison à pied compte pour sa seule journée (60 secondes), sans le temps que le joueur y passerait en plus :

- **Durée au rythme ×1** : 29,9 minutes en médiane, 23,5 pour les 10 % les plus courtes, 35,1 pour les 10 % les plus longues (de 20 à 37,4).
- **Arrêts par vie** : 9,4 rendez-vous, une carte d'enfant, les deux cartes du chef, 0,8 carte d'héritier, 0,2 sanction reçue, 0,1 faim ; 3 saisons à pied.
- **Adulte, au plus 4,75 ans sans arrêt** (rendez-vous, carte ou saison à pied). Un test le vérifie, ainsi que la durée médiane.

### Écarts au plan

- **« Vivre cette saison à pied » est aussi offert à l'enfant**, qui ne fait pas de geste mais peut prendre le temps de regarder et de parler : c'est l'esprit de la décision d'Henri sur les saisons à pied.
- **La prévision de la saison n'est calculée qu'à sa première lecture.** Elle rejoue toute la partie, ce qui coûte quand chaque saison passe ; une saison sans interface ne la lit pas. Les tests du jeu passent de 50 à 3 secondes. Elle ne touche jamais au moteur.
- **La pause et la vitesse n'existent pas encore** : elles viennent avec l'étape 5b. D'ici là, parler à un villageois arrête le temps, et le texte de la naissance le dit. *Faites à l'étape 5b.*

## Étape 5b : la vitesse du temps (2026-12-14)

- **Dans le bandeau, la pause et quatre vitesses** : ×½, ×1, ×2, ×4 (`LIFE_PACING.speeds`). La touche P met en pause et reprend. En pause, le joueur marche et parle ; seul le temps s'arrête, et l'invite le dit. La vitesse vaut aussi pour la journée d'une saison à pied.
- **La vitesse reste hors de la partie** : l'interface multiplie le temps qu'elle donne à la session, qui ne la connaît pas ; elle n'est jamais enregistrée. Une saison passée en un pas ou en cent donne la même vie (test des vies de référence).
- **Quand une saison dure moins de 3 secondes à l'écran** (`choreographyMinMs` : ×2 dans l'enfance, ×4 ensuite), la journée des villageois n'est plus jouée : ils restent chez eux, le lac et le grenier montrent leur état, et l'aube et la nuit ne clignotent plus. Un test vérifie ce seuil.
- **Vérifié dans le navigateur** : en pause, la saison ne bouge pas pendant que le joueur marche ; à ×4, cinq saisons d'enfance passent en cinq secondes, villageois immobiles.
- **Reste pour l'étape 5c** : les récits de l'enfance. Puis Henri joue une vie entière (5d). *5c faite (plus bas).*

## Étape 5c : les récits de l'enfance (2026-12-14)

- **Huit récits, chacun une fois par vie**, la première fois que l'événement arrive dans la partie, tant que le joueur est enfant : le premier hiver, le dû (à 2 ans), quelqu'un de son âge (à 4 ans), une naissance chez son parent, un secours du grenier, une sanction vue, une mauvaise année, une mort de faim. Tous sont tirés de l'état du moteur ; le détail est dans [MOMENTS.md](../MOMENTS.md), section « Le jeu à pied en temps continu ».
- **Ils ne demandent rien et n'arrêtent pas le temps** : un bandeau, en bas à gauche, les montre l'un après l'autre, neuf secondes chacun (un clic passe au suivant). Une vie reprise à un geste ne remontre pas ceux déjà vus.
- **Ils ne sont pas enregistrés** : ce ne sont pas des gestes. Une vie refaite par ses gestes raconte exactement les mêmes (testé).
- **Sur 40 enfances**, 4,75 récits en moyenne : l'hiver et le dû dans toutes, quelqu'un de son âge dans 37, une sanction dans 28, un secours dans 15, une mauvaise année dans 16, une naissance dans 14, aucune mort de faim.
- **Le bandeau des bilans et des récits passe en bas à gauche** : en haut à droite, il cachait les boutons du bandeau, qui tient maintenant sur deux lignes.

Il reste l'étape 5d : Henri joue une vie entière ; on ajuste le rythme, les rendez-vous et les récits ; si la forme convient, cette fiche est acceptée.

