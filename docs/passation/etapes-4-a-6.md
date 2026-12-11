# Passation : étapes 4 à 6 de la fiche 0031

Note de travail du 2026-12-11, pour l'agent qui reprend. Ce n'est pas une fiche de décision : **ce dossier `docs/passation/` est à supprimer dans le dernier commit de l'étape 6**, ou plus tôt si Henri le dit. Les décisions sont dans [la fiche 0031](../decisions/0031-village-de-pecheurs.md) : lire d'abord `AGENTS.md`, puis cette fiche en entier, surtout « Décision », « Étape 2 », « Étape 3 : décisions d'Henri », « Étape 3 : le moteur » et « Ce qui reste ouvert ».

## Où en est le travail

- Branche `pecheurs`. Le dernier commit, fe09a28, est l'étape 3 (le moteur) ; rien n'est poussé. `main` n'a pas bougé et reste déployée sur GitHub Pages avec l'ancien modèle ; elle ne change qu'à la fusion, quand le jeu tourne sur le nouveau modèle (fiche 0031, « Étape 3 : décisions d'Henri », point 1).
- Le moteur, les vérifications, les tests du moteur et l'outil de robustesse sont à jour : `pnpm vitest run src/sim src/proto` passe (56 tests), `pnpm robustness` tourne (environ 3 minutes).
- **Ne compilent pas** : le labo (`src/lab/`, `index.html`), la vie en texte (`src/vie/`, `vie/index.html`) et le jeu (`src/game/`, `jeu/index.html`). `pnpm typecheck`, `pnpm test` et `pnpm build` échouent donc ; c'est attendu. Pour voir ce qui casse : `npx tsc --noEmit -p . 2>&1 | grep -E "^src/(lab|vie|game)"`.
- Le moteur ne se touche plus sans raison. S'il faut le changer, c'est une règle du modèle : `rules.ts` dans le même commit, une fiche, `pnpm robustness` avant et après (AGENTS.md).

## Ce qui a changé dans le moteur (pour s'y retrouver dans les erreurs)

| Ancien | Nouveau |
|---|---|
| `pondCapacityPerVillager`, `pondGrowth`, `pondDepletedThreshold` | `lakeCapacityPerVillager`, `lakeGrowth`, `lakeDepletedThreshold` |
| `pondSanctionsEnabled`, domaine de sanction `'pond'` | `lakeSanctionsEnabled`, `'lake'` |
| `state.pondStock`, `state.pondCapacity`, `SeasonMetrics.pond`, `pondSanctions` | `state.lakeStock`, `state.lakeCapacity`, `SeasonMetrics.lake`, `lakeSanctions` |
| `LastActions.pondSanctionsReceived` | `lakeSanctionsReceived` |
| `LastActions.harvest`, `contributed`, `received` | `caught` (la prise), `surplus`, `share` (part du surplus), `deposited` (poissons versés), `relief` (secours reçu), `chiefTake`, `hungry`, `actor` (a pêché et déposé : adulte et pas chef) |
| `SeasonMetrics.drought` ; `drought*` | `leanYear` ; `leanYearProbability`, `leanYearSeasons`, `leanYearSeverity` ; et `winter`, `winterSeverity` |
| `baseHarvest`, `harvestNoise`, `farmlandCapacity`, `granaryMultiplier`, `spoilage` | supprimés ; `maxCatch`, `catchNoise` |
| `birthWealthThreshold`, `birthEndowment` | supprimés : une naissance ne demande plus de réserve, l'enfant naît sans rien |
| action `{ kind: 'rules', granary, pond }` ; `ChiefEvent.rules.pond` | `{ kind: 'rules', granary, lake, due }` ; `rules.lake`, `rules.due` |
| — | `state.granary` (le grenier est un stock), `state.due` (le dû en vigueur), `SeasonMetrics.granary`, `due`, `belowDue`, `relief`, `reliefUncovered`, `hungry`, `chiefTake`, `meanCatch`, `withSurplus` |
| anneau des maisons | une rive : `home` est un entier, les deux bouts ne sont pas voisins ; les nouveaux venus s'ajoutent à un bout, puis à l'autre |

