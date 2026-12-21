# I or Us — Spec v1 « Le village »

Première version jouable. Objectif : savoir si le cœur du jeu est intéressant à regarder avant d'ajouter la société, le zoom et les catastrophes (voir [VISION.md](VISION.md)).

## Périmètre

Dans la v1 :

- Une intro « joue d'abord toi-même » (échelle interpersonnelle).
- Un écran de réglage de la population.
- Un seul village de pêcheurs, au bord d'un lac partagé, avec un grenier qui stocke ce qu'on lui apporte (décision [0031](decisions/0031-village-de-pecheurs.md)).
- Des sanctions informelles activables.
- Les générations, avec un temps accélérable.
- Des questions en fin de partie.
- Le bilingue français / anglais.

Hors v1 : plusieurs villages, classes visibles, pollution, vote de règles, catastrophes, zoom entre échelles, panneau des sources complet (une version simple suffit).

## Parcours du joueur

1. **Écran titre** : I or Us, choix de langue (détectée depuis le navigateur, modifiable).
2. **Intro « Avant le village »** : environ six petites scènes, trois minutes au total. Un bouton permet de passer l'intro ; on joue alors avec un villageois moyen.
3. **Portrait** : une carte qui décrit la manière de jouer du joueur, sans jugement.
4. **Réglage** : composition de la population et options.
5. **Simulation** : le village vit, le joueur observe et contrôle le temps.
6. **Fin** : courbes récapitulatives, questions ouvertes, « rejouer en changeant un paramètre ».

## L'intro « Avant le village »

