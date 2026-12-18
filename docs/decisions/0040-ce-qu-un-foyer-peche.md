# 0040. Ce qu'un foyer pêche : ce qu'il lui faut, plus un excès borné ; le poisson qui se perd

- Statut : Proposée, en partie remplacée par 0042 (la règle du chef)
- Date : 2026-12-16
- Remplacerait en partie : [0031](0031-village-de-pecheurs.md) (l'effort de pêche : le besoin, puis la modération sur tout le reste) et [0035](0035-un-du-fixe-par-foyer.md) (le don plafonné à une part de ce qui reste du surplus)

## Contexte

En jouant, Henri a vu des villageois de 6 ans de partie avec 272 poissons de réserve. Mesuré sur 5 graines dans la configuration de la vie : 140 à 220 poissons de réserve moyenne à 6 ans, 300 à 15 ans, 330 à 590 à 30 ans ; le grenier dépasse 1 000 poissons vers 15 ans. Deux causes dans le modèle :

- **Personne n'est paresseux.** Depuis 0031, chacun pêche le besoin de son foyer, puis sa modération décide quelle part de tout le reste, jusqu'au plus qu'il puisse pêcher, il pêche en plus. Un villageois moyen (modération 0,4 à 0,5) pêche 19 à 20 poissons pour un besoin de 9,6 : le double, sans raison, puisque pêcher ne coûte rien.
- **Rien ne se perd.** Ce qui n'est ni mangé ni porté au grenier s'accumule sans fin. Avec 272 poissons, un hiver rude ou une mauvaise année ne menacent plus personne, et le dilemme s'émousse.

Henri a demandé que la prise soit fixée par une formule, selon les besoins, le dû et une petite réserve pour l'hiver, et qu'on dise en proportion ce que sont pêcher plus, être égoïste et être trop généreux, en cherchant des sources. Ce qu'elles disent est résumé dans [SOURCES.md](../SOURCES.md) : un foyer qui produit pour lui-même s'arrête bien avant ce qu'il pourrait produire (Chayanov, Sahlins), des pêcheurs de subsistance pêchent pour manger plus que pour le revenu (sans seuil net), on prélève pourtant plus que l'optimum du groupe dans les expériences sur les communs (Ostrom, Gardner, Walker), et le poisson séché se garde des mois (FAO). Aucune ne donne de proportion chiffrée.

## Options envisagées

1. **Garder la règle de 0031 et ajouter seulement la perte.** Les réserves cesseraient de grimper, mais un villageois moyen pêcherait toujours le double de son besoin sans raison.
2. **Un coût à l'effort (la fatigue).** Plus réaliste en principe, mais il faudrait une valeur du temps libre, sans source, et un arbitrage de plus à expliquer.
3. **Une prise visée** : ce qu'il faut, plus un excès borné que la modération retient, et une perte des réserves.

Pour le don, le garder dans la prise visée (le généreux pêche aussi pour donner) a été écarté : pour le joueur, le don ne se décide qu'au grenier, après la pêche, et la prise dépendrait d'un geste qui vient après elle. Le don se prend donc sur l'excès.

## Proposition

L'option 3 :

- **Prise visée** = besoin du foyer + dû + ce qui manque à la réserve d'hiver + (1 − modération) × `excessShare` × besoin. Un villageois tout à fait modéré ne pêche que ce qu'il lui faut ; un villageois sans aucune modération pêche en plus jusqu'à `excessShare` fois ses repas (1 : le double, choix d'Henri). La modération se forme comme avant (disposition, croyance, influençabilité, peur des sanctions du lac).
- **L'effort** est celui qu'il faut pour sa prise visée au niveau du lac, au plus 1 : la prise par effort suit toujours le stock (Schaefer), si bien qu'un lac bas demande plus d'effort pour la même prise, jusqu'à ne plus y arriver.
- **La réserve d'hiver** (`winterReserve`) : une saison de repas, puisque l'hiver divise la pêche par deux.
- **Le don** : au plus `giftShare` des repas du foyer (un dixième), pris sur ce qui reste une fois les repas, le dû payé et la réserve d'hiver assurés. On ne se prive pas pour donner : être trop généreux au point de s'affamer n'est plus possible.
- **La perte** (`spoilage`) : 15 % des réserves et du grenier par saison, après les repas.

Dans le jeu, la cabane dit ce qu'il te faut, ce qu'ajoute chaque lancer, et combien de coups de filet il faut au niveau du lac ; les paroles des villageois sur la pêche sont réécrites en conséquence.

## Mesures (2026-12-16)

Avec la proposition et les valeurs par défaut :

- **Les réserves se stabilisent** autour de 20 poissons (contre 150 à 220 à 6 ans), le grenier à quelques centaines (contre des milliers).
- **Robustesse, valeurs par défaut** (`pnpm robustness`, avant → après) : F1 tient (marge 0,10 → 0,04) ; **F2 casse** (0,02 → −0,01) ; **H5 casse** (6 → 0 : le village d'égoïstes s'éteint sur une graine) ; H9 tient (0,72 → 0,38) ; le reste ne change presque pas.
- **Configuration du jeu** : F1, F2 et H5 cassaient déjà avant ; H2 passe de 0,04 à 0,00.
- **Configuration de la vie** : avant, seul F2 cassait ; après, F1, F2, H2 et H5 cassent.
- **Le joueur, devenu chef, meurt de faim dans 19 vies sur 40** (4 sur 40 avant), toujours une fois chef, de 30 à 70 ans : le chef ne pêche pas, le grenier le nourrit, et un grenier qui se perd se vide quand le lac baisse.

