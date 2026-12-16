# 0035. Un dû fixe par foyer : un nombre de poissons par saison, payé sur ce qui reste après les repas, et un petit don libre en plus

- Statut : Acceptée, en partie remplacée par 0036
- Date : 2026-12-15
- Remplace en partie : [0031](0031-village-de-pecheurs.md) (la forme du dû, le dépôt, la faute au grenier)

## Contexte

Henri a joué une vie entière à vitesse réelle ([0032](0032-une-vie-enfant-du-chef.md), étape 5). Deux constats sur le grenier :

- **La chefferie est creuse.** Pendant 29 ans de chefferie, une seule décision de règles a compté. Le dû n'a coûté à personne et personne n'a eu faim.
- **Le grenier déborde.** Il est passé de 2 311 poissons aux 15 ans du joueur à 15 766 à sa mort, alors que le joueur avait fixé un dû nul en devenant chef. Le dû n'est donc pas ce qui remplit le grenier. [0031](0031-village-de-pecheurs.md) l'avait déjà mesuré : chacun verse environ la moitié de son surplus selon sa disposition, bien au-delà d'un dû modéré, et le grenier monte à 15 000 ou 18 000 poissons.

Henri part d'un cas réel : un dû calculé sur le surplus est compliqué à prélever. Pour le connaître, il faudrait savoir ce que chacun a pêché et ce que mange chaque foyer, ce que personne ne sait dans un village. Un montant fixe par maison se vérifie d'un coup d'œil : on a apporté ses poissons, ou pas.

La règle actuelle a un deuxième défaut, qui explique en partie le premier constat. Le dû est une part du surplus, et celui qui n'a pas de surplus ne verse rien. Le dû ne pèse donc jamais quand la saison est mauvaise, qui est justement le moment où il devrait coûter.

Dans le moteur, un foyer est un adulte et les enfants à sa charge ; chaque adulte a sa maison. « Par maison » et « par foyer » désignent donc la même chose, et le dû porte sur chaque adulte qui pêche.

## Options envisagées

La forme du dû :

1. **Une part du surplus**, comme aujourd'hui. Personne ne pourrait la prélever, et elle ne coûte rien dans une mauvaise saison.
2. **Une part de la prise**, comme une dîme. Elle se voit au retour de pêche. [0031](0031-village-de-pecheurs.md) l'a écartée : on verserait son propre repas pour se faire nourrir ensuite par le grenier. Elle reste aussi un calcul que le joueur doit faire.
3. **Un nombre de poissons par foyer et par saison.** C'est la proposition d'Henri : elle se vérifie à vue, se lit sans calcul (« le dû : 2 poissons ») et coûte dans les mauvaises saisons.
4. **Un nombre de poissons par personne**, enfants compris. Un foyer nombreux paierait plus, ce qui demande un calcul de plus. Henri a proposé « par maison ».
5. **Laisser le chef choisir la forme** (fixe ou part de la prise). Le travail et les tests doublent. Reporté.

Ce qu'on verse en plus du dû :