Points de comportement à ne pas manquer :

- **On pêche d'abord le besoin du foyer** ; la modération (`restraint`) ne porte que sur l'effort au-delà : `fishingEffort(restraint, needEffort)` dans `src/sim/behavior.ts`. Une modération de 1 ne veut donc pas dire « ne pas pêcher ».
- **Le dépôt est une part du surplus**, pas de la prise. Celui qui n'a pas de surplus ne verse rien.
- **Le grenier ne rend que le secours** : il nourrit celui à qui il manque de quoi manger, et le chef d'abord. Il ne redistribue rien à parts égales.
- **Le chef ne pêche ni ne verse** pendant son mandat ; il fixe le dû (un chef non joueur : sa disposition × `dueRateMax`, arrondi au dixième). Le joueur chef choisit le dû entre 0 et `dueRateMax` par dixièmes, avec l'action `rules`.
- **L'âge adulte est 15 ans**, et le joueur commence à 15 ans (`playerStartAge`) : il pêche dès sa première saison, sans réserve. La question « le premier chapitre déborde sur 16 ans » (fiche 0031, « Hors de cette fiche ») est réglée par ce choix.
- **La sanction au grenier vise le dû**, plus la moyenne : le fautif a un surplus et en verse moins que `due − sanctionGap`. Au lac, rien n'a changé (modération nettement sous la moyenne).
- **Les tirages ne dépendent pas des choix du joueur** (testé dans `src/sim/__tests__/life.test.ts`) : la saison prévue sur une copie (fiche 0030) reste exacte.
- **Le registre** (`src/sim/paramSpec.ts`) a de nouveaux groupes (`environment` « Le lac et les saisons », `economy` « Repas et grenier », `sanctions` « Sanctions et chef ») et de nouveaux préréglages : lac 150 / 200 / 300, mauvaises années 0 / 0,04. Les interfaces lisent les libellés et les aides dans le registre : ne pas les recopier.
- **La configuration du jeu** (`src/sim/gameConfig.ts`) : 2 voisins, mauvaises années 0,04, arrivées 0,03, chef. Ses valeurs restent à trancher (voir « Décisions ouvertes »).

## Étape 4 : le labo et le prototype en texte

*Faite le 2026-12-11, en un commit sur `pecheurs`.* Choix faits en passant, à valider ou corriger par Henri : la modération « un peu plus que ce que mange mon foyer » vaut 0,6 (0,4 avant) et « seulement ce que mange mon foyer » vaut 1 ; le moment « tu pourrais avoir un enfant » revient tous les 5 ans au lieu de 2 (plus de condition de réserve pour le freiner) ; le joueur chef fixe le dû puis les sanctions sur deux cartes à la suite, et peut encore sanctionner un voisin ; le graphique de la part versée s'interrompt aux saisons où personne n'a de surplus. Observé : le joueur peut devenir chef dès 15 ans (chemin du revenu), et ses saisons de chef se résument au bilan.

