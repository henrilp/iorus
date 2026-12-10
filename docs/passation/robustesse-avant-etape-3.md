# Robustesse du modèle

Graines : 5. Les vérifications sont exactement celles des tests (src/checks/), avec les mêmes seuils.

## Balayage un paramètre à la fois

Chaque paramètre est multiplié par ×0,5, ×0,75, ×1,5, ×2, borné par les limites du registre et arrondi s'il est entier ; les autres gardent leur valeur de base. Une variation qui retombe sur la valeur de base ou sur une valeur déjà testée est sautée.

Paramètres exclus :

- `seasonsPerYear` : change le sens de tous les paramètres « par saison » ; le faire varier seul ne teste rien de cohérent.
- `pondDepletedThreshold` : sert seulement à l’indicateur « étang épuisé », sans effet sur la simulation.
- `observedNeighbors` : vaut 0 (tout le village) par défaut, et une variation proportionnelle de 0 reste 0 ; à balayer à part si le voisinage devient la règle (fiche 0023).
- `playerStartAge` : sans effet sur les vérifications, qui se jouent sans joueur.
- `droughtProbability` : vaut 0 (jamais) par défaut, et une variation proportionnelle de 0 reste 0 (fiche 0024).
- `droughtSeasons` : sans effet tant que les sécheresses sont désactivées.
- `droughtSeverity` : sans effet tant que les sécheresses sont désactivées.
- `arrivalProbability` : vaut 0 (jamais) par défaut, et une variation proportionnelle de 0 reste 0 (fiche 0025).
- `arrivalSize` : sans effet tant que les arrivées sont désactivées.
- `chiefTermYears` : sans effet tant que le village n’a pas de chef (fiche 0026).
- `chiefCandidates` : sans effet tant que le village n’a pas de chef (fiche 0027).

### Vérifications

| Code | Vérification | Avec les valeurs par défaut | Marge | Casse sous |
|---|---|---|---|---|
| F1 | Fait : village généreux : la contribution reste élevée et l’étang tient | tient | 0,02 | 3 / 131 variations |
| F2 | Fait : passager clandestin : sans sanction, la contribution décline au fil des saisons | tient | 0,02 | 6 / 131 variations |
| F3 | Fait : sanctions : la contribution se maintient nettement mieux | tient | 0,03 | 4 / 131 variations |
| F4 | Fait : tragédie des communs : en accès libre, un village d’égoïstes surexploite l’étang | tient | 0,03 | 31 / 131 variations |
| F5 | Fait : sanctions de la surpêche : l’étang est mieux préservé | tient | 0,08 | 10 / 131 variations |
| F6 | Fait : invasion : sans sanction, une minorité de profiteurs gagne la population au fil des générations | tient | 0,26 | 1 / 131 variations |
| F7 | Fait : invasion contenue : avec les sanctions du grenier et de la pêche, la disposition moyenne tient | tient | 0,27 | 5 / 131 variations |
| H1 | Hypothèse : ne rien partager n’est pas une condamnation arithmétique : un village d’égoïstes survit, plus petit qu’un village généreux | tient | 18,72 | 4 / 131 variations |

### Matrice

Une ligne par variation. « ok » : la vérification tient ; « ✗ » : elle casse. La marge (entre parenthèses quand ça casse) est la distance au seuil de la condition la plus juste.