1. **Le dû comme plancher, et un don libre sans plafond, selon sa disposition**, comme aujourd'hui. Le grenier continue de déborder, quel que soit le dû fixé par le chef.
2. **Le même plancher, plus une perte au grenier** (une part du stock perdue chaque saison). La perte borne le grenier. [0031](0031-village-de-pecheurs.md) l'a écartée comme une complexité inutile ([0028](0028-la-nourriture-se-perd.md) l'appliquait aux réserves), et elle cacherait l'effet du chef : le grenier serait borné par la perte, pas par ses règles.
3. **Le dû seul.** La disposition dit quelle part du dû on paie quand personne ne force à le faire. Personne ne verse au-delà. Ce qui entre au grenier ne dépend que du dû fixé par le chef et de ceux qui le paient. Écarté par Henri : le grenier sert aussi au secours des affamés, et il est logique que les généreux puissent donner plus que le dû. Avec le dû seul, un chef qui fixe un dû nul laisse le grenier vide et les affamés sans secours, sans que personne ne puisse rien y faire.
4. **Le dû, et un don libre plafonné à une petite part du surplus.** Les généreux donnent un peu plus que le dû, mais pas beaucoup plus : au plus `[giftShare]` du surplus qui reste une fois le dû payé. Le don ne se prend que sur le surplus de la saison, jamais sur la réserve : on donne dans l'abondance, pas dans une mauvaise saison. Le plafond borne le grenier sans perte ajoutée, et le don existe même quand le dû est nul.
5. **Le dû, et un don plafonné en multiple du dû** (par exemple jusqu'à une fois et demie le dû). Plus simple à afficher, mais avec un dû nul, personne ne peut plus donner, ce qui va contre la raison même du don.

Sur quoi se paie le dû :

1. **Sur le surplus seulement.** Le dû ne coûterait toujours rien dans une mauvaise saison.
2. **Sur toute la prise, repas compris.** On paierait son repas pour se faire nourrir par le grenier : un aller-retour sans effet, et absurde.
3. **Sur ce qui reste une fois les repas de la saison assurés** : le surplus de la saison, puis la réserve. Une mauvaise saison se paie sur ce qu'on a mis de côté, et le grenier n'a pas à rendre ce qu'on vient de lui donner.

Qui est en faute au grenier :

1. **Celui qui paie moins que le dû, quelle qu'en soit la raison.** C'est ce que voit celui qui collecte : il ne connaît ni la prise ni la réserve des autres. C'est l'argument d'Henri.
2. **Celui qui paie moins que le dû alors qu'il en avait de quoi.** Plus juste, mais il faut connaître la réserve de chacun : on revient au défaut de départ.

Quand le dû se paie :

1. **À chaque saison**, à chaque passage au grenier. L'hiver, où la prise baisse, pèse plus.
2. **Une fois par an.** Plus souple, mais il faut retenir ce qui a été payé dans l'année et l'afficher. Ça ne correspond pas au rythme du jeu à pied, où l'on va au grenier à chaque saison.

## Décision

Henri a choisi, le 2026-12-15 : la forme 3 (un nombre de poissons par foyer), le don plafonné (4), le dû payé sur ce qui reste après les repas (3), une faute qui ne regarde que ce qui a été apporté (1), à chaque saison (1). La fiche reste proposée jusqu'aux mesures : les valeurs de `[dueAmount]`, `[dueAmountMax]` et `[giftShare]` restent à choisir.

La raison principale : avec cette règle, ce que décide le chef pèse sur le grenier, et le don des généreux pèse aussi, sans écraser la règle. Le grenier grossit surtout si le chef fixe un dû haut et si les villageois le paient ; quand le dû est bas, ce sont les généreux qui le remplissent, un peu. Aucune perte n'est ajoutée. Et le dû coûte dans les mauvaises saisons, quand payer se fait sur ce qu'on a mis de côté.

### Les règles

1. **Le dû.** Un nombre de poissons par foyer et par saison, `[dueAmount]`, le même pour tous. Il remplace `[dueRate]`. Sans chef, il vaut sa valeur de réglage. Le chef en place ne pêche pas et ne le paie pas. Un enfant orphelin seul ne le paie pas.
2. **Ce que chacun peut payer.** Ce qui reste une fois les repas de la saison assurés : `capacité = max(0, réserve + prise − besoin)`.
3. **L'envie de donner.** Elle suit la logique de la part versée aujourd'hui : sa disposition, ce qu'il croit de la générosité des autres, et son influençabilité pour doser les deux, avec un peu d'imprévu. C'est la part de ce qu'il a qu'il donnerait de lui-même.
   `envie = (1 − influençabilité) × disposition + influençabilité × [conditionalSlope] × croyance + normale(0, [behaviorNoise]), bornée entre 0 et 1`
4. **Ce que chacun paie du dû.** De lui-même, il en paie son envie fois ce qui lui reste une fois les repas assurés, au plus le dû : un dû petit devant ce qu'on a est payé par presque tous. La peur des sanctions du grenier le pousse vers le dû entier. Il paie cette part du dû s'il en a de quoi, sinon tout ce qu'il peut.
   `de soi-même = min(1, envie × capacité ÷ dû) ; conformité = de soi-même + (1 − de soi-même) × min(1, peur du grenier ÷ [fearSaturation]) ; dû versé = min(conformité × [dueAmount], capacité)`
5. **Le don.** En plus du dû, chacun donne une part de ce qui reste de son surplus de la saison, à proportion de son envie, au plus `[giftShare]`. La peur ne pousse pas le don : il reste libre, et ne pas donner n'est jamais une faute.
   `surplus = max(0, prise − besoin) ; don = envie × [giftShare] × max(0, surplus − dû versé) ; grenier += dû versé + don ; réserve += prise − dû versé − don`
6. **Ce qu'on croit des autres.** La croyance au grenier porte sur l'écart des autres au dû, entre −1 et 1 : payer le dû est la norme et vaut 0 ; ce qu'ils n'ont pas payé de ce qu'ils pouvaient payer compte en moins, rapporté à ce qu'ils pouvaient payer (celui qui n'avait pas de quoi n'est pas pris pour un égoïste) ; leur don compte en plus, rapporté au don le plus haut qu'ils pouvaient faire (`[giftShare]` de ce qui leur restait). La croyance est la moyenne de ces écarts, ramenée entre 0 et 1, chez ceux qui pouvaient payer ou donner ; elle ne change pas quand personne ne le pouvait.
7. **La faute.** Est en faute celui qui a payé nettement moins que le dû, qu'il ait pu payer ou non. L'écart se compte en part du dû, pour garder `[sanctionGap]` et les sanctions graduées de [0021](0021-sanctions-graduees.md) : `écart = (dû − versé) ÷ dû`. Le don n'entre pas dans le calcul : il ne rachète pas un dû impayé. Le reste ne change pas : coût pour celui qui sanctionne, amende perdue, réserve qui ne descend pas sous zéro.
8. **Le chef.** Un chef non joueur fixe le dû selon sa disposition : `[dueAmount] = disposition × [dueAmountMax]`, arrondi au poisson. Le joueur chef choisit un nombre de poissons entre 0 et `[dueAmountMax]`. Le chemin de la générosité désigne ceux qui ont apporté le plus au grenier dans l'année, dû et don compris, en moyenne par saison : c'est ce que voit le village.
9. **Le reste ne change pas** : les repas et le secours, la pêche, la nourriture du chef par le grenier, rien ne se perd.

### Le joueur

- **Au grenier**, il voit le dû en poissons et ce qui lui reste après les repas, et choisit combien de poissons il porte : de 0 au dû, plus au plus `[giftShare]` de ce qui reste de son surplus, comme les villageois les plus généreux. Le joueur porte des poissons entiers ; le plafond du don est arrondi au poisson supérieur, pour qu'un poisson de plus reste possible dès qu'il reste du surplus. C'est une petite avance sur les villageois, qui comptent au dixième, assumée pour que le geste existe.
- **Sa ligne de conduite** au grenier devient : rien, la moitié du dû, le dû, le dû et un peu plus, ou « comme mes voisins » : il fait alors comme un villageois dont l'envie serait ce qu'il croit des autres, sans peur.
- **Le chef** fixe un nombre de poissons, et plus un pourcentage.
- **Les textes** disent « le dû » comme aujourd'hui. Aucun ne parle d'impôt par tête ou proportionnel, ni d'aucun autre nom de doctrine ([0001](0001-fable-sans-etiquette-politique.md)). Le jeu montre une règle et ce qu'elle produit.

### Les paramètres

| Paramètre | Changement | Statut |
|---|---|---|
| `dueRate` | supprimé, remplacé par `dueAmount` | |
| `dueRateMax` | supprimé, remplacé par `dueAmountMax` | |
| `dueAmount` | nouveau : le dû sans chef, en poissons par foyer et par saison | `hypothese` |
| `dueAmountMax` | nouveau : le dû le plus haut qu'un chef peut fixer | `hypothese` |
| `giftShare` | nouveau : la part la plus haute de ce qui reste du surplus qu'un villageois très généreux donne en plus du dû | `hypothese` |

Valeurs retenues après mesure (plus bas) : `[dueAmount]` = 1, `[dueAmountMax]` = 4, `[giftShare]` = 0,1. Pour donner un ordre de grandeur : un adulte mange 8 poissons par saison, un enfant 3, et le surplus d'un pêcheur seul se compte en quelques poissons par saison. `[giftShare]` vaudrait autour de 0,1 ou 0,2 : un très généreux donne 1 ou 2 poissons sur 10 de surplus, contre environ la moitié aujourd'hui pour un villageois moyen. Le critère : le grenier couvre le secours de quelques mauvais hivers, pas des décennies de repas.

## Conséquences

- **C'est un changement de règle du moteur.** `rules.ts` (le dépôt, les sanctions, ce qu'on croit des autres, le chef), `params.ts` et `paramSpec.ts` changent dans le même commit que le moteur. `ENGINE_VERSION` passe à 3. Les vies de référence de [0034](0034-comparer-les-vies-d-une-graine.md) sont régénérées, et les vies enregistrées avec la version 2 ne se rejouent plus, ce que 0034 prévoit.
- **La générosité au grenier se resserre.** Aujourd'hui, un villageois généreux verse la moitié de son surplus et plus. Avec cette règle, il paie tout le dû et donne un peu de ce qui reste. Le « nous » au grenier a deux visages : payer sa part quand personne ne regarde, et donner un peu pour les affamés quand la règle ne le demande pas. Quand le chef fixe un dû nul, le secours ne dépend plus que des généreux, et le jeu le laisse voir. Le grand dilemme reste au lac. Les hypothèses du grenier (le village généreux, le passager clandestin, les sanctions au grenier) sont à remesurer. Leurs scénarios restent dans `calibrationHypotheses.ts`, et aucun seuil ne s'assouplit sans le dire à Henri.
- **Le dû coûte dans les mauvaises saisons.** Un hiver dur ou un foyer nombreux se paient sur la réserve. Celui qui n'a plus rien ne paie pas et devient fautif. Si les sanctions sont autorisées, il peut en recevoir une, et l'amende, prise avant les repas, peut le faire basculer dans la faim ou le secours. C'est dur, et c'est voulu : le jeu doit le laisser voir sans le commenter. À mesurer : combien de sanctions frappent ceux qui ne pouvaient pas payer.
- **Sans sanctions, le dû compte quand même, mais rien n'oblige à le payer en entier.** Aujourd'hui, un dû que personne ne fait respecter ne change rien, puisque chacun verse selon sa disposition. Avec cette règle, chacun paie une part du dû selon sa disposition et ce qu'il croit des autres : monter le dû fait entrer plus de poisson au grenier, même sans sanctions. Les sanctions décident seulement si les moins disposés paient aussi.
- **Le grenier dépend surtout du chef.** Ce qui y entre ne dépasse jamais le dû multiplié par le nombre de foyers, plus `[giftShare]` du surplus de tous. Un chef qui fixe un dû nul ne garde que les dons pour se nourrir et secourir les autres, et vide vite le grenier dont il mange, comme l'avait déjà noté [0031](0031-village-de-pecheurs.md). À mesurer : un dû assez haut pour couvrir le secours d'un hiver ordinaire et nourrir le chef, et le niveau du grenier sur 150 ans pour chaque dû de 0 à `[dueAmountMax]` et plusieurs valeurs de `[giftShare]`.
- **Le risque d'un grenier qui déborde revient si `[giftShare]` est trop haut.** C'est le défaut de départ : la valeur se choisit en mesurant le niveau du grenier, pas en la devinant.
- **La démographie bouge.** [0031](0031-village-de-pecheurs.md) a mesuré qu'un grenier plus gros fait naître plus d'enfants avant que le lac ne lâche. Avec un grenier plus petit, les famines peuvent changer de forme. `birthProbability` reste à 0,05 ; les morts de faim par partie et les villages disparus sont à remesurer.
- **La chefferie aura plus de prise, pas forcément plus d'événements.** Le chef pèse sur le grenier ; mais si rien ne lui montre ce que son dû produit (un grenier qui se vide, des voisins qui ne peuvent plus payer, des sanctions), les rendez-vous resteront calmes. Ce point se règle dans le jeu, pas dans cette fiche.
- **Le jeu.** Le panneau du grenier, les cartes du chef, les rendez-vous, les récits de l'enfance qui parlent du dû, les faits de fin de vie (« dû 30 % » devient « dû 2 poissons »), la ligne de conduite et l'aide changent. Le prototype en texte (`src/vie/`) et le labo aussi.
- **Le don rend le moteur un peu plus long à dire** : deux nombres au lieu d'un (le dû versé, le don), et un paramètre de plus. Le panneau du grenier et le bilan de la saison les montrent séparément.
- **Mesures avant d'accepter** : `pnpm robustness` avant et après, avec les valeurs par défaut et la configuration du jeu ; le niveau du grenier, le secours couvert, les morts de faim et les villages disparus pour plusieurs dus ; une vie jouée à vitesse réelle.