Le joueur incarne un nouvel arrivant. Il interagit avec trois villageois qui suivent des stratégies différentes : un généreux constant, un réciproque (il rend ce qu'on lui donne), un profiteur. Le joueur ne connaît pas ces stratégies à l'avance.

Scènes envisagées (contenu exact à écrire) :

- **Partager sa pêche** avec un voisin dans le besoin. On mesure la générosité spontanée (jeu du dictateur).
- **Échanges répétés** avec un même voisin, sur trois ou quatre tours. On mesure la réciprocité : est-ce qu'il répond à ce que l'autre a fait (dilemme du prisonnier répété) ?
- **Remplir le grenier commun** avec les trois villageois, sur trois tours, en voyant ce que les autres ont mis. On mesure la contribution et son ajustement aux autres (jeu des biens publics).
- **Pêcher au lac**, sachant que le poisson se renouvelle lentement. On mesure la modération dans un bien commun.
- **Le profiteur a encore pris sans donner** : le joueur peut dépenser un peu pour le sanctionner. On mesure la propension à sanctionner.

Chaque scène est une petite situation narrative avec deux à quatre choix, jamais une question abstraite.

### Le portrait

Le jeu décrit le joueur selon quatre dimensions : générosité spontanée, réciprocité, modération, sanction.

Règles d'écriture :

- Jamais de score moral, de pourcentage d'égoïsme ni de mot péjoratif.
- Chaque trait est situé parmi les comportements observés, par exemple : « Tu as ajusté ta part à celle des autres, comme environ la moitié des gens dans les expériences. » Les chiffres affichés viennent des entrées vérifiées de `src/sources/observed.ts` (voir « Sources » plus bas). Attention : la coopération conditionnelle porte sur un pot commun, pas sur le fait de rendre à quelqu'un ce qu'il a donné.
- Une phrase rappelle que le comportement dépend du contexte et n'est pas une identité figée.
- Ces mesures deviennent les deux traits du villageois du joueur : la générosité spontanée donne sa disposition, la réciprocité son influençabilité.

## Le modèle du village

Cette section donne l'esprit du modèle. Le détail exact (ordre des étapes, formules, valeurs par défaut, statut de chaque paramètre) fait foi dans `src/sim/rules.ts` et `src/sim/paramSpec.ts`, visibles dans le labo ; il n'est pas recopié ici pour ne pas diverger. Les raisons des choix sont dans [docs/decisions/](decisions/README.md).

### Le villageois

| Attribut | Description |
|---|---|
| `disposition` | Entre 0 (tout pour soi, I) et 1 (tout pour le groupe, Us) : ce que le villageois ferait s'il ne regardait personne. Fixée à la naissance, ne bouge ensuite que par imitation. |
| `influence` | Influençabilité, entre 0 (ne regarde pas les autres) et 1 (règle entièrement sa conduite sur eux). Fixée à la naissance. |
| `beliefShare`, `beliefRestraint` | Ce que le villageois croit des autres, en moyenne glissante de ce qu'il observe : leur générosité au grenier, et leur modération au lac. |
| `fearGranary`, `fearLake` | La mémoire des sanctions reçues, une par domaine : elle pousse vers la norme. |
| `wealth` | Réserve de nourriture. |
| `age`, `parentId` | Pour les générations et les lignées. |
| `isPlayer` | Vrai pour le villageois issu du portrait, puis pour sa descendance. |

### Règle de comportement

Deux traits indépendants décident du comportement. La disposition dit ce que le villageois ferait seul ; l'influençabilité dit à quel point il règle sa conduite sur ce qu'il croit que font les autres.

- Au lac comme au grenier, le villageois mélange ce qu'il ferait seul et ce qu'il croit des autres, un peu moins qu'eux (coopération conditionnelle) ; son influençabilité dose le mélange.
- Toutes les combinaisons ont un sens : un égoïste peu influençable est un passager clandestin pur ; un généreux peu influençable est un coopérateur inconditionnel ; un villageois très influençable est un coopérateur conditionnel qui suit le groupe vers le haut comme vers le bas.
- À influençabilité égale, une disposition plus haute ne donne jamais moins (testé villageois par villageois).
- Le comportement ne contient pas d'imprévu : deux villageois aux mêmes traits, aux mêmes croyances et dans la même situation font la même chose (décision [0036](decisions/0036-sans-imprevu-des-comportements.md)).

Ce modèle à deux traits remplace une première version à un seul trait, qui faisait parfois donner davantage à un villageois plus égoïste : voir les décisions [0004](decisions/0004-comportement-a-un-seul-trait.md) et [0005](decisions/0005-deux-traits-disposition-influencabilite.md).

### Le cycle d'une saison (quatre saisons par an)

1. **La saison** : la dernière de l'année est l'hiver, où l'on pêche moins. En option, des mauvaises années font pêcher moins à tout le monde pendant quelques saisons.
2. **La pêche** : chacun vise une prise, ce qu'il lui faut (les repas de son foyer, le dû, ce qui manque à sa réserve d'hiver) plus un excès que sa modération retient, au plus un multiple de ses repas (proposition [0040](decisions/0040-ce-qu-un-foyer-peche.md)). Personne ne pêche plus sans raison. La prise par effort est proportionnelle au stock (modèle de Schaefer), donc plus le poisson se fait rare, plus il faut d'effort pour la même prise. Le chef ne pêche que ce que le grenier et sa réserve ne couvrent pas de ses repas ; le joueur qui vit une saison à pied sans aller à sa cabane ne pêche rien (décision [0042](decisions/0042-le-chef-peche-ce-qui-lui-manque.md)). La pêche ne tire rien au hasard ([0037](decisions/0037-ni-alea-de-peche-ni-variation-a-la-naissance.md)). Le dilemme : chacun gagne à pêcher plus, tous perdent si le lac s'effondre.
3. **Le dépôt au grenier** : chaque foyer doit un dû, un nombre de poissons par saison, payé sur ce qui reste une fois les repas assurés. Un dû petit devant ce qu'on a est payé par presque tous ; la peur des sanctions pousse à le payer en entier. Chacun peut donner un peu plus, selon son envie, au plus une petite part de son surplus (décision [0035](decisions/0035-un-du-fixe-par-foyer.md)). Le grenier ne multiplie rien : il garde, d'une saison et d'une année sur l'autre.
4. **Les sanctions** (deux options indépendantes, grenier et lac) : un villageois peut payer un coût pour faire perdre davantage à un fautif. Au grenier, le fautif a apporté nettement moins que le dû ; au lac, il s'est modéré nettement moins que la moyenne. Les sanctions sont graduées : la peine grandit avec la faute et non avec le nombre de sanctionneurs. La probabilité de sanctionner dépend de la disposition du sanctionneur. Les sanctions n'agissent sur le comportement que par la peur, une par domaine. Voir les décisions [0011](decisions/0011-sanctions-de-la-surpeche.md), [0021](decisions/0021-sanctions-graduees.md) et [0031](decisions/0031-village-de-pecheurs.md).
5. **Les repas et le secours** : le grenier nourrit d'abord le foyer du chef, puis chaque foyer dont la réserve ne suffit pas à ses repas. Chacun mange ; plusieurs saisons de faim consécutives tuent. Puis une part des réserves et du grenier se perd : le poisson séché se garde des mois, pas des années ([0040](decisions/0040-ce-qu-un-foyer-peche.md)).
6. **Les croyances** : chacun révise ce qu'il croit des autres. Au grenier, il juge chacun sur son écart au dû : payer le dû est la norme, ne pas le payer quand on pouvait compte en moins, le don compte en plus. Au lac, il voit la modération des autres.
7. **La mémoire des sanctions** : la peur s'estompe avec le temps.
8. **Le lac se repeuple** selon une croissance logistique (vite à mi-niveau, lentement presque vide ou presque plein). Sa capacité est fixée au départ et ne grandit pas avec le village.

