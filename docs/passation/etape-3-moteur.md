# Passation : étape 3 de la fiche 0031, le moteur

Note de travail du 2026-12-10, pour l'agent qui reprend. Elle n'est pas une fiche de décision : **ce dossier `docs/passation/` est à supprimer dans le commit de l'étape 3.** Les décisions sont dans [la fiche 0031](../decisions/0031-village-de-pecheurs.md), sections « Étape 2 » et « Étape 3 : décisions d'Henri » : les lire d'abord, avec `AGENTS.md`.

## Où en est le travail

- Branche `pecheurs`, partie de `main` après le commit 8c12b68. Rien n'est commité sur la branche. `main` a trois commits non poussés ; ne rien pousser sans Henri.
- Le labo (`src/lab/`), la vie en texte (`src/vie/`) et le jeu (`src/game/`) **ne compilent plus** : c'est attendu, ce sont les étapes 4 et 5. `pnpm typecheck` et `pnpm test` échouent donc sur ces dossiers. L'étape 3 doit faire passer `src/sim/`, `src/checks/`, `src/robustness/` et leurs tests.

### Fait (non commité)

- `src/sim/types.ts`, `params.ts`, `behavior.ts`, `engine.ts`, `gameConfig.ts` : le village de pêcheurs de la fiche, avec tout ce qui sert au joueur (conduite, journal, rejeu, sanctions voulues, chef joueur qui fixe le dû par l'action `rules`, qui a maintenant `lake` et `due`). Les valeurs par défaut sont celles de l'étape 2 : lac 200 / 40 / hiver 0,5, natalité 0,05, âge adulte 15, dû 0,3, dû maximal 0,6. Les mauvaises années remplacent la sécheresse (`leanYear*`, 0,04 dans `GAME_PARAMS`). Les règles « le besoin d'abord » et « naissances sans condition » sont fixes : le moteur n'a pas l'option `restraintAboveNeed` du prototype.
- Renommages : étang → lac partout (`pondSanctionsEnabled` → `lakeSanctionsEnabled`, `fearPond` → `fearLake`, domaine de sanction `'pond'` → `'lake'`, `SeasonMetrics.pond` → `lake`). Paramètres supprimés : `baseHarvest`, `harvestNoise`, `farmlandCapacity`, `granaryMultiplier`, `spoilage`, `drought*`, `birthWealthThreshold`, `birthEndowment`, `pond*`. Nouveaux : `catchNoise`, `winterSeverity`, `leanYear*`, `dueRate`, `dueRateMax`. Nouvelle mesure `belowDue` (pour F3 reformulé).
- `src/sim/rules.ts` : réécrit, en français et en anglais, dans l'ordre du moteur.
- Vérification : `src/proto/pecheurs/_compare.test.ts` (temporaire, **à supprimer avant le commit**) montre que le moteur donne exactement les mêmes chiffres que le prototype, saison par saison sur 80 ans, avec les mêmes réglages : défaut, sanctions, et chef + 2 voisins + mauvaises années + arrivées. Pour y arriver, le constructeur tire maintenant la durée de vie avant l'âge de départ, comme le prototype.

### Reste à faire, dans l'ordre proposé

1. **`src/sim/paramSpec.ts`**, le registre des paramètres (texte FR et EN, bornes, statut, note) : supprimer les entrées disparues, écrire les nouvelles, renommer les `pond*`, revoir les textes qui parlent de récolte, d'étang ou de moyenne au grenier (`sanctionsEnabled`, `sanctionGap`, `sanctionCost` qui parle d'« un dixième d'une récolte », `chiefEnabled`, `observedNeighbors` qui parle d'anneau, `adultAge`, `birthProbability`, `playerStartAge`). Le groupe `economy` et `BALANCE_NOTE` sont à repenser (la note parlait de récolte 10 pour 8 mangés). Points à écrire dans les notes, d'après la fiche :
   - `maxCatch` et `lakeCapacityPerVillager` : statut `hypothese` ; le dilemme ne tient que si leur rapport vaut environ 0,20 avec un hiver à 0,5 ; l'exemple de la fiche (24 et 150) ne donne pas de dilemme.
   - `birthProbability` : 0,05, valeur sur le fil (0,04 : le village grandit à peine ; 0,06 : la moitié des villages disparaît sans dû).
   - `dueRate`, `dueRateMax` : l'effet du dû change de sens avec la natalité (tableau de l'étape 2).
   - les préréglages (`presets`) de la taille de l'étang sont à remplacer ; la fiche dit que la taille du lac devient le premier réglage du monde.
