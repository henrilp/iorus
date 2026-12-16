# 0037. Ni aléa de la pêche ni variation à la naissance

- Statut : Acceptée
- Date : 2026-12-16
- Remplace en partie : [0031](0031-village-de-pecheurs.md) (l'aléa de la prise) ; retire aussi la variation des traits de l'enfant, présente depuis les premières versions du moteur

## Contexte

Après [0036](0036-sans-imprevu-des-comportements.md), Henri a demandé de chercher les autres imprévus qu'on pourrait retirer sans changer ce que le modèle montre : il veut un jeu le plus simple possible. Le moteur en gardait trois, chacun un paramètre de statut `hypothese` :

- **l'aléa de la pêche** (`catchNoise`, 0,15) : chaque prise variait d'environ ±15 % autour de sa valeur attendue ;
- **la variation à la naissance** (`inheritanceNoise`, 0,05) : la disposition et l'influençabilité d'un enfant s'écartaient un peu de celles de son parent ;
- **l'écart des durées de vie** (`lifeExpectancySd`, 8 ans).

Le reste du hasard est un mécanisme, pas un imprévu ajouté à une règle : les naissances, l'imitation, les mauvaises années, le choix de qui sanctionne, le chef.

[0033](0033-alea-par-cle.md) avait écarté « supprimer le hasard » comme solution technique au problème des tirages qui se décalent : les imprévus faisaient partie du modèle. Ici, la raison n'est pas technique : on retire ceux dont le modèle ne dépend pas, pour le simplifier.

## Options envisagées

Chaque imprévu a été mis à 0, seul puis les trois ensemble, sur toutes les vérifications (valeurs par défaut, 5 graines ; configuration du jeu, 20 graines) et sur les indicateurs du village mélangé et des profiteurs au grenier :

| Imprévu mis à 0 | Une vérification change d'état ? | Ce qui bouge |
|---|---|---|
| L'aléa de la pêche | non | invasion plus nette (marge 0,06 → 0,15) ; sanctions au grenier 0,05 → 0,04 ; village d'égoïstes 8 → 7 ; dans la configuration du jeu, passager clandestin 0,06 → 0,04 |
| La variation à la naissance | non | village d'égoïstes 8 → 6 ; le reste identique au centième |
| L'écart des durées de vie | non | l'invasion tombe à une marge de 0,00, juste au seuil ; la tragédie des communs 0,10 → 0,08 ; tout le monde mourrait au même âge |

Le village mélangé (croissance, morts de faim, chute, lac) reste presque identique dans les trois cas.

1. **Retirer les trois.** Écartée : sans écart des durées de vie, l'invasion ne tient plus qu'au seuil, et des générations qui meurent toutes au même âge feraient des vagues démographiques sans rapport avec ce qu'on veut montrer.
2. **Retirer l'aléa de la pêche et la variation à la naissance, garder l'écart des durées de vie.**
3. **Ne rien retirer.**

## Décision

L'option 2, choisie par Henri le 2026-12-16. Les paramètres `catchNoise` et `inheritanceNoise` disparaissent, avec leurs tirages. La prise vaut exactement la prise par unité d'effort fois l'effort : à effort et stock égaux, deux pêcheurs prennent autant. Un enfant reçoit les traits de son parent tels quels ; ils ne changent ensuite que par l'imitation. Les autres tirages gardent leur clé ([0033](0033-alea-par-cle.md)).

## Robustesse

`pnpm robustness --only sweep,game,lake`, avant et après, mêmes graines (la vie jouée n'est pas relancée). Avec les valeurs par défaut (104 variations, huit de moins puisque deux paramètres disparaissent), toutes les vérifications gardent leur état :

- **l'invasion devient nette** : marge 0,06 → 0,18, elle ne casse plus que sous 3 variations au lieu de 10 ;
- sanctions au grenier 0,05 → 0,04 (5 variations, inchangé) ; village d'égoïstes 8 → 6 ; le reste identique au centième.

Dans la configuration du jeu (127 variations) :

- **l'invasion tient désormais** (−0,05 → 0,01), mais de justesse : elle casse sous 33 variations ; elle tient aussi quel que soit le nombre de voisins observés (0,00 à 0,02) ;
- le passager clandestin perd de la marge (0,06 → 0,04, 6 variations au lieu de 5) ;
- la tragédie des communs, les sanctions de la surpêche et le village d'égoïstes cassent toujours, comme avant ; le reste est identique.

Le village mélangé (croissance, disparus, morts de faim, lac) est presque identique. Dans le tableau des profiteurs au grenier, les autres pêcheurs paient moins le dû sans sanctions (0,84 → 0,73 ; 0,82 → 0,67 dans la configuration du jeu) : les enfants des profiteurs, comptés parmi les autres, naissent maintenant profiteurs purs au lieu de s'en écarter un peu. C'est le même effet que l'invasion plus nette.

## Conséquences

- **C'est un changement de règle du moteur.** `rules.ts` (la pêche, les naissances, le hasard, le joueur), `params.ts` et `paramSpec.ts` changent dans le même commit. `ENGINE_VERSION` passe à 5 ; les vies de référence de [0034](0034-comparer-les-vies-d-une-graine.md) sont régénérées.
- **Les écarts entre villageois viennent de ce qu'ils font et de ce qu'ils sont.** Une prise différente ne vient plus que de l'effort, du stock et de la saison ; deux villageois diffèrent par leur disposition, leur influençabilité, leur réserve et leur famille. Dans la vie à pied, un lancer rapporte toujours la même chose dans les mêmes conditions.
- **La diversité des traits ne se renouvelle plus à la naissance.** Elle vient du village de départ, des nouveaux venus et de l'imitation. Avec les valeurs mesurées, cela ne change aucune vérification ; c'est à surveiller si l'on joue sur de très longues durées.
