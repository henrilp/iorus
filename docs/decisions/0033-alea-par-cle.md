# 0033. Un aléa par clé : chaque tirage ne dépend que de la graine et de ce qu'il tire, pour qui et quand

- Statut : Acceptée
- Date : 2026-12-13

## Contexte

La fiche [0032](0032-une-vie-enfant-du-chef.md) veut qu'on puisse rejouer une graine pour chercher de meilleurs choix, et que la fin compare une vie aux précédentes sur la même graine. Le moteur est déterministe ([0002](0002-moteur-pur-deterministe.md)) : même graine, mêmes réglages et même journal donnent la même partie. Mais il tirait tout son hasard dans un seul flux (`src/sim/rng.ts`). Le nombre de tirages d'une saison dépend de qui est vivant, de qui a un surplus, de qui peut être sanctionné. Dès qu'un choix du joueur changeait une seule de ces choses, tout le hasard qui suivait était rebattu : les prises, les naissances, les durées de vie, le chef tiré, et jusqu'aux mauvaises années.

Rejouer une graine ne comparait donc presque rien : la météo changeait parce que le joueur avait porté un poisson de plus au grenier. 0020 le notait déjà (« le reste diverge par hasard et doit être présenté comme tel »). [0030](0030-une-vie-a-pied.md) et [0031](0031-village-de-pecheurs.md) s'en protégeaient pour une seule saison, en veillant à ce que le nombre et l'ordre des tirages ne dépendent pas du joueur dans la saison prévue.

## Options envisagées

1. **Garder un seul flux.** Rien à changer, mais la comparaison entre deux vies reste vide au-delà de quelques saisons.
2. **Un flux par sorte de tirage** (un pour les prises, un pour les naissances, etc.). Les mauvaises années ne bougeraient plus, mais le reste dépendrait encore du nombre de villageois tirés avant soi dans le même flux.
3. **Une clé par tirage.** Chaque tirage vient d'un générateur dérivé de la graine et d'une clé : ce qu'on tire, pour quel villageois, à quelle saison. La clé d'un villageois vient de sa place au départ, de son rang parmi les enfants de son parent, ou de son arrivée, et non de son identifiant, qui dépend de l'ordre des naissances.
4. **Supprimer le hasard.** Les erreurs des villageois et l'aléa des prises font partie du modèle (`behaviorNoise`, `catchNoise`) ; les retirer changerait le modèle pour une raison d'outillage.

## Décision

Option 3.

- `Rng.at(...clé)` donne un générateur qui ne dépend que de la graine et de la clé (empreinte MurmurHash3 de 32 bits, puis mulberry32 comme avant).
- Chaque tirage du moteur a sa clé : la mauvaise année (saison), la modération, l'aléa de la prise et la part versée (villageois, saison), l'envie de sanctionner (domaine, villageois, saison), le sanctionneur tiré (domaine, cible, saison, tour), la naissance (parent, saison), l'imitation et le modèle imité (villageois, saison), le choix d'un chef (saison), l'arrivée de nouveaux venus (saison) et chacun d'eux (saison, rang), la durée de vie et les traits hérités (villageois).
- Chaque villageois porte sa clé (`rngKey`) et le nombre d'enfants qu'il a eus (`childrenBorn`). La clé d'un enfant vient de celle de son parent et de son rang : le troisième enfant d'un même parent a la même clé dans deux parties, même si d'autres naissances ont eu lieu entre-temps ailleurs.
- Le village de départ, qui ne dépend d'aucun choix, se tire en une seule suite, comme avant.
- Le registre le dit dans une règle nouvelle, « Le hasard » (`src/sim/rules.ts`), au lancement.

## Conséquences