### Les générations (une fois par an)

- **Vieillissement et mort** : espérance de vie avec un aléa, mort prématurée en cas de famine prolongée. La réserve d'un mort va à ses enfants vivants, sinon elle est perdue.
- **Naissances** : un adulte en âge d'avoir un enfant en a un avec une certaine probabilité, quelle que soit sa réserve. L'enfant naît sans rien et reçoit la disposition et l'influençabilité de son parent telles quelles ([0037](decisions/0037-ni-alea-de-peche-ni-variation-a-la-naissance.md)). Ce qui freine le village, c'est la faim : il peut dépasser ce que le lac nourrit, puis connaître une famine. Le jeu est un bac à sable : famines, chutes et villages disparus sont permis ([0031](decisions/0031-village-de-pecheurs.md)).
- **Imitation** : chaque année, un villageois peut rapprocher sa disposition de celle d'un autre qui a gagné davantage au cours de l'année (apprentissage social biaisé par la réussite). La réussite se mesure au revenu, pas à la réserve, qui reflète surtout l'âge et l'héritage (voir [0014](decisions/0014-imitation-du-revenu.md)). Seul ce mécanisme fait évoluer une disposition au cours d'une vie. L'influençabilité, elle, n'est pas imitée : elle reste fixe. On distingue ainsi l'influence à court terme (je donne moins cette saison parce que les autres donnent peu) de l'influence à long terme (ma disposition change parce que je copie ceux qui réussissent).
- **En option** : un chef, qui fixe le dû et décide des sanctions, que le grenier nourrit en premier et qui pêche ce qui lui manque quand le grenier ne suffit pas ([0026](decisions/0026-le-chef.md), [0027](decisions/0027-chemins-du-chef-equilibres.md)), et des nouveaux venus ([0025](decisions/0025-nouveaux-venus-en-option.md)).

### Ce que l'on mesure

Population, richesse moyenne, inégalités de revenu et de patrimoine (indice de Gini), niveau du lac, grenier, part du dû payée, dons, secours donné et non couvert, affamés et morts de faim, disposition et influençabilité moyennes, répartition des dispositions par tranches de 0,1, sanctions par domaine. Les inégalités de patrimoine reflètent surtout l'âge et l'héritage, celles de revenu les comportements : voir la décision [0012](decisions/0012-mesures-honnetes.md).

## Réglages du joueur

- **Taille du village** : de 10 à 60 villageois, 30 par défaut.
- **Composition**, en trois modes, chacun réglant la disposition et l'influençabilité :
  - « Tous pareils » : un curseur I/Us et un curseur d'influençabilité.
  - « Deux profils de départ » : part de chaque profil, et les deux traits de chacun. Ce ne sont pas des groupes : personne ne sait à quel profil appartient l'autre, et les profils se mélangent dès la première génération.
  - « Mélange » : moyenne et dispersion de chaque trait.