| Paramètre | Statut | Valeur | F1 | F2 | F3 | F4 | F5 | F6 | F7 | H1 |
|---|---|---|---|---|---|---|---|---|---|---|
| `baseHarvest` | hypothèse | 5 (×0,5) | ok | ok | ok | ✗ (−0,30) | ✗ (−0,83) | ok | ✗ (−0,20) | ✗ (0,00) |
| `baseHarvest` | hypothèse | 7,5 (×0,75) | ok | ok | ok | ✗ (−0,16) | ok | ok | ok | ok |
| `baseHarvest` | hypothèse | 15 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `baseHarvest` | hypothèse | 20 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,075 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,112 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,225 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,3 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 20 (×0,5) | ok | ok | ok | ✗ (−0,25) | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 30 (×0,75) | ok | ok | ok | ✗ (−0,11) | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 60 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 80 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `granaryMultiplier` | sourcé | 1 (×0,5) | ok | ok | ok | ✗ (−0,03) | ok | ok | ok | ✗ (−21,72) |
| `granaryMultiplier` | sourcé | 1,2 (×0,75) | ok | ok | ok | ✗ (−0,00) | ok | ok | ok | ✗ (−7,55) |
| `granaryMultiplier` | sourcé | 2,4 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `granaryMultiplier` | sourcé | 3,2 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 4 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 6 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 12 (×1,5) | ok | ok | ok | ✗ (−0,30) | ✗ (−0,03) | ok | ok | ok |
| `consumption` | hypothèse | 16 (×2) | ✗ (−0,70) | ok | ✗ (−0,10) | ✗ (−0,32) | ✗ (−0,05) | ok | ✗ (−0,20) | ✗ (0,00) |
| `childConsumption` | hypothèse | 1,5 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `childConsumption` | hypothèse | 2,25 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `childConsumption` | hypothèse | 4,5 (×1,5) | ok | ok | ok | ✗ (−0,03) | ok | ok | ok | ok |
| `childConsumption` | hypothèse | 6 (×2) | ok | ok | ok | ✗ (−0,05) | ok | ok | ok | ok |
| `spoilage` | à sourcer | 0,01 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `spoilage` | à sourcer | 0,015 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `spoilage` | à sourcer | 0,03 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `spoilage` | à sourcer | 0,04 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 10 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 15 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 30 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 40 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 25 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 38 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 75 (×1,5) | ok | ✗ (−0,01) | ok | ✗ (−0,00) | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 90 (×2) | ok | ok | ok | ✗ (−0,01) | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 25 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 38 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 75 (×1,5) | ok | ok | ok | ✗ (−0,15) | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 100 (×2) | ok | ok | ok | ✗ (−0,25) | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,15 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,225 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,45 (×1,5) | ok | ok | ok | ✗ (−0,17) | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,6 (×2) | ok | ok | ok | ✗ (−0,27) | ok | ok | ok | ok |
| `maxCatch` | hypothèse | 2 (×0,5) | ok | ok | ok | ✗ (−0,31) | ✗ (−0,00) | ok | ok | ok |
| `maxCatch` | hypothèse | 3 (×0,75) | ok | ok | ok | ✗ (−0,16) | ok | ok | ok | ok |
| `maxCatch` | hypothèse | 6 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `maxCatch` | hypothèse | 8 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `conditionalSlope` | hypothèse | 0,45 (×0,5) | ✗ (−0,31) | ✗ (−0,03) | ✗ (−0,06) | ✗ (−0,03) | ✗ (−0,01) | ok | ok | ok |
| `conditionalSlope` | hypothèse | 0,675 (×0,75) | ✗ (−0,18) | ok | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `conditionalSlope` | hypothèse | 1,35 (×1,5) | ok | ✗ (−0,16) | ok | ✗ (−0,06) | ok | ok | ok | ok |
| `conditionalSlope` | hypothèse | 1,5 (×2) | ok | ✗ (−0,21) | ok | ✗ (−0,33) | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,2 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,3 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,6 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,8 (×2) | ok | ✗ (−0,01) | ok | ok | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,02 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,03 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,06 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,08 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionCost` | hypothèse | 0,5 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionCost` | hypothèse | 0,75 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionCost` | hypothèse | 1,5 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionCost` | hypothèse | 2 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 1,5 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 2,25 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 4,5 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 6 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,05 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,075 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,15 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,2 (×2) | ok | ok | ok | ok | ok | ok | ✗ (−0,08) | ok |
| `sanctionPropensity` | hypothèse | 0,15 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,225 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,45 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,6 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearDecay` | hypothèse | 0,4 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearDecay` | hypothèse | 0,6 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearDecay` | hypothèse | 1 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearSaturation` | hypothèse | 1,5 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearSaturation` | hypothèse | 2,25 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearSaturation` | hypothèse | 4,5 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fearSaturation` | hypothèse | 6 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `adultAge` | hypothèse | 8 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `adultAge` | hypothèse | 12 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `adultAge` | hypothèse | 24 (×1,5) | ok | ok | ok | ✗ (−0,29) | ✗ (−0,03) | ok | ok | ok |
| `adultAge` | hypothèse | 30 (×2) | ok | ok | ok | ✗ (−0,30) | ✗ (−0,04) | ✗ (−0,26) | ✗ (−0,19) | ok |
| `lifeExpectancy` | hypothèse | 30 (×0,5) | ok | ✗ (−0,04) | ✗ (−0,04) | ✗ (−0,45) | ✗ (−0,05) | ok | ✗ (−0,20) | ok |
| `lifeExpectancy` | hypothèse | 45 (×0,75) | ok | ok | ok | ✗ (−0,11) | ok | ok | ok | ok |
| `lifeExpectancy` | hypothèse | 90 (×1,5) | ok | ok | ok | ✗ (−0,01) | ok | ok | ok | ok |
| `lifeExpectancy` | hypothèse | 100 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 4 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 6 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 12 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 16 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 2 (×0,5) | ok | ok | ok | ✗ (−0,03) | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 3 (×0,75) | ok | ok | ok | ✗ (−0,02) | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 6 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 8 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 9 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 14 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 27 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 36 (×2) | ok | ok | ok | ✗ (−0,22) | ✗ (−0,03) | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 23 (×0,5) | ok | ok | ok | ✗ (−0,30) | ✗ (−0,04) | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 34 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 68 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 80 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 20 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 30 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 60 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 80 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthProbability` | hypothèse | 0,125 (×0,5) | ok | ok | ok | ✗ (−0,00) | ok | ok | ok | ok |
| `birthProbability` | hypothèse | 0,188 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthProbability` | hypothèse | 0,375 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthProbability` | hypothèse | 0,5 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthEndowment` | hypothèse | 10 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthEndowment` | hypothèse | 15 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthEndowment` | hypothèse | 30 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `birthEndowment` | hypothèse | 40 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,025 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,038 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,075 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,1 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,05 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,075 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,15 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,2 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,15 (×0,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,225 (×0,75) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,45 (×1,5) | ok | ok | ok | ok | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,6 (×2) | ok | ok | ok | ok | ok | ok | ok | ok |

### Ce qui casse, en détail

**F1. village généreux : la contribution reste élevée et l’étang tient**

- `consumption` = 16 (×2, hypothèse) : part versée, années 40-50 = 0,00 (attendu > 0,70) ; étang, années 40-50 = 0,00 (attendu > 0,50)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée, années 40-50 = 0,39 (attendu > 0,70)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : part versée, années 40-50 = 0,52 (attendu > 0,70)

**F2. passager clandestin : sans sanction, la contribution décline au fil des saisons**

- `initialMaxAge` = 75 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `conditionalSlope` = 1,35 (×1,5, hypothèse) : part versée : année 10 − année 1 = 0,06 (attendu < −0,10)
- `conditionalSlope` = 1,5 (×2, hypothèse) : part versée : année 10 − année 1 = 0,11 (attendu < −0,10)
- `beliefLearningRate` = 0,8 (×2, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)

**F3. sanctions : la contribution se maintient nettement mieux**

- `consumption` = 16 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = −0,00 (attendu > 0,10)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,04 (attendu > 0,10)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)

**F4. tragédie des communs : en accès libre, un village d’égoïstes surexploite l’étang**

- `baseHarvest` = 5 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,01 (attendu > 0,20)
- `baseHarvest` = 7,5 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,66 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,13 (attendu > 0,20)
- `farmlandCapacity` = 20 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,75 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,15 (attendu > 0,20)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,61 (attendu < 0,50)
- `granaryMultiplier` = 1 (×0,5, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `consumption` = 12 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = −0,02 (attendu > 0,20)
- `consumption` = 16 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,82 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,00 (attendu > 0,20)
- `childConsumption` = 4,5 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,18 (attendu > 0,20)
- `childConsumption` = 6 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,55 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,19 (attendu > 0,20)
- `initialMaxAge` = 75 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `initialMaxAge` = 90 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `pondCapacityPerVillager` = 75 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,65 (attendu < 0,50)
- `pondCapacityPerVillager` = 100 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,75 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,17 (attendu > 0,20)
- `pondGrowth` = 0,45 (×1,5, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,67 (attendu < 0,50)
- `pondGrowth` = 0,6 (×2, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,77 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,17 (attendu > 0,20)
- `maxCatch` = 2 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,81 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,09 (attendu > 0,20)
- `maxCatch` = 3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,66 (attendu < 0,50)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : étang, années 40-60 : généreux − égoïstes = 0,17 (attendu > 0,20)
- `conditionalSlope` = 1,35 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,56 (attendu < 0,50)
- `conditionalSlope` = 1,5 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,83 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,02 (attendu > 0,20)
- `adultAge` = 24 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,79 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,08 (attendu > 0,20)
- `adultAge` = 30 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,01 (attendu > 0,20)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,95 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,01 (attendu > 0,20)
- `lifeExpectancy` = 45 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,61 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,11 (attendu > 0,20)
- `lifeExpectancy` = 90 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `starvationSeasons` = 2 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50)
- `starvationSeasons` = 3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `fertileAgeMin` = 36 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,72 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,13 (attendu > 0,20)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,05 (attendu > 0,20)
- `birthProbability` = 0,125 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)

**F5. sanctions de la surpêche : l’étang est mieux préservé**

- `baseHarvest` = 5 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,78 (attendu > 0,05)
- `consumption` = 12 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `consumption` = 16 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,00 (attendu > 0,05)
- `maxCatch` = 2 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `adultAge` = 24 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `adultAge` = 30 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,00 (attendu > 0,05)
- `fertileAgeMin` = 36 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)

**F6. invasion : sans sanction, une minorité de profiteurs gagne la population au fil des générations**

- `adultAge` = 30 (×2, hypothèse) : disposition moyenne : années 190-200 − départ = 0,06 (attendu < −0,20)

**F7. invasion contenue : avec les sanctions du grenier et de la pêche, la disposition moyenne tient**

- `baseHarvest` = 5 (×0,5, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,00 (attendu > 0,20)
- `consumption` = 16 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,00 (attendu > 0,20)
- `sanctionGap` = 0,2 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,12 (attendu > 0,20)
- `adultAge` = 30 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,01 (attendu > 0,20)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,00 (attendu > 0,20)

**H1. ne rien partager n’est pas une condamnation arithmétique : un village d’égoïstes survit, plus petit qu’un village généreux**

- `baseHarvest` = 5 (×0,5, hypothèse) : plus petite population finale des égoïstes, sur les graines = 0,00 (attendu > 0,00) ; population, années 90-100 : généreux − égoïstes = 0,00 (attendu > 0,00)
- `granaryMultiplier` = 1 (×0,5, sourcé) : population, années 90-100 : généreux − égoïstes = −21,72 (attendu > 0,00)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : population, années 90-100 : généreux − égoïstes = −7,55 (attendu > 0,00)
- `consumption` = 16 (×2, hypothèse) : plus petite population finale des égoïstes, sur les graines = 0,00 (attendu > 0,00) ; population, années 90-100 : généreux − égoïstes = 0,00 (attendu > 0,00)

## Avec la configuration du jeu

La configuration du jeu (src/sim/gameConfig.ts, fiche 0029) : Voisins observés = 2 ; Sécheresses = 0,04 ; Nouveaux venus = 0,03 ; Un chef pour le village = oui.

Les vérifications l’appliquent toutes, sauf le chef : les faits sur les sanctions comparent un village avec et sans sanctions fixées d’avance, qu’un chef changerait en cours de partie. Chaque vérification garde ses propres réglages (composition, sanctions), qui l’emportent.

Chaque paramètre est multiplié par ×0,5, ×0,75, ×1,5, ×2, borné par les limites du registre et arrondi s'il est entier ; les autres gardent leur valeur de base. Une variation qui retombe sur la valeur de base ou sur une valeur déjà testée est sautée.

Paramètres exclus :

- `seasonsPerYear` : change le sens de tous les paramètres « par saison » ; le faire varier seul ne teste rien de cohérent.
- `pondDepletedThreshold` : sert seulement à l’indicateur « étang épuisé », sans effet sur la simulation.
- `playerStartAge` : sans effet sur les vérifications, qui se jouent sans joueur.
- `chiefTermYears` : sans effet tant que le village n’a pas de chef (fiche 0026).
- `chiefCandidates` : sans effet tant que le village n’a pas de chef (fiche 0027).

### Vérifications

| Code | Vérification | Avec la configuration | Marge | Casse sous |
|---|---|---|---|---|
| F1 | Fait : village généreux : la contribution reste élevée et l’étang tient | tient | 0,02 | 3 / 154 variations |
| F2 | Fait : passager clandestin : sans sanction, la contribution décline au fil des saisons | **casse** | −0,03 | 151 / 154 variations |
| F3 | Fait : sanctions : la contribution se maintient nettement mieux | **casse** | −0,02 | 151 / 154 variations |
| F4 | Fait : tragédie des communs : en accès libre, un village d’égoïstes surexploite l’étang | **casse** | −0,01 | 97 / 154 variations |
| F5 | Fait : sanctions de la surpêche : l’étang est mieux préservé | **casse** | −0,02 | 90 / 154 variations |
| F6 | Fait : invasion : sans sanction, une minorité de profiteurs gagne la population au fil des générations | tient | 0,26 | 2 / 154 variations |
| F7 | Fait : invasion contenue : avec les sanctions du grenier et de la pêche, la disposition moyenne tient | tient | 0,29 | 4 / 154 variations |
| H1 | Hypothèse : ne rien partager n’est pas une condamnation arithmétique : un village d’égoïstes survit, plus petit qu’un village généreux | tient | 27,68 | 7 / 154 variations |

### Matrice

Une ligne par variation. « ok » : la vérification tient ; « ✗ » : elle casse. La marge (entre parenthèses quand ça casse) est la distance au seuil de la condition la plus juste.

| Paramètre | Statut | Valeur | F1 | F2 | F3 | F4 | F5 | F6 | F7 | H1 |
|---|---|---|---|---|---|---|---|---|---|---|
| `baseHarvest` | hypothèse | 5 (×0,5) | ok | ok | ok | ✗ (−0,30) | ✗ (−0,64) | ok | ✗ (−0,32) | ✗ (−0,87) |
| `baseHarvest` | hypothèse | 7,5 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,29) | ok | ok | ok | ok |
| `baseHarvest` | hypothèse | 15 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `baseHarvest` | hypothèse | 20 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,075 (×0,5) | ok | ✗ (−0,04) | ✗ (−0,04) | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,112 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,225 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,04) | ✗ (−0,00) | ok | ok | ok |
| `harvestNoise` | hypothèse | 0,3 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 20 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,23) | ✗ (−0,02) | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 30 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,12) | ✗ (−0,03) | ok | ok | ✗ (−1,03) |
| `farmlandCapacity` | hypothèse | 60 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `farmlandCapacity` | hypothèse | 80 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,05) | ok | ok | ok |
| `granaryMultiplier` | sourcé | 1 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ✗ (−28,42) |
| `granaryMultiplier` | sourcé | 1,2 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,00) | ok | ok | ok | ✗ (−16,51) |
| `granaryMultiplier` | sourcé | 2,4 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `granaryMultiplier` | sourcé | 3,2 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 4 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 6 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `consumption` | hypothèse | 12 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,30) | ✗ (−0,02) | ok | ok | ✗ (0,00) |
| `consumption` | hypothèse | 16 (×2) | ✗ (−0,70) | ok | ✗ (−0,06) | ✗ (−0,32) | ✗ (−0,05) | ok | ✗ (−0,20) | ✗ (0,00) |
| `childConsumption` | hypothèse | 1,5 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok | ✗ (−2,31) |
| `childConsumption` | hypothèse | 2,25 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,07) | ok | ok | ok |
| `childConsumption` | hypothèse | 4,5 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok |
| `childConsumption` | hypothèse | 6 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,12) | ✗ (−0,04) | ok | ok | ok |
| `spoilage` | à sourcer | 0,01 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,00) | ok | ok | ok | ok |
| `spoilage` | à sourcer | 0,015 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ✗ (−0,03) | ok | ok | ok |
| `spoilage` | à sourcer | 0,03 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok |
| `spoilage` | à sourcer | 0,04 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok |
| `startingWealth` | hypothèse | 10 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 15 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok | ok |
| `startingWealth` | hypothèse | 30 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,02) | ok | ok | ok |
| `startingWealth` | hypothèse | 40 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `initialMaxAge` | hypothèse | 25 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 38 (×0,75) | ok | ✗ (−0,04) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 75 (×1,5) | ok | ✗ (−0,04) | ✗ (−0,03) | ✗ (−0,01) | ok | ok | ok | ok |
| `initialMaxAge` | hypothèse | 90 (×2) | ok | ✗ (−0,02) | ✗ (−0,04) | ✗ (−0,06) | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 25 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 38 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,01) | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 75 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,16) | ✗ (−0,03) | ok | ok | ok |
| `pondCapacityPerVillager` | hypothèse | 100 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,24) | ✗ (−0,03) | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,15 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,225 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,45 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,22) | ✗ (−0,04) | ok | ok | ok |
| `pondGrowth` | à sourcer | 0,6 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,30) | ✗ (−0,03) | ok | ok | ok |
| `maxCatch` | hypothèse | 2 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,33) | ✗ (−0,02) | ok | ok | ok |
| `maxCatch` | hypothèse | 3 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,17) | ok | ok | ok | ok |
| `maxCatch` | hypothèse | 6 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `maxCatch` | hypothèse | 8 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `droughtProbability` | hypothèse | 0,02 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,02) | ok | ok | ok |
| `droughtProbability` | hypothèse | 0,03 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `droughtProbability` | hypothèse | 0,06 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,04) | ✗ (−0,03) | ok | ok | ok |
| `droughtProbability` | hypothèse | 0,08 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,07) | ✗ (−0,02) | ok | ok | ok |
| `droughtSeasons` | hypothèse | 2 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,00) | ✗ (−0,01) | ok | ok | ok |
| `droughtSeasons` | hypothèse | 3 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,00) | ok | ok | ok |
| `droughtSeasons` | hypothèse | 6 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `droughtSeasons` | hypothèse | 8 (×2) | ok | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,04) | ✗ (−0,06) | ok | ok | ok |
| `droughtSeverity` | hypothèse | 0,25 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,00) | ✗ (−0,00) | ok | ok | ok |
| `droughtSeverity` | hypothèse | 0,375 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `droughtSeverity` | hypothèse | 0,75 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ok | ok | ok |
| `droughtSeverity` | hypothèse | 1 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok |
| `conditionalSlope` | hypothèse | 0,45 (×0,5) | ✗ (−0,31) | ✗ (−0,03) | ✗ (−0,06) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `conditionalSlope` | hypothèse | 0,675 (×0,75) | ✗ (−0,19) | ✗ (−0,00) | ✗ (−0,05) | ✗ (−0,02) | ok | ok | ok | ok |
| `conditionalSlope` | hypothèse | 1,35 (×1,5) | ok | ✗ (−0,23) | ok | ✗ (−0,08) | ✗ (−0,05) | ok | ok | ok |
| `conditionalSlope` | hypothèse | 1,5 (×2) | ok | ✗ (−0,16) | ok | ✗ (−0,32) | ✗ (−0,03) | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,2 (×0,5) | ok | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,3 (×0,75) | ok | ✗ (−0,01) | ✗ (−0,01) | ✗ (−0,00) | ✗ (−0,01) | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,6 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `beliefLearningRate` | hypothèse | 0,8 (×2) | ok | ✗ (−0,04) | ✗ (−0,04) | ✗ (−0,02) | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,02 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,03) | ✗ (−0,00) | ✗ (−0,02) | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,03 (×0,75) | ok | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,06 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,06) | ✗ (−0,05) | ok | ok | ok |
| `behaviorNoise` | hypothèse | 0,08 (×2) | ok | ✗ (−0,04) | ✗ (−0,03) | ✗ (−0,05) | ok | ok | ok | ok |
| `observedNeighbors` | hypothèse | 1 (×0,5) | ok | ✗ (−0,01) | ✗ (−0,01) | ✗ (−0,10) | ✗ (−0,03) | ok | ok | ok |
| `observedNeighbors` | hypothèse | 3 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `observedNeighbors` | hypothèse | 4 (×2) | ok | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `sanctionCost` | hypothèse | 0,5 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `sanctionCost` | hypothèse | 0,75 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `sanctionCost` | hypothèse | 1,5 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionCost` | hypothèse | 2 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,00) | ok | ok | ok |
| `sanctionFine` | sourcé | 1,5 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `sanctionFine` | sourcé | 2,25 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 4,5 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionFine` | sourcé | 6 (×2) | ok | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,05 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,00) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,075 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,15 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,04) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionGap` | hypothèse | 0,2 (×2) | ok | ✗ (−0,03) | ✗ (−0,05) | ✗ (−0,01) | ✗ (−0,04) | ok | ✗ (−0,12) | ok |
| `sanctionPropensity` | hypothèse | 0,15 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,05) | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,225 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,00) | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,45 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `sanctionPropensity` | hypothèse | 0,6 (×2) | ok | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok | ok |
| `fearDecay` | hypothèse | 0,4 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,06) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `fearDecay` | hypothèse | 0,6 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,04) | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok |
| `fearDecay` | hypothèse | 1 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok | ok |
| `fearSaturation` | hypothèse | 1,5 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `fearSaturation` | hypothèse | 2,25 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,00) | ok | ok | ok |
| `fearSaturation` | hypothèse | 4,5 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,04) | ✗ (−0,01) | ✗ (−0,03) | ok | ok | ok |
| `fearSaturation` | hypothèse | 6 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ok | ok | ok | ok |
| `adultAge` | hypothèse | 8 (×0,5) | ok | ✗ (−0,02) | ✗ (−0,04) | ok | ok | ok | ok | ok |
| `adultAge` | hypothèse | 12 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,01) | ok | ✗ (−0,01) | ok | ok | ok |
| `adultAge` | hypothèse | 24 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,29) | ✗ (−0,04) | ok | ok | ok |
| `adultAge` | hypothèse | 30 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,30) | ✗ (−0,04) | ✗ (−0,19) | ✗ (−0,11) | ok |
| `lifeExpectancy` | hypothèse | 30 (×0,5) | ok | ✗ (−0,04) | ✗ (−0,06) | ✗ (−0,45) | ok | ok | ok | ok |
| `lifeExpectancy` | hypothèse | 45 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,11) | ✗ (−0,04) | ok | ok | ok |
| `lifeExpectancy` | hypothèse | 90 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,01) | ok | ok | ok |
| `lifeExpectancy` | hypothèse | 100 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,03) | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 4 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,02) | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 6 (×0,75) | ok | ✗ (−0,01) | ✗ (−0,01) | ✗ (−0,00) | ok | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 12 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok |
| `lifeExpectancySd` | hypothèse | 16 (×2) | ok | ✗ (−0,04) | ✗ (−0,04) | ok | ✗ (−0,03) | ok | ok | ok |
| `starvationSeasons` | hypothèse | 2 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 3 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,05) | ok | ok | ok | ok |
| `starvationSeasons` | hypothèse | 6 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,01) | ok | ok | ok |
| `starvationSeasons` | hypothèse | 8 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 9 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,03) | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 14 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,01) | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 27 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok |
| `fertileAgeMin` | hypothèse | 36 (×2) | ok | ✗ (−0,01) | ✗ (−0,00) | ✗ (−0,13) | ✗ (−0,04) | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 23 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,30) | ✗ (−0,07) | ✗ (−0,04) | ok | ok |
| `fertileAgeMax` | hypothèse | 34 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,00) | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 68 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `fertileAgeMax` | hypothèse | 80 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,00) | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 20 (×0,5) | ok | ✗ (−0,04) | ✗ (−0,03) | ok | ✗ (−0,01) | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 30 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 60 (×1,5) | ok | ✗ (−0,01) | ✗ (−0,01) | ok | ok | ok | ok | ok |
| `birthWealthThreshold` | hypothèse | 80 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,05) | ✗ (−0,00) | ok | ok | ok |
| `birthProbability` | hypothèse | 0,125 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,06) | ✗ (−0,00) | ok | ok | ok |
| `birthProbability` | hypothèse | 0,188 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,01) | ok | ok | ok |
| `birthProbability` | hypothèse | 0,375 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ok | ✗ (−0,04) | ok | ok | ok |
| `birthProbability` | hypothèse | 0,5 (×2) | ok | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok | ok |
| `birthEndowment` | hypothèse | 10 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,09) | ✗ (−0,02) | ok | ok | ok |
| `birthEndowment` | hypothèse | 15 (×0,75) | ok | ✗ (−0,02) | ✗ (−0,01) | ok | ✗ (−0,01) | ok | ok | ok |
| `birthEndowment` | hypothèse | 30 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,00) | ok | ok | ok |
| `birthEndowment` | hypothèse | 40 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,03) | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,025 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,038 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,04) | ok | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,075 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,06) | ok | ok | ok |
| `inheritanceNoise` | hypothèse | 0,1 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,01) | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,05 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,075 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,15 (×1,5) | ok | ✗ (−0,01) | ✗ (−0,02) | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok |
| `imitationProbability` | hypothèse | 0,2 (×2) | ok | ok | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,15 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,00) | ok | ok | ok |
| `imitationRate` | hypothèse | 0,225 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ok | ok | ok | ok |
| `imitationRate` | hypothèse | 0,45 (×1,5) | ok | ✗ (−0,02) | ✗ (−0,03) | ok | ✗ (−0,01) | ok | ok | ok |
| `imitationRate` | hypothèse | 0,6 (×2) | ok | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `arrivalProbability` | hypothèse | 0,015 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,02) | ok | ok | ok |
| `arrivalProbability` | hypothèse | 0,022 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,02) | ✗ (−0,02) | ✗ (−0,01) | ok | ok | ok |
| `arrivalProbability` | hypothèse | 0,045 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,04) | ok | ✗ (−0,00) | ok | ok | ok |
| `arrivalProbability` | hypothèse | 0,06 (×2) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `arrivalSize` | hypothèse | 3 (×0,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ✗ (−0,03) | ok | ok | ok |
| `arrivalSize` | hypothèse | 4 (×0,75) | ok | ✗ (−0,03) | ✗ (−0,03) | ✗ (−0,01) | ✗ (−0,02) | ok | ok | ok |
| `arrivalSize` | hypothèse | 8 (×1,5) | ok | ✗ (−0,03) | ✗ (−0,03) | ok | ok | ok | ok | ok |
| `arrivalSize` | hypothèse | 10 (×2) | ok | ✗ (−0,03) | ✗ (−0,02) | ok | ✗ (−0,01) | ok | ok | ok |

### Ce qui casse, en détail

**F1. village généreux : la contribution reste élevée et l’étang tient**

- `consumption` = 16 (×2, hypothèse) : part versée, années 40-50 = 0,00 (attendu > 0,70) ; étang, années 40-50 = 0,00 (attendu > 0,50)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée, années 40-50 = 0,39 (attendu > 0,70)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : part versée, années 40-50 = 0,51 (attendu > 0,70)

**F2. passager clandestin : sans sanction, la contribution décline au fil des saisons**

- `baseHarvest` = 7,5 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `baseHarvest` = 15 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `baseHarvest` = 20 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `harvestNoise` = 0,075 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `harvestNoise` = 0,112 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `harvestNoise` = 0,225 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `harvestNoise` = 0,3 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `farmlandCapacity` = 20 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `farmlandCapacity` = 60 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `farmlandCapacity` = 80 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `granaryMultiplier` = 1 (×0,5, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `granaryMultiplier` = 2,4 (×1,5, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `granaryMultiplier` = 3,2 (×2, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `consumption` = 4 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `consumption` = 6 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `consumption` = 12 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `childConsumption` = 1,5 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `childConsumption` = 2,25 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `childConsumption` = 4,5 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `childConsumption` = 6 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `spoilage` = 0,01 (×0,5, à sourcer) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `spoilage` = 0,015 (×0,75, à sourcer) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `spoilage` = 0,03 (×1,5, à sourcer) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `spoilage` = 0,04 (×2, à sourcer) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `startingWealth` = 10 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `startingWealth` = 15 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `startingWealth` = 30 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `startingWealth` = 40 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `initialMaxAge` = 25 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `initialMaxAge` = 38 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `initialMaxAge` = 75 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `initialMaxAge` = 90 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `pondCapacityPerVillager` = 25 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `pondCapacityPerVillager` = 38 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `pondCapacityPerVillager` = 75 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `pondCapacityPerVillager` = 100 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `pondGrowth` = 0,15 (×0,5, à sourcer) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `pondGrowth` = 0,225 (×0,75, à sourcer) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `pondGrowth` = 0,45 (×1,5, à sourcer) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `pondGrowth` = 0,6 (×2, à sourcer) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `maxCatch` = 2 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `maxCatch` = 3 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `maxCatch` = 6 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `maxCatch` = 8 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtProbability` = 0,02 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtProbability` = 0,03 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtProbability` = 0,06 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtProbability` = 0,08 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeasons` = 2 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeasons` = 3 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeasons` = 6 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeasons` = 8 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `droughtSeverity` = 0,25 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeverity` = 0,375 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeverity` = 0,75 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `droughtSeverity` = 1 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,10 (attendu < −0,10)
- `conditionalSlope` = 1,35 (×1,5, hypothèse) : part versée : année 10 − année 1 = 0,13 (attendu < −0,10)
- `conditionalSlope` = 1,5 (×2, hypothèse) : part versée : année 10 − année 1 = 0,06 (attendu < −0,10)
- `beliefLearningRate` = 0,2 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `beliefLearningRate` = 0,3 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `beliefLearningRate` = 0,6 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `beliefLearningRate` = 0,8 (×2, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `behaviorNoise` = 0,02 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `behaviorNoise` = 0,03 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `behaviorNoise` = 0,06 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `behaviorNoise` = 0,08 (×2, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `observedNeighbors` = 1 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `observedNeighbors` = 3 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `observedNeighbors` = 4 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `sanctionCost` = 0,5 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionCost` = 0,75 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionCost` = 1,5 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionCost` = 2 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionFine` = 1,5 (×0,5, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionFine` = 2,25 (×0,75, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionFine` = 4,5 (×1,5, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionFine` = 6 (×2, sourcé) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionGap` = 0,05 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionGap` = 0,075 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionGap` = 0,15 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionGap` = 0,2 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionPropensity` = 0,15 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionPropensity` = 0,225 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionPropensity` = 0,45 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `sanctionPropensity` = 0,6 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearDecay` = 0,4 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearDecay` = 0,6 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearDecay` = 1 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearSaturation` = 1,5 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearSaturation` = 2,25 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearSaturation` = 4,5 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fearSaturation` = 6 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `adultAge` = 8 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `adultAge` = 12 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `adultAge` = 24 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `adultAge` = 30 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `lifeExpectancy` = 45 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `lifeExpectancy` = 90 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `lifeExpectancy` = 100 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `lifeExpectancySd` = 4 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `lifeExpectancySd` = 6 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `lifeExpectancySd` = 12 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `lifeExpectancySd` = 16 (×2, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `starvationSeasons` = 2 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `starvationSeasons` = 3 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `starvationSeasons` = 6 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `starvationSeasons` = 8 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fertileAgeMin` = 9 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fertileAgeMin` = 14 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fertileAgeMin` = 27 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `fertileAgeMin` = 36 (×2, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fertileAgeMax` = 34 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `fertileAgeMax` = 68 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `fertileAgeMax` = 80 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthWealthThreshold` = 20 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,06 (attendu < −0,10)
- `birthWealthThreshold` = 30 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthWealthThreshold` = 60 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `birthWealthThreshold` = 80 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthProbability` = 0,125 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `birthProbability` = 0,188 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `birthProbability` = 0,375 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthProbability` = 0,5 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthEndowment` = 10 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `birthEndowment` = 15 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthEndowment` = 30 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `birthEndowment` = 40 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `inheritanceNoise` = 0,025 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `inheritanceNoise` = 0,038 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `inheritanceNoise` = 0,075 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `inheritanceNoise` = 0,1 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `imitationProbability` = 0,05 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `imitationProbability` = 0,075 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `imitationProbability` = 0,15 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,09 (attendu < −0,10)
- `imitationRate` = 0,15 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `imitationRate` = 0,225 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `imitationRate` = 0,45 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `imitationRate` = 0,6 (×2, hypothèse) : part versée : année 10 − année 1 = −0,08 (attendu < −0,10)
- `arrivalProbability` = 0,015 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalProbability` = 0,022 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalProbability` = 0,045 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalProbability` = 0,06 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalSize` = 3 (×0,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalSize` = 4 (×0,75, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalSize` = 8 (×1,5, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)
- `arrivalSize` = 10 (×2, hypothèse) : part versée : année 10 − année 1 = −0,07 (attendu < −0,10)

**F3. sanctions : la contribution se maintient nettement mieux**

- `baseHarvest` = 7,5 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `baseHarvest` = 15 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `baseHarvest` = 20 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `harvestNoise` = 0,075 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `harvestNoise` = 0,112 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `harvestNoise` = 0,225 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `harvestNoise` = 0,3 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `farmlandCapacity` = 20 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `farmlandCapacity` = 60 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `farmlandCapacity` = 80 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `granaryMultiplier` = 1 (×0,5, sourcé) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `granaryMultiplier` = 2,4 (×1,5, sourcé) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `granaryMultiplier` = 3,2 (×2, sourcé) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `consumption` = 4 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `consumption` = 6 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `consumption` = 12 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `consumption` = 16 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,04 (attendu > 0,10)
- `childConsumption` = 1,5 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `childConsumption` = 2,25 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `childConsumption` = 4,5 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `childConsumption` = 6 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `spoilage` = 0,01 (×0,5, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `spoilage` = 0,015 (×0,75, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `spoilage` = 0,03 (×1,5, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `spoilage` = 0,04 (×2, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `startingWealth` = 10 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `startingWealth` = 15 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `startingWealth` = 30 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `startingWealth` = 40 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `initialMaxAge` = 25 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `initialMaxAge` = 38 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `initialMaxAge` = 75 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `initialMaxAge` = 90 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `pondCapacityPerVillager` = 25 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondCapacityPerVillager` = 38 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondCapacityPerVillager` = 75 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondCapacityPerVillager` = 100 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondGrowth` = 0,15 (×0,5, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondGrowth` = 0,225 (×0,75, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondGrowth` = 0,45 (×1,5, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `pondGrowth` = 0,6 (×2, à sourcer) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `maxCatch` = 2 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `maxCatch` = 3 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `maxCatch` = 6 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `maxCatch` = 8 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtProbability` = 0,02 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `droughtProbability` = 0,03 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `droughtProbability` = 0,06 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtProbability` = 0,08 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtSeasons` = 2 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtSeasons` = 3 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `droughtSeasons` = 6 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `droughtSeasons` = 8 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `droughtSeverity` = 0,25 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtSeverity` = 0,375 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `droughtSeverity` = 0,75 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `droughtSeverity` = 1 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,04 (attendu > 0,10)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,05 (attendu > 0,10)
- `beliefLearningRate` = 0,2 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `beliefLearningRate` = 0,3 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `beliefLearningRate` = 0,6 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `beliefLearningRate` = 0,8 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `behaviorNoise` = 0,02 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `behaviorNoise` = 0,03 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `behaviorNoise` = 0,06 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `behaviorNoise` = 0,08 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `observedNeighbors` = 1 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `observedNeighbors` = 3 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `observedNeighbors` = 4 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `sanctionCost` = 0,5 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `sanctionCost` = 0,75 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `sanctionCost` = 1,5 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `sanctionCost` = 2 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `sanctionFine` = 1,5 (×0,5, sourcé) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `sanctionFine` = 2,25 (×0,75, sourcé) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `sanctionFine` = 4,5 (×1,5, sourcé) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `sanctionFine` = 6 (×2, sourcé) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `sanctionGap` = 0,05 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,10 (attendu > 0,10)
- `sanctionGap` = 0,075 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `sanctionGap` = 0,15 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `sanctionGap` = 0,2 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,05 (attendu > 0,10)
- `sanctionPropensity` = 0,15 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,05 (attendu > 0,10)
- `sanctionPropensity` = 0,225 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `sanctionPropensity` = 0,45 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `sanctionPropensity` = 0,6 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `fearDecay` = 0,4 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,04 (attendu > 0,10)
- `fearDecay` = 0,6 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `fearDecay` = 1 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `fearSaturation` = 1,5 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `fearSaturation` = 2,25 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `fearSaturation` = 4,5 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `fearSaturation` = 6 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `adultAge` = 8 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `adultAge` = 12 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `adultAge` = 24 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `adultAge` = 30 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,04 (attendu > 0,10)
- `lifeExpectancy` = 45 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `lifeExpectancy` = 90 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `lifeExpectancy` = 100 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `lifeExpectancySd` = 4 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `lifeExpectancySd` = 6 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `lifeExpectancySd` = 12 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `lifeExpectancySd` = 16 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `starvationSeasons` = 2 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `starvationSeasons` = 3 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `starvationSeasons` = 6 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `starvationSeasons` = 8 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `fertileAgeMin` = 9 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `fertileAgeMin` = 14 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `fertileAgeMin` = 27 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `fertileAgeMin` = 36 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,10 (attendu > 0,10)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `fertileAgeMax` = 34 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `fertileAgeMax` = 68 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `fertileAgeMax` = 80 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthWealthThreshold` = 20 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `birthWealthThreshold` = 30 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthWealthThreshold` = 60 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `birthWealthThreshold` = 80 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthProbability` = 0,125 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthProbability` = 0,188 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `birthProbability` = 0,375 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthProbability` = 0,5 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `birthEndowment` = 10 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `birthEndowment` = 15 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `birthEndowment` = 30 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `birthEndowment` = 40 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `inheritanceNoise` = 0,025 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `inheritanceNoise` = 0,038 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `inheritanceNoise` = 0,075 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `inheritanceNoise` = 0,1 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `imitationProbability` = 0,05 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `imitationProbability` = 0,075 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `imitationProbability` = 0,15 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `imitationProbability` = 0,2 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,09 (attendu > 0,10)
- `imitationRate` = 0,15 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `imitationRate` = 0,225 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `imitationRate` = 0,45 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `imitationRate` = 0,6 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `arrivalProbability` = 0,015 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `arrivalProbability` = 0,022 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)
- `arrivalProbability` = 0,045 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,06 (attendu > 0,10)
- `arrivalProbability` = 0,06 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `arrivalSize` = 3 (×0,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `arrivalSize` = 4 (×0,75, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `arrivalSize` = 8 (×1,5, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,07 (attendu > 0,10)
- `arrivalSize` = 10 (×2, hypothèse) : part versée en année 10 : avec − sans sanctions = 0,08 (attendu > 0,10)

**F4. tragédie des communs : en accès libre, un village d’égoïstes surexploite l’étang**

- `baseHarvest` = 5 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,02 (attendu > 0,20)
- `baseHarvest` = 7,5 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,79 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,14 (attendu > 0,20)
- `harvestNoise` = 0,225 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,54 (attendu < 0,50)
- `farmlandCapacity` = 20 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,73 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,12 (attendu > 0,20)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,62 (attendu < 0,50)
- `granaryMultiplier` = 1 (×0,5, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `consumption` = 12 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = −0,00 (attendu > 0,20)
- `consumption` = 16 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,82 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,00 (attendu > 0,20)
- `childConsumption` = 4,5 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,19 (attendu > 0,20)
- `childConsumption` = 6 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,62 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,14 (attendu > 0,20)
- `spoilage` = 0,01 (×0,5, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `spoilage` = 0,03 (×1,5, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `spoilage` = 0,04 (×2, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `startingWealth` = 40 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `initialMaxAge` = 75 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `initialMaxAge` = 90 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,56 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,16 (attendu > 0,20)
- `pondCapacityPerVillager` = 75 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,66 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,20 (attendu > 0,20)
- `pondCapacityPerVillager` = 100 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,74 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,17 (attendu > 0,20)
- `pondGrowth` = 0,45 (×1,5, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,72 (attendu < 0,50)
- `pondGrowth` = 0,6 (×2, à sourcer) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,14 (attendu > 0,20)
- `maxCatch` = 2 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,83 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,10 (attendu > 0,20)
- `maxCatch` = 3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,67 (attendu < 0,50)
- `droughtProbability` = 0,03 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `droughtProbability` = 0,06 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,54 (attendu < 0,50)
- `droughtProbability` = 0,08 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,57 (attendu < 0,50)
- `droughtSeasons` = 2 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `droughtSeasons` = 3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `droughtSeasons` = 6 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `droughtSeasons` = 8 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,54 (attendu < 0,50)
- `droughtSeverity` = 0,25 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `droughtSeverity` = 0,375 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `droughtSeverity` = 0,75 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50)
- `droughtSeverity` = 1 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : étang, années 40-60 : généreux − égoïstes = 0,19 (attendu > 0,20)
- `conditionalSlope` = 0,675 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `conditionalSlope` = 1,35 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,58 (attendu < 0,50)
- `conditionalSlope` = 1,5 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,82 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,04 (attendu > 0,20)
- `beliefLearningRate` = 0,3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `beliefLearningRate` = 0,8 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `behaviorNoise` = 0,02 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `behaviorNoise` = 0,06 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,56 (attendu < 0,50)
- `behaviorNoise` = 0,08 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,55 (attendu < 0,50)
- `observedNeighbors` = 1 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,60 (attendu < 0,50)
- `observedNeighbors` = 3 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `observedNeighbors` = 4 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionCost` = 0,5 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionCost` = 0,75 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionCost` = 1,5 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionCost` = 2 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionFine` = 1,5 (×0,5, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionFine` = 2,25 (×0,75, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionFine` = 4,5 (×1,5, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionFine` = 6 (×2, sourcé) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionGap` = 0,05 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionGap` = 0,075 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionGap` = 0,15 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionGap` = 0,2 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionPropensity` = 0,15 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionPropensity` = 0,225 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionPropensity` = 0,45 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `sanctionPropensity` = 0,6 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearDecay` = 0,4 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearDecay` = 0,6 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearDecay` = 1 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearSaturation` = 1,5 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearSaturation` = 2,25 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearSaturation` = 4,5 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fearSaturation` = 6 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `adultAge` = 24 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,79 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,09 (attendu > 0,20)
- `adultAge` = 30 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,03 (attendu > 0,20)
- `lifeExpectancy` = 30 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,95 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,01 (attendu > 0,20)
- `lifeExpectancy` = 45 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,61 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,12 (attendu > 0,20)
- `lifeExpectancySd` = 6 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `lifeExpectancySd` = 12 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `starvationSeasons` = 2 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `starvationSeasons` = 3 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,55 (attendu < 0,50)
- `fertileAgeMin` = 27 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `fertileAgeMin` = 36 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,63 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,19 (attendu > 0,20)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,80 (attendu < 0,50) ; étang, années 40-60 : généreux − égoïstes = 0,08 (attendu > 0,20)
- `fertileAgeMax` = 68 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `fertileAgeMax` = 80 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,50 (attendu < 0,50)
- `birthWealthThreshold` = 80 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,55 (attendu < 0,50)
- `birthProbability` = 0,125 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,56 (attendu < 0,50)
- `birthEndowment` = 10 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,59 (attendu < 0,50)
- `birthEndowment` = 30 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `birthEndowment` = 40 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50)
- `inheritanceNoise` = 0,025 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `inheritanceNoise` = 0,038 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,54 (attendu < 0,50)
- `imitationProbability` = 0,075 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `imitationProbability` = 0,15 (×1,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,53 (attendu < 0,50)
- `imitationProbability` = 0,2 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `imitationRate` = 0,15 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `imitationRate` = 0,6 (×2, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)
- `arrivalProbability` = 0,015 (×0,5, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `arrivalProbability` = 0,022 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,52 (attendu < 0,50)
- `arrivalSize` = 4 (×0,75, hypothèse) : plus haut, sur les graines, du minimum de l’étang chez les égoïstes = 0,51 (attendu < 0,50)

**F5. sanctions de la surpêche : l’étang est mieux préservé**

- `baseHarvest` = 5 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,59 (attendu > 0,05)
- `harvestNoise` = 0,225 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `farmlandCapacity` = 20 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `farmlandCapacity` = 80 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,00 (attendu > 0,05)
- `consumption` = 12 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `consumption` = 16 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,00 (attendu > 0,05)
- `childConsumption` = 2,25 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,02 (attendu > 0,05)
- `childConsumption` = 6 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `spoilage` = 0,015 (×0,75, à sourcer) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `spoilage` = 0,03 (×1,5, à sourcer) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `spoilage` = 0,04 (×2, à sourcer) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `startingWealth` = 30 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `startingWealth` = 40 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `pondCapacityPerVillager` = 38 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `pondCapacityPerVillager` = 75 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `pondCapacityPerVillager` = 100 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `pondGrowth` = 0,45 (×1,5, à sourcer) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `pondGrowth` = 0,6 (×2, à sourcer) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `maxCatch` = 2 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `droughtProbability` = 0,02 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `droughtProbability` = 0,03 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `droughtProbability` = 0,06 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `droughtProbability` = 0,08 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `droughtSeasons` = 2 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `droughtSeasons` = 3 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `droughtSeasons` = 6 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `droughtSeasons` = 8 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,01 (attendu > 0,05)
- `droughtSeverity` = 0,25 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `droughtSeverity` = 0,375 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `droughtSeverity` = 0,75 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `droughtSeverity` = 1 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `conditionalSlope` = 0,45 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `conditionalSlope` = 1,35 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,00 (attendu > 0,05)
- `conditionalSlope` = 1,5 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `beliefLearningRate` = 0,3 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `behaviorNoise` = 0,02 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `behaviorNoise` = 0,06 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,00 (attendu > 0,05)
- `observedNeighbors` = 1 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `observedNeighbors` = 4 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `sanctionCost` = 0,5 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `sanctionCost` = 0,75 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `sanctionCost` = 2 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `sanctionFine` = 1,5 (×0,5, sourcé) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `sanctionGap` = 0,05 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `sanctionGap` = 0,075 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `sanctionGap` = 0,2 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `sanctionPropensity` = 0,15 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `sanctionPropensity` = 0,225 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `fearDecay` = 0,4 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `fearDecay` = 0,6 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `fearSaturation` = 1,5 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `fearSaturation` = 2,25 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `fearSaturation` = 4,5 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `adultAge` = 12 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `adultAge` = 24 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `adultAge` = 30 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `lifeExpectancy` = 45 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `lifeExpectancy` = 90 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `lifeExpectancy` = 100 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `lifeExpectancySd` = 4 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `lifeExpectancySd` = 12 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `lifeExpectancySd` = 16 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `starvationSeasons` = 6 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `fertileAgeMin` = 9 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `fertileAgeMin` = 14 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `fertileAgeMin` = 36 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,02 (attendu > 0,05)
- `fertileAgeMax` = 34 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `birthWealthThreshold` = 20 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `birthWealthThreshold` = 80 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `birthProbability` = 0,125 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `birthProbability` = 0,188 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `birthProbability` = 0,375 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,01 (attendu > 0,05)
- `birthEndowment` = 10 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `birthEndowment` = 15 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `birthEndowment` = 30 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `inheritanceNoise` = 0,025 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `inheritanceNoise` = 0,075 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = −0,01 (attendu > 0,05)
- `inheritanceNoise` = 0,1 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `imitationProbability` = 0,15 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `imitationRate` = 0,15 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `imitationRate` = 0,45 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `imitationRate` = 0,6 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `arrivalProbability` = 0,015 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `arrivalProbability` = 0,022 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)
- `arrivalProbability` = 0,045 (×1,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,05 (attendu > 0,05)
- `arrivalSize` = 3 (×0,5, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,02 (attendu > 0,05)
- `arrivalSize` = 4 (×0,75, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,03 (attendu > 0,05)
- `arrivalSize` = 10 (×2, hypothèse) : étang, années 40-60 : avec − sans sanctions = 0,04 (attendu > 0,05)

**F6. invasion : sans sanction, une minorité de profiteurs gagne la population au fil des générations**

- `adultAge` = 30 (×2, hypothèse) : disposition moyenne : années 190-200 − départ = −0,01 (attendu < −0,20)
- `fertileAgeMax` = 23 (×0,5, hypothèse) : disposition moyenne : années 190-200 − départ = −0,16 (attendu < −0,20)

**F7. invasion contenue : avec les sanctions du grenier et de la pêche, la disposition moyenne tient**

- `baseHarvest` = 5 (×0,5, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = −0,12 (attendu > 0,20)
- `consumption` = 16 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,00 (attendu > 0,20)
- `sanctionGap` = 0,2 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,08 (attendu > 0,20)
- `adultAge` = 30 (×2, hypothèse) : disposition moyenne, années 190-200 : avec − sans sanctions = 0,09 (attendu > 0,20)

**H1. ne rien partager n’est pas une condamnation arithmétique : un village d’égoïstes survit, plus petit qu’un village généreux**

- `baseHarvest` = 5 (×0,5, hypothèse) : plus petite population finale des égoïstes, sur les graines = 0,00 (attendu > 0,00) ; population, années 90-100 : généreux − égoïstes = −0,87 (attendu > 0,00)
- `farmlandCapacity` = 30 (×0,75, hypothèse) : population, années 90-100 : généreux − égoïstes = −1,03 (attendu > 0,00)
- `granaryMultiplier` = 1 (×0,5, sourcé) : population, années 90-100 : généreux − égoïstes = −28,42 (attendu > 0,00)
- `granaryMultiplier` = 1,2 (×0,75, sourcé) : population, années 90-100 : généreux − égoïstes = −16,51 (attendu > 0,00)
- `consumption` = 12 (×1,5, hypothèse) : plus petite population finale des égoïstes, sur les graines = 0,00 (attendu > 0,00)
- `consumption` = 16 (×2, hypothèse) : plus petite population finale des égoïstes, sur les graines = 0,00 (attendu > 0,00) ; population, années 90-100 : généreux − égoïstes = 0,00 (attendu > 0,00)
- `childConsumption` = 1,5 (×0,5, hypothèse) : population, années 90-100 : généreux − égoïstes = −2,31 (attendu > 0,00)

## L’étang peut-il s’éteindre ?

Seuil d’extinction, en adultes qui ne se modèrent pas du tout : ρ × taille de départ, avec ρ = croissance × capacité par villageois ÷ pêche maximale (valeur par défaut : ρ = 3,75). La grille fait varier ρ par la pêche maximale, pour trois croissances de l’étang. Village de 30, 100 ans ; mesures sur les 20 dernières années.

Chaque case : étang moyen (fraction de la capacité), nombre de graines où il est épuisé, adultes moyens.

### égoïstes (disposition 0,05)

| ρ (seuil en adultes) | croissance 0,15 | croissance 0,30 | croissance 0,60 |
|---|---|---|---|
| 0,75 (23) | 0,00 · 5/5 épuisé · 40 ad. (pêche max 10,0) | 0,00 · 5/5 épuisé · 38 ad. (pêche max 20,0) | 0,00 · 5/5 épuisé · 39 ad. (pêche max 40,0) |
| 1,00 (30) | 0,00 · 5/5 épuisé · 36 ad. (pêche max 7,5) | 0,00 · 5/5 épuisé · 38 ad. (pêche max 15,0) | 0,00 · 5/5 épuisé · 36 ad. (pêche max 30,0) |
| 1,50 (45) | 0,22 · 0/5 épuisé · 31 ad. (pêche max 5,0) | 0,12 · 2/5 épuisé · 26 ad. (pêche max 10,0) | 0,00 · 5/5 épuisé · 24 ad. (pêche max 20,0) |
| 2,00 (60) | 0,43 · 0/5 épuisé · 35 ad. (pêche max 3,8) | 0,52 · 0/5 épuisé · 31 ad. (pêche max 7,5) | 0,44 · 1/5 épuisé · 27 ad. (pêche max 15,0) |
| 3,00 (90) | 0,57 · 0/5 épuisé · 41 ad. (pêche max 2,5) | 0,60 · 0/5 épuisé · 40 ad. (pêche max 5,0) | 0,40 · 0/5 épuisé · 48 ad. (pêche max 10,0) |
| 3,75 (113) | 0,66 · 0/5 épuisé · 42 ad. (pêche max 2,0) | 0,65 · 0/5 épuisé · 45 ad. (pêche max 4,0) | 0,57 · 0/5 épuisé · 51 ad. (pêche max 8,0) |
| 5,00 (150) | 0,74 · 0/5 épuisé · 44 ad. (pêche max 1,5) | 0,77 · 0/5 épuisé · 43 ad. (pêche max 3,0) | 0,76 · 0/5 épuisé · 49 ad. (pêche max 6,0) |

### 15 % de profiteurs

| ρ (seuil en adultes) | croissance 0,15 | croissance 0,30 | croissance 0,60 |
|---|---|---|---|
| 0,75 (23) | 0,00 · 5/5 épuisé · 30 ad. (pêche max 10,0) | 0,00 · 5/5 épuisé · 35 ad. (pêche max 20,0) | 0,00 · 5/5 épuisé · 36 ad. (pêche max 40,0) |
| 1,00 (30) | 0,00 · 5/5 épuisé · 29 ad. (pêche max 7,5) | 0,00 · 5/5 épuisé · 27 ad. (pêche max 15,0) | 0,00 · 5/5 épuisé · 30 ad. (pêche max 30,0) |
| 1,50 (45) | 0,15 · 1/5 épuisé · 36 ad. (pêche max 5,0) | 0,22 · 0/5 épuisé · 26 ad. (pêche max 10,0) | 0,00 · 5/5 épuisé · 28 ad. (pêche max 20,0) |
| 2,00 (60) | 0,33 · 0/5 épuisé · 42 ad. (pêche max 3,8) | 0,27 · 0/5 épuisé · 44 ad. (pêche max 7,5) | 0,29 · 1/5 épuisé · 33 ad. (pêche max 15,0) |
| 3,00 (90) | 0,57 · 0/5 épuisé · 42 ad. (pêche max 2,5) | 0,56 · 0/5 épuisé · 43 ad. (pêche max 5,0) | 0,33 · 0/5 épuisé · 51 ad. (pêche max 10,0) |
| 3,75 (113) | 0,68 · 0/5 épuisé · 41 ad. (pêche max 2,0) | 0,63 · 0/5 épuisé · 47 ad. (pêche max 4,0) | 0,50 · 0/5 épuisé · 55 ad. (pêche max 8,0) |
| 5,00 (150) | 0,75 · 0/5 épuisé · 43 ad. (pêche max 1,5) | 0,76 · 0/5 épuisé · 45 ad. (pêche max 3,0) | 0,72 · 0/5 épuisé · 55 ad. (pêche max 6,0) |

### généreux (disposition 0,9), témoin

| ρ (seuil en adultes) | croissance 0,15 | croissance 0,30 | croissance 0,60 |
|---|---|---|---|
| 0,75 (23) | 0,47 · 0/5 épuisé · 41 ad. (pêche max 10,0) | 0,63 · 0/5 épuisé · 32 ad. (pêche max 20,0) | 0,12 · 2/5 épuisé · 38 ad. (pêche max 40,0) |
| 1,00 (30) | 0,57 · 0/5 épuisé · 45 ad. (pêche max 7,5) | 0,63 · 0/5 épuisé · 40 ad. (pêche max 15,0) | 0,75 · 0/5 épuisé · 29 ad. (pêche max 30,0) |
| 1,50 (45) | 0,70 · 0/5 épuisé · 51 ad. (pêche max 5,0) | 0,70 · 0/5 épuisé · 49 ad. (pêche max 10,0) | 0,67 · 0/5 épuisé · 54 ad. (pêche max 20,0) |
| 2,00 (60) | 0,80 · 0/5 épuisé · 46 ad. (pêche max 3,8) | 0,79 · 0/5 épuisé · 48 ad. (pêche max 7,5) | 0,77 · 0/5 épuisé · 60 ad. (pêche max 15,0) |
| 3,00 (90) | 0,87 · 0/5 épuisé · 48 ad. (pêche max 2,5) | 0,87 · 0/5 épuisé · 47 ad. (pêche max 5,0) | 0,88 · 0/5 épuisé · 58 ad. (pêche max 10,0) |
| 3,75 (113) | 0,89 · 0/5 épuisé · 48 ad. (pêche max 2,0) | 0,91 · 0/5 épuisé · 46 ad. (pêche max 4,0) | 0,92 · 0/5 épuisé · 53 ad. (pêche max 8,0) |
| 5,00 (150) | 0,92 · 0/5 épuisé · 46 ad. (pêche max 1,5) | 0,93 · 0/5 épuisé · 48 ad. (pêche max 3,0) | 0,95 · 0/5 épuisé · 52 ad. (pêche max 6,0) |