- **Ce qui devient comparable.** Deux vies sur la même graine gardent les mêmes mauvaises années, et qui existe dans les deux parties y a la même durée de vie et les mêmes tirages ; seules les conséquences des choix diffèrent. Un test le vérifie (`src/sim/__tests__/life.test.ts`) : deux joueurs aux conduites opposées, 60 ans, des villages qui ont divergé, les mêmes saisons de mauvaise année et les mêmes durées de vie pour tous ceux qui existent dans les deux.
- **Ce qui ne l'est pas.** Les choix d'un villageois dépendent encore de ce qu'il voit : si le joueur change la conduite de ses voisins, leurs parts et leurs prises changent. C'est voulu : c'est l'effet du choix. Un enfant qui ne naît que dans l'une des deux parties n'a pas d'équivalent dans l'autre.
- **Toutes les parties changent.** Pour une même graine, les nombres ne sont plus ceux d'avant ; la loi des tirages est la même. Les faits stylisés et les hypothèses ont été revérifiés (plus bas).
- **Deux tests cherchaient une graine où un événement arrive**, et ne la trouvaient plus : le joueur nommé chef (environ une graine sur 25, avant comme après : 11 sur 300 dans les deux cas), cherché désormais sur 200 graines au lieu de 60 ; une mauvaise année racontée, que le test ne reconnaissait que dans le bilan d'une saison et non entre deux chapitres. Les deux tests vérifient la même chose qu'avant.
- **Un défaut de la vie à pied, révélé par une nouvelle graine, est corrigé.** La prévision de la saison (0030) ne lisait que les villageois encore vivants après la saison calculée : quelqu'un qui pêchait, déposait, puis mourait de vieillesse à la fin de la saison manquait au grenier montré. Elle lit maintenant la liste d'avant la saison.
- **Le coût** : un petit générateur créé à chaque tirage. Le balayage des valeurs par défaut de l'outil de robustesse (5 graines) passe de 56 à 60 secondes.
- Changer les nombres qui distinguent les sortes de tirage (`DRAW` dans `src/sim/engine.ts`) change toutes les parties : ils ne doivent bouger qu'avec une fiche.

## Robustesse avant et après

`pnpm robustness`, sur une copie du dépôt avant le changement et sur le moteur nouveau.

**Avec les valeurs par défaut du moteur (5 graines)**, toutes les vérifications tiennent, avant comme après. Les marges bougent, puisque les graines tirent d'autres nombres : F1 passe de 0,03 à 0,10, F2 de 0,00 à 0,02, H5 de 22 à 15, H9 de 1,03 à 0,85. Le nombre de variations sous lesquelles chacune casse reste du même ordre (F1 : 38 puis 36 sur 115 ; H4 : 20 puis 6).

**Avec la configuration du jeu**, sur 20 graines puis sur 100 :

| Vérification | Avant, 20 graines | Après, 20 graines | Avant, 100 graines | Après, 100 graines |
|---|---|---|---|---|
| F1 | **−0,08** | **−0,17** | **−0,10** | **−0,12** |
| F2 | **−0,02** | **−0,03** | **−0,02** | **−0,03** |
| H1 | **−0,10** | **−0,06** | **−0,06** | **−0,02** |
| H2 | **−0,02** | **−0,02** | **−0,02** | **−0,03** |
| H4 | 0,00 | **−0,01** | 0,01 | 0,01 |
| H5 | 2,72 | **−20,70** | **−2,30** | **−2,54** |

H3 et H6 à H9 tiennent partout. Sur 20 graines, H5 semble basculer avec le changement ; sur 100, l'ancien et le nouveau moteur donnent le même résultat à quelques centièmes près, et H5 casse dans les deux. La bascule venait des graines, pas du changement. Deux conséquences :

- le changement ne modifie pas ce que le modèle produit, seulement quels nombres tire une graine donnée ;
- même 20 graines ne suffisent pas pour H5 et H4 dans la configuration du jeu : H5 compare la population de deux villages aux années 90 à 100, qui varie beaucoup d'une graine à l'autre. Ce que la configuration du jeu fait à H5 reste à trancher avec [0029](0029-configuration-du-jeu.md) ; aucun seuil n'a été changé.