- L'influençabilité par défaut vaut 0,7 : la plupart des gens observés en laboratoire sont des coopérateurs conditionnels (à sourcer).
- **Le lac** : petit, moyen ou grand. Sa taille décide combien de gens le village peut nourrir, et à quel moment la surpêche devient un danger (décisions [0016](decisions/0016-taille-de-l-etang-au-choix.md) et [0031](decisions/0031-village-de-pecheurs.md)).
- **Inclure mon villageois** : oui par défaut si l'intro a été jouée.
- **Sanctions entre villageois** : au grenier et contre la surpêche, chacune autorisée ou non.
- **Durée** : en années, 100 ou 300 (par défaut, environ dix générations), ou « jusqu'à ce que je m'arrête ». La génération n'est pas une unité du moteur, d'où les années (décision [0019](decisions/0019-squelette-du-jeu.md)).
- **Graine** : affichée et modifiable, pour rejouer exactement la même partie.

Le réglage dit « I/Us » côté joueur. Dans le jeu, aucun libellé politique.

## L'écran de simulation

- **Carte en pixel art**, vue de dessus : les maisons le long de la rive, chacune avec sa cabane de pêche, le lac, l'îlot du grenier. Les villageois pêchent et portent leurs poissons au grenier selon la saison ; l'hiver, le lac gèle sur les bords.
- **Les traits (disposition, influençabilité) ne sont pas affichés par défaut.** Un clic sur un villageois ouvre sa fiche : nom, âge, réserve, ce qu'il a fait les dernières saisons, son parent.
- **Signes visuels** : niveau du grenier, poissons visibles dans le lac, maisons vides quand la population baisse, petite icône lors d'une sanction.
- **Contrôle du temps** : pause, ×1, ×4, ×32, et « passer 10 ans » (calcul sans animation). Le moteur calcule une saison d'un coup ; l'écran la raconte ensuite (pêche, grenier, sanctions, retour). À ×32, les villageois ne marchent plus et seuls les niveaux bougent.
- **Panneau de courbes**, repliable : population, inégalités de revenu et de patrimoine, niveau du lac, grenier, part du dû payée, traits moyens et répartition des dispositions.
- **Lignée du joueur** : un repère discret permet de suivre son villageois puis ses descendants.

## Une vie à pied (proposition à l'essai)

La fiche [0020](decisions/0020-une-vie-puis-l-histoire.md) propose de remplacer l'observateur par une vie jouée. Elle est à l'essai sur la page `jeu/`, à côté du village regardé : l'accueil propose « Vivre une vie » ou « Régler un village et le regarder » (décision [0030](decisions/0030-une-vie-a-pied.md)).