2. **`src/checks/`**, d'après l'étape 2 de la fiche :
   - restent dans `stylizedFacts.ts` : tragédie des communs (F4) et sanctions de la surpêche (F5, **années 5 à 20**, seuil 0,05 inchangé, `lakeSanctionsEnabled`) ;
   - passent dans `calibrationHypotheses.ts` : le village généreux (F1), le passager clandestin (F2), F3 reformulé « avec sanctions, presque personne ne verse moins que le dû » (mesure `belowDue` ; le seuil est à proposer à Henri après mesure, il n'est pas fixé), l'invasion (F6), et H1 ;
   - F7 (l'invasion contenue) quitte les vérifications ; son résultat mesuré est écrit dans la fiche ;
   - à envisager : la cible 6 (« le village peut grandir », plus haute population ≥ 1,5 fois le départ, village mélangé) et les cibles du lac (dilemme < 0,9, effondrement > 1,2) comme hypothèses ; le calcul du lac seul est dans `src/proto/pecheurs/measure.ts` (`lakeAlone`, `bestEffort`, `collapseSize`). Les cibles 3 et 5 deviennent des indicateurs, sans seuil.
   - `Metric` dans `helpers.ts` : `pond` → `lake`, ajouter ce qu'il faut.
   - Les compositions `EGOISTS`, `GENEROUS`, `FREE_RIDERS` et le village mélangé (`MIXED` du prototype) restent les mêmes.
   - Ne jamais assouplir un seuil sans l'accord explicite d'Henri.
3. **Tests de `src/sim/__tests__/`** : `engine.test.ts`, `life.test.ts` (sécheresse → mauvaise année, dot → réserve 0, action `rules` avec `lake` et `due`), `behavior.test.ts` (il ne teste que `conditionalChoice` ; ajouter un test de `fishingEffort`), `transparency.test.ts`, `stylized-facts.test.ts`, `calibration-hypotheses.test.ts`. Ajouter un test du dû fixé par un chef non joueur et du chef qui ne pêche pas. Le test du prototype `src/proto/pecheurs/model.test.ts` doit continuer de passer.
4. **`src/robustness/`** : `pond.ts` est à remplacer par une partie sur le lac (la grille du rapport du lac de `src/proto/pecheurs/main.ts`, `lakeSection`, montre la fenêtre étroite) ; dans `sweep.ts`, mettre à jour `EXCLUDED` (`lakeDepletedThreshold`, `leanYear*`, `dueRateMax` sans effet sans chef, etc.) ; `main.ts` : l'option `--only pond`.
5. **`pnpm robustness` après**, et comparer à `docs/passation/robustesse-avant-etape-3.md` (le rapport avant, sur l'ancien modèle, fait sur `main`). Présenter à Henri ce qui casse et sous quelles variations, et la configuration du jeu (2 voisins, chef, mauvaises années, arrivées) avec la question ouverte de la fiche 0029 et ses trois voies.
6. **Fiches** : 0031 passe à « Acceptée » dans le commit du moteur ; les fiches qu'elle remplace en partie (liste dans ses Conséquences : 0006, 0007, 0016, 0021, 0023, 0024, 0025, 0026, 0028 en entier, 0030) ne changent que leur ligne de statut ; mettre l'index à jour. La fiche dit aussi que 0001 et `AGENTS.md` sont à préciser sur « pas de morale » par une fiche : à proposer à Henri, pas à faire seul.
7. **Montrer le diff à Henri** et attendre son accord avant le commit (un seul commit pour l'étape 3, sur `pecheurs`).

## Ce qu'il faut savoir sur Henri

Voir `CLAUDE.md` : répondre en texte d'abord à ses questions, être critique, montrer le diff avant tout commit ou push.
