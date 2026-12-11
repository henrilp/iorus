# Passation : étape 5, les scènes et l'interface du jeu (fiche 0031)

Note de travail du 2026-12-11, pour la session qui fait les graphismes. Ce n'est pas une fiche de décision : ce fichier disparaît avec `docs/passation/` à la fin de l'étape 6. Lire d'abord `AGENTS.md`, puis [la fiche 0031](../decisions/0031-village-de-pecheurs.md) en entier, surtout « La carte », « Le joueur » et « Étape 5 : décisions d'Henri ». La vue d'ensemble des étapes 4 à 6 est dans [etapes-4-a-6.md](etapes-4-a-6.md).

## Où en est le travail

- Branche `pecheurs`, rien de poussé. `main` reste déployée avec l'ancien modèle jusqu'à la fusion (étape 6), qui ne se fait qu'avec l'accord explicite d'Henri, après qu'il a joué le jeu sur la branche.
- **Fait et commité** : le moteur (étape 3), le labo et la vie en texte (étape 4), et la première moitié de l'étape 5 : le cœur du jeu (`src/game/core/`, sans Phaser, testé) et tous les textes du jeu (`src/i18n/fr.json` et `en.json`).
- **À faire ici** : les scènes (`src/game/scenes/`), l'interface (`src/game/ui/`), `src/game/main.ts` et `game.css`. `npx tsc --noEmit -p . 2>&1 | grep -E "^src/"` liste ce qui casse : environ 130 erreurs, toutes dans ces fichiers. `pnpm test` passe déjà (103 tests) ; il doit continuer à passer.
- Chaque commit est validé par Henri : montrer le diff, attendre son accord. Plusieurs commits sont bienvenus (par exemple : la vie à pied qui compile et tourne ; puis l'observateur ; puis les détails de la carte).

## Ce que le cœur fournit

Ne pas recopier les règles du moteur dans les scènes : tout ce qu'il faut est dans le cœur, et ce qui manque s'ajoute au cœur, avec un test.

**Le plan** (`core/villageMap.ts`), le même pour les deux modes :

- `buildVillageMap(minHome, maxHome, startCount)` : un lac au centre, à la rive irrégulière (`shore`, un polygone ; `shoreRadius(map, angle)`), les maisons en arc au sud, dans l'ordre du moteur (`Villager.home`, un entier qui peut être négatif). L'arc couvre la moitié du tour au départ, grandit par ses deux bouts ; le lac ne change de taille que si l'arc touche le déversoir (alors tout le plan est recalculé).
- `housePoint`, `houseRect`, `doorPoint` (les maisons regardent le lac), `cabinPoint` (sur l'eau, devant la rive), `boatPoint` (amarrée à côté), `lineEndPoint` (le bout de la ligne au large).
- `islet` et `granary` (l'îlot, face au milieu de l'arc, un peu décentré, et le grenier dessus) ; `spillway` (le déversoir au nord, avec `channel`, un rectangle pour le dessin) ; `trees`.
- `onWater(map, p)` : sur l'eau, on montre une barque, ou la glace en hiver (`WalkSession.winter`). L'eau n'est jamais un obstacle : même vitesse, mêmes touches. `onIslet(map, p)`.
- `blocked`, `moveBody` (le bord du monde, le grenier, les maisons, les arbres), `placeAt(map, p, home)` : `'granary'` (tout l'îlot), `'cabin'` (sa propre cabane), `'home'` (sa porte), ou `null`.

**La journée** (`core/walkChoreo.ts`) : `walkPose(map, home, id, role, t)` donne la position d'un villageois à l'instant `t` (0 à 1) de la saison, avec `moving`, `fishing` (il lance sa ligne depuis sa cabane) et `afloat` (sur l'eau). `role` vient de `WalkSession.roleOf(v)` : `'adult'` pêche puis va au grenier, `'chief'` ne pêche pas et passe au grenier au moment des repas, `'child'` joue devant chez lui. `granaryArrival(map, home)` : chaque maison arrive au grenier à son tour, dans l'ordre de la rive. `hasFished`, `hasGiven`, `atGranary`.

**Le déroulé d'une saison** (`core/choreography.ts`) : `PHASES` et les fenêtres où les niveaux bougent à l'écran : `LAKE_WINDOW` (le lac baisse pendant la pêche), `GRANARY_WINDOW` (le grenier se remplit pendant les dépôts), `SANCTION_WINDOW`, `MEAL_WINDOW` (le grenier nourrit le chef puis secourt ceux à qui il manque de quoi manger). `levelAt(from, to, t, window)` interpole. Pour le grenier : il monte de `avant` à `avant + metrics.deposited` pendant les dépôts, puis descend à `metrics.granary` pendant les repas (`metrics.relief`, `metrics.chiefTake`).

**La vie à pied** (`core/walk.ts`, `WalkSession`) :

- Les deux gestes. À sa cabane : `canFish()`, `catchFor(n)` (la prise avec n lancers en plus du besoin, pour l'afficher lancer après lancer), `need` (ce que mange le foyer), `fish(n)`. Au grenier : `canGive()`, `expectedCatch`, `surplusFish` (poissons entiers qu'il peut porter), `due` et `dueFish` (le dû, en part et en poissons), `give(n)`. « Tu as pêché 11, ton foyer en mange 8, il en reste 3 ; le dû : 1 » : clés `life.granary.catch` et `life.granary.due`. Le joueur pêche d'abord, à l'écran, ce que mange son foyer, puis choisit ses lancers en plus (décision d'Henri, fiche 0031, étape 5). S'il passe au grenier avant de pêcher, sa ligne de conduite fixe sa prise et il ne peut plus pêcher cette saison.
- Le chef : `playerIsChief` (ni pêche ni dépôt ; les clés `life.prompt.cabinChief`, `life.prompt.granaryChief`), `setRules(granary, lake, due)`, `dueChoices(max)`. Deux cartes à la suite quand le village le choisit : `chief` (le dû) puis `chiefRules` (les sanctions). Le panneau des règles doit laisser le joueur chef changer le dû et les sanctions pendant son mandat.
- Pour l'animation : `lakeBefore`, `lakeNow`, `granaryBefore`, `granaryNow`, `lastSeason` (les mesures de la saison calculée), `forecastOf(id)` (ce que chacun pêche et dépose cette saison : `caught`, `need`, `surplus`, `deposited`, `share`, `actor`).
- `summary` (le bilan de la saison : prise, besoin, surplus, dépôt, dû, secours, part du chef, faim), `talk(id)` (répliques, et sanctions au grenier ou au lac face au villageois visé), `cards`, `conductLines()`.
- `LIFE_PACING` : saison de 60 secondes (provisoire, à remesurer en jouant : c'est à dire à Henri), 5 lancers en plus au plus.

**L'observateur** (`core/session.ts`, `GameSession`) : `SeasonRecord` a `granaryBefore` et `lakeBefore` (les valeurs après sont dans `metrics.granary` et `metrics.lake`) ; `granaryFill` n'existe plus. `layout.ts` est supprimé : l'observateur utilise le même plan que la vie à pied (`buildVillageMap` avec le plus petit et le plus grand `home` des villageois, et `startCount` = la taille du village) et la même journée (`walkPose`). Plusieurs adultes d'une même famille partagent un emplacement (un enfant prend la maison de son parent) : 0030 dessinait une petite maison de plus par adulte.

**Les textes** : toutes les clés sont prêtes en français et en anglais (`src/i18n/`). Les clés supprimées (`life.pond.*`, `life.prompt.field*`, `life.summary.adult`, `setup.pond*`, `hud.pond`, `sheet.col.harvest`, `sheet.col.received`…) ont leurs remplaçantes (`life.cabin.*`, `life.prompt.cabin*`, `life.summary.fished`, `setup.lake`, `setup.lakeSanctionsHelp`, `hud.lake`, `hud.granary` en poissons, `hud.due`, `sheet.col.caught`, `sheet.col.surplus`, `sheet.col.relief`, `sheet.chief`…). Une clé qui manque s'ajoute dans les deux langues ; `src/i18n/i18n.test.ts` vérifie qu'elles ont les mêmes clés et les mêmes variables. Les réglages de l'accueil et de l'observateur lisent leurs libellés et préréglages dans le registre (`PARAM_SPECS`, par exemple `lakeCapacityPerVillager`, `lakeSanctionsEnabled`, `leanYearProbability`, `dueRate`, `birthProbability`) : ne pas les recopier.

## Ce que la carte doit montrer (fiche 0031, « La carte »)

- Le lac toujours à l'écran ou sur la petite carte ; son niveau de poisson se lit sans tableau (poissons qui se raréfient).
- L'arc des maisons, le déversoir entre les deux bouts, l'îlot du grenier visible de partout et dont le niveau se voit.
- Chaque maison : sa cabane sur l'eau avec une longue ligne, sa barque ; des claies de séchage devant la porte pour la réserve du foyer ; les maisons vides ; une bannière devant la maison du chef, qui change de porte avec lui.
- On voit pêcher ses voisins ; chacun va au grenier à son tour, dans l'ordre de la rive.
- Avancer sur l'eau depuis sa cabane fait apparaître la barque, à la même vitesse ; en hiver, le lac gèle, on marche sur la glace et on pêche par un trou devant sa cabane. C'est seulement une image : l'aide du jeu dit que la barque ne pêche pas (`life.help.act`, `life.prompt.water`).
- De légères irrégularités (un arbre, un rocher, une maison de travers) comme repères : tirées de l'identifiant (`core/visualHash.ts`), jamais du `Rng` du moteur.
- Les petites formes en pixels dessinées au lancement (`scenes/art.ts`, fiche 0030) : aucune image à charger.

## Règles à ne pas enfreindre

- Le décor ne change aucune règle. Le jeu ne tire jamais dans le `Rng` du moteur pour l'affichage, et la vitesse ne change que le nombre de saisons calculées (fiche 0019).
- Fable, pas tract (fiche 0001) : un foyer nombreux qui vit du secours, un chef qui fixe un dû que personne ne fait respecter, un grenier qui déborde : montrer, ne pas commenter.
- Aucun chiffre présenté comme un fait observé sans entrée vérifiée dans `src/sources/observed.ts`.
- Le moteur (`src/sim/`) ne se touche pas sans raison : s'il le faut, c'est une règle du modèle (fiche, `rules.ts` dans le même commit, `pnpm robustness` avant et après) et c'est à Henri de décider.
- Si le cœur manque de quelque chose, l'ajouter au cœur avec un test plutôt que dans une scène ; dire à Henri ce qui a changé.

## Vérifier

`pnpm dev`, puis http://localhost:5173/jeu/ (le serveur d'aperçu du dépôt, `.claude/launch.json`, sert sur le port 5179) : une vie complète (les deux gestes, la barque, l'hiver, le chef si une graine le permet, la chronique de la fin), et le village de l'observateur. Aucune erreur dans la console. Puis `pnpm typecheck`, `pnpm test`, `pnpm build`.

## À rapporter à Henri à la fin

- La durée d'une saison et d'un chapitre en jouant (`LIFE_PACING.seasonMs`).
- Si les chapitres de chef restent intéressants à jouer (fiche 0031, Conséquences) : le noter, sans inventer de mécanique.
- Ce qui a été ajouté au cœur, s'il y a lieu.
- Les décisions ouvertes qui restent (voir [etapes-4-a-6.md](etapes-4-a-6.md), « Décisions ouvertes »), en particulier le voisinage (fiche 0029) : le jeu doit dire quels faits il reproduit.