- Le joueur naît enfant du chef d'un petit village (douze adultes, des enfants, aucun nouveau venu : la configuration de la vie jouée, proposition [0032](decisions/0032-une-vie-enfant-du-chef.md)) ; son enfance passe d'un trait, et à 15 ans il se déplace au clavier, au clic ou au toucher (le jeu se joue aussi sur téléphone) dans le village vu de dessus, parle aux villageois, pêche au lac depuis sa cabane, et porte au grenier le dû et, s'il le veut, un petit don. Le geste fixe sa décision ; le moteur calcule le résultat.
- Les maisons sont posées dans l'ordre de l'anneau du moteur : les voisins que chacun observe sont les maisons d'à côté. À la naissance d'un enfant, un parent qui vit encore avec un autre adulte fonde son foyer : il s'installe dans la maison vide la plus proche, sinon dans une maison neuve au bout de la rive (décision [0045](decisions/0045-fonder-son-foyer.md)).
- Parler à un villageois ouvre une boîte de dialogue : son visage, et des questions à lui poser. Il dit vrai sur ce qu'il fait, en mots ; sur les autres, il dit ce qu'il en croit ; son influençabilité donne le ton ; jamais sa disposition. Les mots viennent du moteur par un registre affiché dans l'aide (décision [0038](decisions/0038-ce-que-disent-les-villageois.md)). Son âge, sa faim et son émotion (un deuil, une amende) se lisent sur son visage ; il dit sa faim en premier (décision [0048](decisions/0048-la-faim-et-le-deuil-se-voient.md)).
- Deux plans, jamais ensemble (proposition [0039](decisions/0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md)) : quand une saison passe sans être vécue, la caméra montre tout le village et personne ne marche ; quand une saison est vécue, à pied, la caméra revient sur le joueur et personne ne va plus vite que lui. Le temps passe vite (décision [0044](decisions/0044-le-temps-qui-passe-vite-les-invitations-et-les-interieurs.md)) ; il ralentit de lui-même pour les journées qui se vivent : à 6, 10 et 14 ans, la dernière en hiver (le parent y montre une règle du village), les deux premières saisons d'adulte, la première saison de chef, les enterrements de la famille et du chef. Le reste est une invitation (l'enterrement d'un voisin, une journée au village tous les trois ans), et « Vivre cette journée » ralentit le temps quand on veut ; « Laisser passer » le fait repartir vite, la ligne de conduite faisant ce que le joueur n'a pas fait. Avant 6 ans, les saisons défilent sans bulle ; le parent raconte au matin des 6 ans ce qui s'est passé, et les morts qu'on n'enterre pas à pied se lisent sur leur tombe. Les règles du village (la faim, le secours, le dû, les amendes, la vieillesse, la mauvaise année, l'hiver, le poisson qui se perd) sont dites par les villageois que cela concerne, avec les nombres du moteur, et notées dans un carnet (décision [0046](decisions/0046-les-regles-s-entendent-et-se-notent.md)) ; personne ne parle des commandes, qui sont dans l'aide. Les gestes ne sont possibles qu'à pied ; la ligne de conduite s'apprend d'eux, et s'applique le reste du temps. Tous les cinq ans, un rendez-vous dit ce qui a changé ; des cartes arrêtent le temps pour les moments graves. Selon la coutume du village, la place du chef passe au joueur à 30 ans, ou plus tôt si son parent meurt : deux cartes lui font alors fixer le dû, en poissons, et les sanctions, et il peut plus tard désigner son héritier. À la mort, une chronique de ce qui reste.
- Chaque geste du joueur est enregistré, jamais le temps passé à marcher : à la fin, une frise montre la vie choix par choix, et on peut revenir à n'importe lequel pour rejouer depuis là, sur la même graine, les vies du village côte à côte et sans classement (proposition [0034](decisions/0034-comparer-les-vies-d-une-graine.md)).
- Les vies sont gardées dans le navigateur, en cours ou finies, et listées à l'accueil : on reprend une vie en cours, on revoit une vie finie, et les vies d'une même graine se comparent d'une visite à l'autre. Un lien partage une vie ; une vie reçue rejoint la liste. Une vie d'une version précédente du jeu reste lisible mais ne se reprend plus (décision [0043](decisions/0043-garder-ses-vies.md)).
- La mort est un moment (décision [0041](decisions/0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md)) : chaque mort a sa tombe au cimetière, derrière les maisons, une croix rouge pour un mort de faim, grise sinon. À partir de 6 ans, le joueur vit à pied l'enterrement de sa famille et celui du chef, où tout le village vient ; ceux de ses voisins de maison et des morts de faim, au plus une fois par an, se vivent dans l'enfance et sont une invitation ensuite. La famille du mort, ses voisins et le chef l'attendent au cimetière ; on peut leur parler, ils restent tant que le joueur est là, et l'enterrement passe avant les nouvelles de la saison (devenir chef à la mort de son parent). Une carte dit, en faits tirés du moteur, ce qui s'est passé (le grenier, ce qu'a pris le foyer du chef, le secours, le dû payé, les plus grosses réserves). Dans une saison vécue à pied, c'est le joueur qui pêche : s'il ne va pas à sa cabane, il ne pêche rien, et on le prévient avant de dormir si sa réserve ne suffit pas.
- Un chemin rouge fléché mène au but du moment (le cimetière, la cabane, le grenier, sa maison), aux événements par défaut ; « Y aller », ou un clic sur le cercle rouge, y conduit le joueur et y fait le geste du lieu. Cliquer sur le grenier, sa maison ou sa cabane y mène aussi ; au survol de la souris, ce qui se clique s'éclaire ; bouton maintenu, le joueur suit le curseur. On entre dans le grenier, dans les maisons (la sienne, celles des autres, les vides) et dans les cabanes, et l'on s'y déplace : au grenier, les claies se remplissent avec le stock, une toise dit s'il est vide, bas, moyen ou haut, et les pêcheurs viennent déposer au comptoir ; chez soi, le lit fait dormir ; dans une cabane, on voit le lac et le pêcheur s'il y est. Au village, ceux qui sont rentrés chez eux ont leur fenêtre allumée, et un drapeau marque la maison du joueur et celle du chef. Le cimetière est clos du côté du village, avec une seule entrée, et ouvert vers la forêt. Au clavier, les flèches passent d'un bouton à l'autre dans les dialogues et les cartes.
- Une première vie guidée, toujours sur la même graine : un voisin enterré, puis une enfant de la maison d'à côté morte de faim, grenier vide, avant les 15 ans du joueur. Le guide n'ajoute ni geste ni saison : une vie guidée se compare aux autres de la graine.
- Le rythme (durée d'une saison qui passe, journée d'une saison à pied, journées vécues, enterrements, rendez-vous, nombre de lancers) est affiché dans l'aide du jeu.