Variantes, vérifications des valeurs par défaut et chefs morts de faim sur 40 vies :

| Variante | F2 | H5 | Chefs morts de faim |
|---|---|---|---|
| Proposée (`excessShare` 1, perte 15 %) | casse | casse | 19 |
| `excessShare` 1,5 | tient (0,02) | casse | 15 |
| `excessShare` 2 | tient (0,03) | casse | 14 |
| perte 5 % | casse | tient | 25 |
| `excessShare` 1,5 et perte 5 % | tient | casse | 25 |
| sans perte | casse | tient | 5 |

Aucune variante ne fait tout tenir.

Sans perte, avec la même prise visée, l'excès pêché chaque saison s'empile de nouveau : réserve moyenne d'environ 100 poissons à 6 ans, 240 à 365 à 30 ans. Une réserve plafonnée à la place de l'excès (l'égoïste veut une réserve plus grosse, puis ne pêche plus que ce qu'il lui faut) garde des réserves de 15 à 35 poissons, mais supprime la surpêche : F1, F2 et H2 cassent, et le grenier monte à des milliers. Dans un village où le poisson ne sert qu'à manger, le surplus s'empile s'il existe, et le dilemme disparaît s'il n'existe pas : la perte est ce qui permet à la fois un excès et des réserves bornées.

## Décisions d'Henri (2026-12-16)

- **La perte est gardée**, à 15 % par saison, après avoir été d'abord écartée comme une complexité de trop.
- **`excessShare` reste à 1** : un villageois sans aucune modération pêche le double de ses repas. À 1,5, F2 tenait, mais le village d'égoïstes finissait plus peuplé que le village généreux.
- **H5 change** : « un village d'égoïstes est plus petit qu'un village généreux, et peut disparaître ». Henri accepte qu'il disparaisse, sans morale : seul reste le contraste des populations, un village éteint comptant pour zéro.
- **F2 se mesure sur la pêche en trop.** Les expériences d'Ostrom, Walker et Gardner mesurent ce que l'on prélève, pas l'état de la ressource des années plus tard. F2 vérifie désormais que les sanctions de la surpêche font baisser la pêche en trop (1 − modération) d'au moins 15 %, des années 5 à 20. Le seuil est notre choix pour dire « nettement ». L'ancienne mesure, 5 points de lac de mieux, tombait à 4,3 : la même baisse de la pêche en trop épargne moins de poissons quand l'excès est borné par les repas. Mesuré avant robustesse : 21 % de pêche en trop en moins avec les valeurs par défaut, 9 % dans la configuration du jeu, 11 % dans celle de la vie.
- **Le chef reste le premier secouru par le grenier, et peut mourir de faim** : Henri ne veut pas d'autre règle pour lui. Le joueur, devenu chef, meurt de faim dans 19 vies sur 40 (4 sur 40 avant), à 53 ans en médiane (60 avant).

## Robustesse finale (2026-12-16)

Avec les décisions ci-dessus, `pnpm robustness` (avant le changement → après) :

| Vérification | Valeurs par défaut | Configuration du jeu | Configuration de la vie |
|---|---|---|---|
| F1 tragédie des communs | tient (0,10 → 0,04) | casse (−0,15 → −0,11) | tient → **casse** (0,11 → −0,01) |
| F2 sanctions de la surpêche (redéfini) | tient (0,06 ; 4 / 116 variations cassent) | casse (−0,05) | casse (−0,08) |
| H2 passager clandestin | tient (0,13) | tient (0,04 → 0,00) | tient → **casse** (0,00 → −0,02) |
| H5 village d'égoïstes (redéfini) | tient (0,34 ; 51 / 116 variations cassent) | casse (−7,77) | tient → **casse** (−22,38) |
| H9 le village peut grandir | tient (0,72 → 0,38) | tient | tient |

Les autres vérifications ne bougent presque pas. Avant ce changement, F1, F2 et H5 cassaient déjà dans la configuration du jeu, et F2 dans celle de la vie. Ce qui casse en plus : dans la configuration de la vie, F1, H2 et H5. Dans les deux configurations, H5 casse dans l'autre sens : le village d'égoïstes finit plus peuplé que le généreux. Ces résultats ne tiennent qu'avec les valeurs de `excessShare` et `spoilage`, toutes deux non sourcées.

## Conséquences

- Règle du moteur changée : `rules.ts`, `paramSpec.ts` (trois paramètres nouveaux, `giftShare` redéfini), `ENGINE_VERSION` 6, vies de référence régénérées.
- Le test du rythme d'une vie (une vie médiane d'au moins 22 minutes) tombait à 21,98 minutes, parce que le joueur chef meurt plus jeune : son seuil passe à 20 minutes, avec l'accord d'Henri.
- Les sources sont tenues dans [SOURCES.md](../SOURCES.md).