Un seul commit sur `pecheurs`, validé par Henri (montrer le diff avant). À la fin de l'étape, `npx tsc` ne doit plus signaler d'erreur dans `src/lab/` ni `src/vie/`, et `pnpm vitest run src/sim src/proto src/vie src/i18n` doit passer. Vérifier les deux pages dans le navigateur (`pnpm dev`, puis http://localhost:5173/ et /vie/) : aucune erreur dans la console, une partie qui tourne jusqu'au bout.

### Le labo (`src/lab/`, `index.html`)

1. `src/lab/main.ts` :
   - les sanctions contre la surpêche : `lakeSanctionsEnabled` ;
   - la taille du lac : `createPresetSelect('lakeCapacityPerVillager')`, dans `#simple-pond` à renommer `#simple-lake` (et dans `index.html`, la légende « L'étang » devient « Le lac ») ;
   - le texte d'aide écrit en dur sous la taille de l'étang (« Avec le grand étang… ») est faux maintenant. Le remplacer par ce que dit la note du registre (petit lac : le plein effort vide le lac dès le départ ; lac moyen : dilemme dès le départ ; grand lac : le dilemme vient avec la croissance), de préférence en lisant `PARAM_SPECS.lakeCapacityPerVillager.note` plutôt qu'en recopiant ;
   - la ligne de résumé (« étang à … % ») : `last.lake`, « lac ». Y ajouter le grenier (`last.granary`, en poissons) et le dû (`last.due`).
   - Ajouter dans les réglages simples : le dû (`dueRate`) et les mauvaises années (`leanYearProbability`, préréglages). La natalité (`birthProbability`) est « l'un des réglages les plus parlants du bac à sable » (fiche 0031, étape 2, point 2) : la mettre aussi dans les réglages simples, sans présenter 0,05 comme la bonne réponse (sa note le dit).
2. `src/lab/charts.ts` :
   - « Part de la récolte versée au grenier » devient la part du surplus (`meanShare` est déjà la part du surplus chez ceux qui en ont un) ; l'explication aussi ;
   - « Étang » devient « Lac » (`m.lake`) ;
   - les sanctions : `m.sanctions − m.lakeSanctions` pour le grenier, `m.lakeSanctions` pour la pêche ;
   - nouveaux graphiques : le grenier (`granary`, en poissons, avec le dû en repère si c'est lisible) ; le secours (`relief`) et ce qu'il n'a pas couvert (`reliefUncovered`) ; la faim (`hungry` et `starved`). Ce sont les conséquences que le jeu doit laisser voir (fiche 0031, Conséquences).
3. `src/lab/paramsPanel.ts` et `src/lab/rulesPanel.ts` lisent le registre et les règles : a priori rien à changer, mais vérifier l'affichage des nouveaux groupes et des formules (`rules.ts` a des formules).
4. Le labo n'a pas de tests ; il est vérifié à la main dans le navigateur.

### Le prototype en texte (`src/vie/`, `vie/index.html`)

`src/vie/life.ts` (898 lignes) porte la logique des moments ; `src/vie/main.ts` l'interface. Ce qui est à refaire, en plus des renommages :

1. **L'unité.** Tout est dit en « sacs sur 10 » (`sacks`) et en récolte. Dire maintenant en poissons : « tu as pêché 11, ton foyer en mange 8, il en reste 3 ; le dû : 1 » (fiche 0031, « Le joueur »). La part versée reste une part du surplus pour le moteur.
2. **Les lignes de conduite** (`SHARE_STANCES`, `RESTRAINT_STANCES`) : les mots sont à relire. « Très peu » pour une modération de 0,8 ne veut plus dire « pêcher très peu » : on pêche toujours son besoin d'abord. Dire « seulement ce que mange mon foyer » pour une modération de 1, et ainsi de suite. Les valeurs restent affichées à côté des mots.
3. **Les moments à revoir** :
   - `childOffer` (avoir un enfant) dépend de `birthWealthThreshold` et de la dot : il n'y a plus de condition de réserve. Le moment dit maintenant que l'enfant sera une bouche à nourrir, prise sur la prise du foyer puis sur le secours ;
   - `cheater` (un voisin sous la moyenne) : sous le dû, plus sous la moyenne (`PACING.cheaterStreak`, le texte de `main.ts` ligne ~223) ;
   - la sécheresse devient la mauvaise année : « le poisson se fait rare », pas « les champs » ;
   - les textes qui citent `granaryMultiplier` ou `baseHarvest` (explication du grenier, de la récolte) : le grenier garde ce qu'on y porte et nourrit ceux qui n'ont plus rien ; il ne multiplie rien ;
   - nouveau : **le secours**. Il n'est pas un geste ; le bilan de la saison dit quand le foyer du joueur l'a reçu, et quand le grenier n'a pas suffi ;
   - nouveau : **le joueur chef**. Il ne pêche ni ne verse pendant dix ans ; le grenier le nourrit. `setRules(granary, pond)` devient `setRules(granary, lake, due)`, et le moment du chef propose le dû par dixièmes de 0 à `dueRateMax`. La fiche demande de vérifier que ces chapitres restent intéressants à jouer : le noter dans le rapport à Henri, sans inventer de mécanique ;
   - un dû fixé sans sanctions ne change rien : le jeu doit le laisser voir sans le commenter (fiche 0031, Conséquences).
4. `src/vie/main.ts` : les réglages de départ (`presetSelect` pour `lakeCapacityPerVillager`, `leanYearProbability`, `observedNeighbors`, `arrivalProbability`), les sanctions (`lakeSanctionsEnabled`), l'état affiché (« Lac », le grenier, le dû).
5. `src/vie/life.test.ts` : remplacer `droughtProbability` par `leanYearProbability` et adapter ce qui suit ; ajouter un test du moment du chef qui fixe le dû.
6. `docs/MOMENTS.md` (21 mentions de l'ancien monde) décrit les moments : le mettre à jour avec le prototype.

### Règles à garder en tête

- Fable, pas tract : aucun commentaire moral, aucune étiquette ; des conséquences et des questions (fiche 0001). Un foyer nombreux qui vit du secours, un chef qui fixe un dû que personne ne fait respecter : montrer, ne pas juger.
- Aucun chiffre présenté comme un fait observé sans entrée vérifiée dans `src/sources/observed.ts`.
- La vie en texte est en français seulement (comme aujourd'hui) ; le jeu est bilingue.

## Étape 5 : la carte et les gestes du jeu (`src/game/`, `jeu/index.html`)

*En cours le 2026-12-11. Le cœur (`src/game/core/`) et les textes sont faits ; les lancers viennent en plus du besoin (décision d'Henri, fiche 0031, « Étape 5 »). La suite, les scènes et l'interface, est décrite dans [etape-5-graphismes.md](etape-5-graphismes.md).*

Plus gros que l'étape 4 ; elle peut prendre plusieurs commits, chacun validé par Henri. Lire [0030](../decisions/0030-une-vie-a-pied.md) (en partie remplacée) et la section « La carte » et « Le joueur » de 0031.

1. **Le cœur** (`src/game/core/`), sans Phaser, testé :
   - `session.ts`, `walk.ts`, `walkChoreo.ts`, `choreography.ts` : renommages, puis les deux gestes de la fiche : lancer sa ligne chez soi (0 à 5 lancers) et porter des poissons au grenier, avec le dû affiché à côté.
   - **Question à poser à Henri avant de coder** : la fiche dit « son effort est lancers ÷ 5, comme aujourd'hui », mais le moteur reçoit une modération, et pêche d'abord le besoin du foyer. Aujourd'hui `walk.ts` fait `restraint = 1 − lancers ÷ 5`, ce qui veut dire maintenant que 0 lancer pêche quand même le besoin du foyer. Deux lectures : les lancers fixent la modération (0 lancer = seulement le besoin) ; ou bien les premiers lancers servent le besoin et les suivants le surplus. Ne pas trancher seul.
   - La prise se voit à chaque lancer : elle se lit dans la saison prévue sur une copie (`replay`), qui reste exacte puisque les tirages ne dépendent pas du joueur.
   - Au grenier, le joueur choisit **combien de poissons** il porte ; la conduite reçoit une part du surplus (poissons ÷ surplus).
   - `villageMap.ts`, `layout.ts` : la rive en arc (environ la moitié du tour au départ, dans l'ordre de `home`), le déversoir entre les deux bouts, l'îlot du grenier face au milieu de l'arc, la cabane et la barque de chaque maison, le lac à rive irrégulière. Irrégularités tirées de l'identifiant (`visualHash.ts`), jamais du `Rng` du moteur.
   - `LIFE_PACING` est à remesurer : on pêche chez soi, il ne reste qu'un trajet, en barque, vers le grenier.
   - Les tests `core.test.ts` et `walk.test.ts` (`baseHarvest`, `harvest`) sont à adapter.
2. **Les scènes et l'interface** (`scenes/`, `ui/`) : `VillageScene.ts` et `hud.ts` (niveau du lac), `WalkScene.ts` (barque : avancer sur l'eau depuis sa cabane fait apparaître la barque, même vitesse ; en hiver le lac gèle et on marche sur la glace, c'est seulement une image), `ui/life.ts` (bilan de saison, explication du grenier sans multiplicateur), `ui/setup.ts` (taille du lac, sanctions du lac, préréglages du registre), `ui/sheet.ts` (la fiche d'un villageois : prise, surplus, versé, secours).
3. **La carte montre l'état sans tableau** : poisson qui se raréfie, niveau du grenier, claies de séchage pour la réserve, maisons vides, bannière du chef. Chacun dépose à son tour dans l'ordre de la rive (mise en scène : la règle reste « on voit ses voisins »).
4. **Les textes** sont des clés de `src/i18n/fr.json` et `en.json` (51 mentions de l'ancien monde dans `fr.json`) : toujours les deux langues ; `src/i18n/i18n.test.ts` vérifie qu'elles ont les mêmes clés.
5. Vérifier dans le navigateur (`pnpm dev`, /jeu/) : une vie complète, la carte, les deux gestes, le chef, l'hiver.

## Étape 6 : la spec, la vision, le README, puis la fusion

- `docs/SPEC-v1.md` (24 mentions de l'ancien monde) : à réécrire sur place pour décrire le village de pêcheurs, sans recopier formules ni valeurs (renvoyer au registre).
- `docs/VISION.md` (6 mentions) : à toucher avec parcimonie, seulement là où elle décrit le monde.
- `README.md` et `AGENTS.md` (« Le projet en deux phrases » parle du jeu et de la vie à pied) : vérifier qu'ils restent vrais.
- La décision ouverte « pas de morale » : fiche 0031, Conséquences, demande de préciser 0001 et AGENTS.md par une fiche. **À proposer à Henri, pas à faire seul.**
- Supprimer `docs/passation/`.
- Puis `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm robustness` : tout doit passer, sauf les faits que la configuration du jeu casse (voir plus bas), présentés comme tels.
- **La fusion dans `main` et le push** déclenchent le déploiement public : seulement avec l'accord explicite d'Henri, après qu'il a joué le jeu sur la branche.

## Décisions ouvertes (à rappeler à Henri au bon moment, ne pas trancher seul)

1. **La configuration du jeu et le voisinage ([0029](../decisions/0029-configuration-du-jeu.md)).** Mesuré à l'étape 3 : avec 2 voisins, F5 (sanctions de la surpêche) et le passager clandestin cassent de peu ; avec 0 voisin, l'invasion casse ; aucun nombre de voisins de 0 à 10 ne fait tout tenir. Les trois voies de 0029 restent : garder 2 voisins et le dire ; passer à plus de voisins ; revoir les faits pour un voisinage (accord d'Henri et source vérifiée). À trancher avant l'étape 5 de préférence, puisque le jeu doit dire quels faits il reproduit.
2. **F5 tient sans marge** avec les valeurs par défaut (0,054 pour 0,05, 5 graines) et casse sous 25 des 115 variations. Ne jamais assouplir le seuil ni changer la fenêtre sans l'accord d'Henri.
3. **Le seuil des sanctions au grenier** (hypothèse `sanctions-du`, 0,1) est une proposition.
4. ~~**Les lancers et la modération**~~ : tranché le 2026-12-11, les lancers viennent en plus du besoin (fiche 0031, « Étape 5 »).
5. **La fiche 0015** (« le modèle v1 est figé ») garde son statut, alors que 0031 revient sur ce gel : demander à Henri s'il faut écrire « en partie remplacée par 0031 ».
6. **La fiche sur « pas de morale »** (étape 6).
7. Reportés par la fiche, hors de ces étapes : l'officier de justice, d'autres règles de partage du grenier, un quota de pêche, les dialogues plus riches, le registre du village chez le chef.

## Ce qu'il faut savoir sur Henri

Voir `CLAUDE.md` : répondre en texte d'abord à ses questions, être critique et proposer mieux, montrer le diff et attendre son accord avant tout commit ou push. Commits signés avec l'adresse anonyme GitHub déjà configurée dans le dépôt.