Cette forme est celle de la fiche [0032](decisions/0032-une-vie-enfant-du-chef.md), en construction : une vie entière en une trentaine de minutes, en temps continu, le joueur né enfant du chef dans un village d'une douzaine d'adultes, sans but annoncé.

Si 0020 est acceptée, ce chapitre remplacera le parcours, l'intro et l'écran de simulation ci-dessus.

## Fin de partie

La partie se termine quand le village s'éteint, quand la durée choisie est atteinte, ou quand le joueur l'arrête.

L'écran de fin affiche :

- les courbes de toute la partie ;
- trois questions ouvertes choisies selon ce qui s'est passé, par exemple : « Qui s'en est le mieux sorti, et à quel prix pour les autres ? », « Qu'est-ce qui a fait basculer le grenier ? », « Que se serait-il passé sans les sanctions ? » ;
- un bouton « Rejouer en changeant un seul paramètre », qui garde la même graine pour comparer.

Pas de conclusion, pas de morale.

## « Comment ça marche ? » (version simple)

Une page accessible depuis le menu explique chaque règle en une ou deux phrases, avec sa source quand elle existe. Elle précise que les règles individuelles s'appuient sur des observations, et que ce qui arrive au village en découle sans être programmé.

## Sources

Chaque paramètre du moteur porte un statut dans `src/sim/paramSpec.ts` : `source` (vérifié dans une publication), `a-sourcer` (la littérature donne une valeur ou une forme, pas encore vérifiée) ou `hypothese` (choix de conception). Quand une source est vérifiée, on passe le statut à `source` et on met la référence complète dans la note du paramètre. Le fichier `docs/SOURCES.md` initialement prévu n'est plus nécessaire (décision [0003](decisions/0003-transparence-totale-du-moteur.md)).

Tous les paramètres sont visibles avec leur statut. En revanche, aucun chiffre n'est présenté au joueur comme un fait observé (par exemple dans le portrait : « comme la moitié des gens ») tant que sa source n'est pas vérifiée. Les faits observés que le jeu peut afficher sont rangés dans `src/sources/observed.ts`, avec la référence, l'endroit dans la source, une citation et un statut ; le jeu n'affiche que les entrées vérifiées (décision [0017](decisions/0017-premieres-sources-verifiees.md)). Pistes de départ dans [VISION.md](VISION.md).

## Le labo

À côté du jeu (`jeu/`), `index.html` est un labo de mise au point du moteur, sans graphismes, publié sur GitHub Pages. Il a trois onglets : les réglages essentiels ; tous les paramètres, avec recherche, valeur par défaut, statut, justification et règles qui les utilisent ; les règles du moteur, dans l'ordre, avec leurs formules et une figure de la règle de comportement. Un bandeau signale tout paramètre modifié par rapport aux valeurs par défaut. Le futur « Comment ça marche ? » du jeu lira les mêmes registres.