## Mise en œuvre et mesures (2026-12-15)

L'implémentation a corrigé deux points de la proposition. Ils sont écrits plus haut, dans les règles ; voici pourquoi.

1. **Ce qu'on paie de soi-même se mesure à ce qu'on a, pas au dû.** La première version faisait payer « envie × dû », quelle que soit la taille du dû. Un villageois moyen (envie autour de 0,4) ne payait alors que 40 % d'un dû d'un seul poisson, alors qu'il donnait la moitié de son surplus dans l'ancien modèle : la moitié du village était en faute, et les sanctions au grenier passaient de 26 à environ 1 750 par partie dans le village mélangé de 30 avec sanctions. Une deuxième version mesurait l'envie au seul surplus : en hiver, sans surplus, personne ne payait de lui-même, même avec une réserve pleine (25 % sous le dû). La règle retenue mesure l'envie à ce qui reste une fois les repas assurés, réserve comprise : le dû est payé à environ 93 %, et les fautes viennent des profiteurs et de ceux qui n'ont pas de quoi payer (environ la moitié des fautes dans le village mélangé).
2. **La croyance porte sur l'écart au dû, pas sur la part du dû payée.** Avec une croyance sur la part du dû payée, presque tout le monde paie un dû d'un poisson, chacun croit les autres coopératifs, et la coopération conditionnelle ne s'érode plus : dans le village à 15 % de profiteurs, sans sanctions, le niveau du don montait de 0,54 à 0,61 en dix ans. Payer le dû est donc traité comme la norme, qui ne rapporte rien ; le refuser compte en moins, le don en plus (voir plus bas les essais du 2026-12-15). Le niveau du don baisse alors de 0,40 à 0,18 (−0,22), alors que le dû reste payé à plus de 90 %. La règle tient ; la générosité au-delà de la règle s'érode quand rien ne la soutient.