À côté, `vie/index.html` est un prototype en texte de la proposition [0020](decisions/0020-une-vie-puis-l-histoire.md) : on y vit une vie au village en cinq chapitres, né enfant du chef comme dans le jeu, et on peut la rejouer depuis la passation sur la même graine, les faits de fin de chaque vie côte à côte ([0032](decisions/0032-une-vie-enfant-du-chef.md)), en choisissant sa ligne de conduite et en répondant aux moments décrits dans [MOMENTS.md](MOMENTS.md). Le moteur accepte pour cela les choix du joueur ([0022](decisions/0022-le-joueur-conduit-son-villageois.md)) et, en option, un voisinage ([0023](decisions/0023-voisinage-en-option.md)) des sécheresses ([0024](decisions/0024-secheresse-en-option.md)), des nouveaux venus ([0025](decisions/0025-nouveaux-venus-en-option.md)) et un chef qui décide des sanctions ([0026](decisions/0026-le-chef.md)).

## Technique

- **Stack** : TypeScript, Vite, Phaser 4 (décision [0018](decisions/0018-phaser-4.md)), Vitest.
- **Séparation stricte** :
  - `src/sim/` contient le moteur, en TypeScript pur, sans aucun import de Phaser ni du DOM. Il est déterministe : PRNG à graine, même graine et mêmes réglages donnent exactement le même résultat. Chaque tirage a sa clé (ce qu'il tire, pour qui, quand) : un choix du joueur ne rebat pas le hasard du reste de la partie (décision [0033](decisions/0033-alea-par-cle.md)). Il n'utilise aucune fonction mathématique que les navigateurs approchent à leur façon : une partie est la même, au bit près, sur toutes les machines, et une vie enregistrée porte la version du moteur qui l'a produite (proposition [0034](decisions/0034-comparer-les-vies-d-une-graine.md)). Il expose `step()` (une saison) et `run(n)` (sans rendu).
  - `src/game/` contient le jeu, servi par la page `jeu/index.html` (décisions [0019](decisions/0019-squelette-du-jeu.md) et [0030](decisions/0030-une-vie-a-pied.md)). Phaser ne dessine que le village (`src/game/scenes/`) ; le réglage, les commandes du temps, la fiche d'un villageois et les autres écrans à base de texte sont en HTML par-dessus le canevas (`src/game/ui/`), plus accessible et plus simple à traduire. La logique qui ne dessine pas (temps, plan du village, chorégraphie d'une saison) vit dans `src/game/core/`, sans Phaser ni DOM, et elle est testée. Le jeu lit l'état du moteur sans jamais le modifier ; la vitesse ne décide que du nombre de saisons calculées, jamais de leur contenu.
  - `src/i18n/` contiendra `fr.json` et `en.json` pour les textes du jeu. Aucun texte en dur dans le code. Les textes qui décrivent le modèle (paramètres, règles) vivent, eux, dans les registres de `src/sim/`, déjà en français et en anglais.
  - `src/lab/` contient le labo.
- **Graphismes** : packs pixel art libres de droits (licence vérifiée et notée dans `assets/LICENSES.md`) ou sprites originaux. Aucun élément repris d'un jeu existant. Pour l'instant, la vie à pied dessine ses propres formes en pixels au lancement (`src/game/scenes/art.ts`), sans image à charger.
- **Hébergement** : GitHub Pages, déployé par une GitHub Action à chaque push sur `main`.

## Tests du moteur

En plus des vérifications ci-dessous, le moteur a des tests de comportement individuel (plus de disposition ne donne jamais moins), de déterminisme (même graine et mêmes réglages donnent un état identique, au bit près), de transparence (chaque paramètre apparaît dans une règle affichée) et des vies de référence qui doivent se rejouer à l'identique ([0034](decisions/0034-comparer-les-vies-d-une-graine.md)).

### Faits stylisés et hypothèses de calibrage

Les vérifications sont définies une seule fois, avec leurs seuils, pour que les tests et l'outil de robustesse vérifient exactement les mêmes. Le détail est dans le code ; seule leur liste est donnée ici.

- **Faits stylisés**, observés dans la recherche (`src/checks/stylizedFacts.ts`) : la tragédie des communs (en accès libre, un village d'égoïstes surexploite le lac) et les sanctions de la surpêche (on pêche nettement moins en trop quand la surpêche peut être sanctionnée ; mesuré sur la pêche en trop depuis [0040](decisions/0040-ce-qu-un-foyer-peche.md)).
- **Hypothèses de calibrage**, choix de conception assumés (`src/checks/calibrationHypotheses.ts`) : le village généreux paie le dû et garde le lac ; le passager clandestin (sans sanction, le don au grenier décline) ; les sanctions au grenier (presque personne ne paie nettement moins que le dû) ; l'invasion (sans sanction, une minorité de profiteurs gagne la population au fil des générations) ; un village d'égoïstes est plus petit qu'un village généreux, et peut disparaître ([0040](decisions/0040-ce-qu-un-foyer-peche.md)) ; et quatre cibles du lac : un adulte pêche de quoi manger et nourrir un enfant, le dilemme existe dès le départ, la surpêche appauvrit avant de tuer, le village peut grandir.

Les faits du grenier (passager clandestin, sanctions, invasion) viennent de jeux de bien public à multiplicateur ; ici, le grenier est une assurance contre la faim, sans multiplicateur. Ils restent vérifiés, mais comme hypothèses ([0031](decisions/0031-village-de-pecheurs.md)).

### Robustesse

Un fait reproduit avec les valeurs par défaut ne dit pas grand-chose si ces valeurs sont des hypothèses. `pnpm robustness` produit un rapport qui dit, pour chaque fait stylisé et chaque hypothèse de calibrage, sous quelles variations des paramètres il tient ou casse, et explore à quelles conditions le lac peut s'effondrer. La méthode et ses limites sont décrites dans la fiche [0013](decisions/0013-outil-de-robustesse.md). Le rapport refait le même balayage avec la configuration du jeu (`src/sim/gameConfig.ts`), c'est-à-dire avec les options que le jeu active par-dessus les valeurs par défaut du moteur (décision [0029](decisions/0029-configuration-du-jeu.md)), sur au moins 20 graines : sur 5, des vérifications y semblaient tenir et cassaient sur 20 ([0032](decisions/0032-une-vie-enfant-du-chef.md)). Il refait aussi le balayage avec la configuration de la vie jouée de la proposition [0032](decisions/0032-une-vie-enfant-du-chef.md) (`LIFE_PARAMS`), en gardant le village de 30 adultes des vérifications. Il montre aussi, sans seuil, le lac seul, les indicateurs du village mélangé (famines, chutes, villages disparus, secours non couvert) et ce que vivent les profiteurs au grenier. Chaque partie du rapport s'écrit dès qu'elle est finie ; `--only` n'en produit que certaines. Un résultat montré au joueur comme une conséquence du modèle doit tenir sous ces variations, ou être présenté comme dépendant d'une hypothèse.

## À vérifier à la main (recette)

- L'intro se joue en environ trois minutes. Le portrait ne contient aucun mot jugeant et chaque chiffre affiché a une source vérifiée.
- Changer de langue traduit tous les écrans, y compris le portrait et les questions de fin.
- Avec un village de profiteurs et sans sanctions, on voit à l'œil les dons au grenier se raréfier au fil des saisons.
- « Passer 10 ans » donne le même résultat que de laisser tourner à ×32.
- « Rejouer en changeant un paramètre » garde la graine et ne change que ce paramètre.
- Le jeu tourne de façon fluide avec 60 villageois sur un portable récent.

## Questions ouvertes

- Ce qui reste à faire dans le modèle et ce qui est reporté après la première version jouable : voir la décision [0015](decisions/0015-modele-v1-fige.md), et les pistes notées pour plus tard dans [A-FAIRE.md](A-FAIRE.md).
- Les noms des quatre traits du portrait et leur formulation exacte, en français et en anglais.
- Le grenier : dès qu'il y a un dû, il grossit bien au-delà de quelques mauvais hivers, parce que rien n'en sort en dehors du secours et de la table du chef ; un dû réaliste, autour de 10 % de la pêche, demandera une sortie au grenier ([0035](decisions/0035-un-du-fixe-par-foyer.md)).
- La fin de village par trop de naissances, puis épuisement du lac, est acceptée pour le moment ; elle sera revue.
- Le villageois du joueur est-il repérable par défaut, ou seulement sur demande ?
- Le choix du pack graphique.