**L'hypothèse du passager clandestin est reformulée** (`calibrationHypotheses.ts`) : elle mesurait la part du surplus versée, elle mesure maintenant le niveau du don (`meanGiftLevel`), avec le même seuil (−0,1 entre l'année 1 et l'année 10). Avec un dû fixe, la part du dû payée ne décline pas (elle passe de 0,91 à 0,92) : ce n'est plus là que le déclin peut se voir. Le seuil n'est pas assoupli, mais la mesure change ; Henri l'a accepté le 2026-12-15, en écartant les deux variantes ci-dessous. L'hypothèse du village généreux mesure la part du dû payée au lieu de la part du surplus, même seuil (0,7).

**Mesures**, avec la croyance sur l'écart au dû, 10 graines, 150 ans, moyennes à partir de l'an 20 (« saisons de repas » : ce que le grenier nourrirait si tout le village en mangeait).

| Village | Grenier | Saisons de repas | Morts de faim par partie | Villages disparus | Sanctions au grenier par partie |
|---|---|---|---|---|---|
| Mélangé de 30, ancien modèle (dû 0,3 du surplus) | 16 515 | 75 | 49,7 | 4 sur 10 | 0 (26 avec sanctions) |
| Mélangé de 30, dû 1, don 0,1 | 5 786 | 28 | 40,7 | 0 sur 10 | 0 (400 avec sanctions) |
| Mélangé de 30, dû 0, don 0,1 | 1 500 | 7 | 29,9 | 0 sur 10 | 0 |
| Mélangé de 30, dû 2, don 0,1 | 11 306 | 50 | 49,1 | 3 sur 10 | 0 (435 avec sanctions) |
| Vie jouée sans joueur, ancien modèle | 6 631 | 38 | 39,6 | 5 sur 10 | 132 |
| Vie jouée sans joueur, dû maximal 4, don 0,1 | 4 161 | 21 | 36,3 | 5 sur 10 | 171 |
| Vie jouée sans joueur, dû maximal 3, don 0,1 | 2 732 | 14 | 34,6 | 3 sur 10 | 153 |

Ce que ces chiffres disent :

- **Le grenier est deux à trois fois plus petit**, et il dépend maintenant du dû : sans dû, il ne garde que les dons, environ 7 saisons de repas ; avec un dû de 2, il remonte à 50.
- **Il reste gros dès qu'il y a un dû.** Un poisson par foyer et par saison suffit à remplir le grenier bien au-delà de quelques mauvais hivers, parce que rien n'en sort hors des famines et de la table du chef. Le critère de la fiche (« quelques mauvais hivers, pas des décennies ») n'est tenu qu'avec un dû nul ou très bas. Borner le grenier demanderait une autre sortie (la perte, écartée par Henri ; un usage du grenier par le chef ; un officier de justice nourri par le grenier). À trancher plus tard.
- **Le constat de 0031 tient toujours** : plus le grenier est gros, plus il y a de morts de faim et de villages disparus, parce qu'il nourrit des naissances avant que le lac ne lâche.
- **Les sanctions au grenier sont plus nombreuses** : environ 400 par partie au lieu de 26 dans le village mélangé avec sanctions, 171 au lieu de 132 dans la vie jouée. La faute ne regarde plus la part du surplus mais le dû entier, et elle frappe aussi ceux qui n'ont pas de quoi payer.
- **Le don pèse peu** : 10 à 20 % de ce qui entre au grenier avec un dû de 1, et presque tout quand le dû est nul.


**Robustesse** (`pnpm robustness`, avant et après, mêmes graines) :

- **Valeurs par défaut** : toutes les vérifications tiennent avant comme après. Le village généreux gagne de la marge (0,02 → 0,27), les sanctions au grenier aussi (0,05 → 0,08). L'invasion casse sous plus de variations (6 → 11 sur 116), le village d'égoïstes garde une marge large (15 → 10), le passager clandestin reformulé garde la sienne (0,03).
- **Configuration du jeu** : le village généreux tient désormais (−0,06 → 0,11). Les autres vérifications qui cassaient cassent toujours : tragédie des communs, sanctions de la surpêche, passager clandestin (−0,02 → −0,01), invasion (−0,01 → −0,05), village d'égoïstes (−20,7 → −7,45).
- **Configuration de la vie jouée** : mêmes états qu'avant. L'invasion devient fragile : marge 0,09 → 0,01, elle casse sous 23 variations sur 135 au lieu de 6. Coopérer coûte moins cher (un dû d'un poisson et un petit don, au lieu de la moitié du surplus), si bien que les profiteurs gagnent moins à ne rien donner.
- **L'indicateur « sans verser »** (part des hivers où ceux qui n'ont rien versé de l'année ont eu besoin du secours) passe à 1,00 partout. Ce n'est pas une erreur de calcul : presque tout le monde paie le dû, si bien que ceux qui n'ont rien versé sont ceux qui n'avaient rien. L'indicateur ne mesure plus ce qu'il voulait mesurer (l'assurance que certains ne paient pas) ; il faudra le redéfinir, par exemple sur ceux qui ne paient pas le dû alors qu'ils le pourraient.
- **Avec la croyance sur l'écart au dû**, retenue le 2026-12-15 (relancé pour les valeurs par défaut et la configuration du jeu, sans la vie jouée) : le passager clandestin gagne nettement. Avec les valeurs par défaut, sa marge passe de 0,03 à 0,12 et il ne casse plus que sous 1 variation sur 116 au lieu de 3 ; dans la configuration du jeu, il tient désormais (−0,01 → 0,06) et ne casse plus que sous 5 variations sur 139 au lieu de 125, quel que soit le nombre de voisins observés. Le reste ne bouge presque pas : invasion 0,08 → 0,07 par défaut ; le village d'égoïstes, qui cassait déjà dans la configuration du jeu, s'en éloigne un peu (−7,45 → −9,53).

## Essais du 2026-12-15 : la croyance, le niveau du dû, les hivers

Henri a fait remarquer qu'on peut aussi refuser le dû par pur égoïsme. Le modèle le permet : un villageois dont l'envie est presque nulle ne paie presque rien du dû, sauf si la peur des sanctions l'y pousse, et environ la moitié des fautes au grenier du village mélangé viennent de villageois qui avaient de quoi payer. La question était de savoir si voir ses voisins refuser le dû doit peser sur ce qu'on croit d'eux. Trois croyances ont été mesurées, dans le village à 15 % de profiteurs, sans sanctions, 10 graines, niveau du don de l'année 1 à l'année 10 :

| Dû | Croyance sur le don seul | Croyance sur l'apport (dû et don, rapportés au plus qu'on pouvait porter) | Croyance sur l'écart au dû (retenue) |
|---|---|---|---|
| 0 | −0,13 | −0,13 | −0,13 |
| 1 | −0,13 | +0,07 | −0,22 |
| 2 | −0,14 | +0,07 | −0,23 |
| 4 | −0,21 | +0,02 | −0,25 |

- **La croyance sur le don seul** ne regarde pas le dû : le refus du dû ne pèse que parce que celui qui le refuse ne donne rien non plus.
- **La croyance sur l'apport, écartée** : payer un petit dû ne coûte presque rien, si bien que même un villageois peu enclin à donner le paie en entier et paraît coopératif (un villageois d'envie 0,5 paraît à 0,78). La croyance monte, et la coopération avec elle. La mesure confond « il a payé ce qu'on lui demandait » et « il est généreux ».
- **La croyance sur l'écart au dû, proposée par Henri et retenue** : payer le dû est la norme et vaut 0, le refuser alors qu'on pouvait payer compte en moins, le don en plus. Celui qui refuse le dû pèse plus que celui qui ne donne rien au-delà. C'est une seule croyance et une seule formule, et le passager clandestin s'érode plus nettement (marge de 0,12 au lieu de 0,03 sur le seuil de −0,1). Avec sanctions, le don s'érode moins (−0,15 avec un dû de 1) mais s'érode quand même : personne ne sanctionne un don absent. Le reste ne bouge presque pas (tableau des mesures plus haut). Deux croyances séparées, l'une sur le dû et l'autre sur le don, auraient été plus fidèles ; Henri ne souhaite pas compliquer le modèle.

**Limite : le refus du dû ne se propage presque pas.** La croyance baisse, mais un dû d'un poisson reste payé par presque tous : la part sous le dû passe même de 0,10 à 0,08 en dix ans. Probablement parce que les réserves grossissent, si bien que payer un poisson demande encore moins d'envie : refuser un petit dû vient surtout de la pauvreté (non vérifié en détail).

**Un dû plus haut, mesuré et laissé pour plus tard.** Village mélangé, sans sanctions, 10 graines, 150 ans, croyance sur l'écart au dû :

| Dû | Part de la pêche de l'année | Sous le dû | Saisons de repas au grenier | Morts de faim par partie | Villages disparus |
|---|---|---|---|---|---|
| 1 | 6 % | 7 % | 28 | 41 | 0 sur 10 |
| 2 | 13 % | 12 % | 50 | 49 | 3 sur 10 |
| 3 | 23 % | 19 % | 77 | 54 | 7 sur 10 |
| 4 | 30 % | 23 % | 102 | 55 | 7 sur 10 |

Plus le dû coûte, plus les égoïstes le refusent, sans rien ajouter au modèle, et le passager clandestin tient toujours. Mais le grenier enfle et les villages meurent davantage.

**Des hivers rudes ne vident pas le grenier** (mesuré avec la croyance sur le don seul). Avec une perte de 70 % ou de 85 % de la prise d'hiver, et une mauvaise année tous les dix ans environ, le grenier reste à 7, 29 et 52 saisons de repas pour un dû de 0, 1 et 2 : le secours ne reprend qu'environ 60 % de ce qui entre. Les morts de faim viennent de famines, quand le grenier se vide (personne ne meurt de faim tant qu'il contient plus de 50 poissons). Avec un dû de 2, presque toutes tombent entre 75 et 125 ans. Un gros grenier secourt tout le monde, la faim ne freine plus les naissances (qui ne dépendent pas de la réserve), le village dépasse ce que le lac nourrit, puis le grenier se vide.

**Henri accepte pour le moment cette fin de village** (trop de naissances, épuisement du lac) ; elle sera revue plus tard. Le dû reste à 1. Un dû réaliste, autour de 10 % de la pêche, demandera une sortie au grenier.
