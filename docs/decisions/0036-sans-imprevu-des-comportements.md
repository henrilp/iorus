# 0036. Sans imprévu des comportements : deux villageois aux mêmes traits et aux mêmes croyances font pareil

- Statut : Acceptée
- Date : 2026-12-16
- Remplace en partie : [0035](0035-un-du-fixe-par-foyer.md) (l'imprévu dans l'envie de donner) et [0031](0031-village-de-pecheurs.md) (l'imprévu dans la modération au lac)

## Contexte

Un paramètre, la « part d'imprévisibilité » (`behaviorNoise`, 0,04, statut `hypothese`), ajoutait à chaque saison un petit tirage au hasard à deux choix de chaque villageois : sa modération au lac et son envie de donner au grenier. Sa justification : « personne ne se comporte comme une machine ».

En redéfinissant l'indicateur « sans verser » de la robustesse, on a mesuré ce que vivent les profiteurs (disposition nulle, insensibles aux autres) du village de test. Sans aucune sanction, ils payaient la moitié du dû. La cause est la règle de paiement de 0035 : ce qu'on paie de soi-même vaut l'envie fois ce qui reste une fois les repas assurés, réserve comprise, divisé par le dû. L'envie d'un profiteur vaut 0, mais l'imprévu la rend parfois un peu positive (0,02, par exemple). Un profiteur ne donnant jamais rien, sa réserve compte des centaines de poissons, et 0,02 × 400 ÷ 1 suffit à payer tout le dû. La règle faisait payer les égoïstes riches par hasard.

Henri veut un jeu le plus simple possible.

## Options envisagées

1. **Ajouter l'imprévu à ce qu'on paie et à ce qu'on donne, plus à l'envie.** Mesuré : les profiteurs ne paient plus que 7 % du dû sans sanctions. Mais la règle reste aussi compliquée, et deux hypothèses perdent de la marge (sanctions au grenier 0,08 → 0,04, invasion 0,07 → 0,03).
2. **Ne compter dans ce qu'on peut payer qu'une saison de repas de réserve.** Écartée sans mesure : un égoïste riche garderait au moins sa prise de la saison, et l'imprévu y suffirait encore souvent.
3. **Supprimer l'imprévu des comportements.** Un paramètre de moins, une formule plus courte au lac et au grenier.

## Décision

L'option 3, choisie par Henri le 2026-12-16. La modération au lac et l'envie de donner ne dépendent plus que de la disposition, de l'influençabilité, de ce qu'on croit des autres et de la peur. Le paramètre `behaviorNoise` disparaît, ainsi que ses deux tirages (modération et envie). Les autres tirages gardent leur clé (fiche 0033) : la pêche, les naissances, les durées de vie, l'imitation, les sanctions et le chef tirent exactement comme avant.

Deux villageois aux mêmes traits et aux mêmes croyances font donc exactement la même chose. Ils restent rarement pareils : leur disposition, leur influençabilité, leur réserve, leur famille et leur pêche diffèrent.

## Mesures (2026-12-16)

Mesuré avant le changement, en mettant `behaviorNoise` à 0 (le résultat est le même que sans le paramètre).

**Les profiteurs au grenier** (nouvel indicateur de la robustesse, village de 30 à 15 % de profiteurs, 150 ans, 5 graines, adultes sans enfant à charge) :

| Réglage | Secours en hiver, profiteurs | Les autres | Dû payé par les profiteurs, avec l'imprévu | Sans | Les autres, sans |
|---|---|---|---|---|---|
| Valeurs par défaut | 0 % | 11 % | 49 % | 4 % | 84 % |
| Avec sanctions au grenier | 0 % | 11 % | 94 % | 95 % | 89 % |

Le profiteur passe tous ses hivers sur sa propre réserve, et ce sont les autres qui ont recours au grenier : c'est l'ancienne cible 3 de 0031. Sans l'imprévu, il ne paie le dû que si on l'y oblige. Les 4 % qui restent viennent de l'imitation, qui fait remonter peu à peu la disposition des profiteurs de départ.

**Le village mélangé** est presque identique : croissance 2,23 au lieu de 2,22, 44 morts de faim par partie dans les deux cas.

**Les vérifications** gardent toutes leur état, avec les valeurs par défaut comme dans la configuration du jeu. Trois marges baissent un peu avec les valeurs par défaut : sanctions au grenier 0,08 → 0,05, invasion 0,07 → 0,06, village d'égoïstes 11 → 8. Toutes les autres sont identiques au centième.

**Robustesse** (`pnpm robustness --only sweep,game,lake`, avant et après, mêmes graines ; la vie jouée n'est pas relancée) : toutes les vérifications gardent leur état avec les valeurs par défaut (112 variations, quatre de moins puisque le paramètre disparaît) comme dans la configuration du jeu (135 variations). Avec les valeurs par défaut, les sanctions au grenier passent de 0,08 à 0,05 de marge et cassent sous 5 variations au lieu de 4 ; l'invasion passe de 0,07 à 0,06, toujours sous 10 variations ; le village d'égoïstes de 11 à 8. Le passager clandestin gagne un peu (0,12 → 0,13). Dans la configuration du jeu, le village d'égoïstes, qui cassait déjà, s'éloigne moins du seuil (−9,53 → −6,95) ; le reste est identique.

## Conséquences

- **C'est un changement de règle du moteur.** `rules.ts` (la pêche, le dépôt), `params.ts` et `paramSpec.ts` changent dans le même commit. `ENGINE_VERSION` passe à 4 ; les vies de référence de [0034](0034-comparer-les-vies-d-une-graine.md) sont régénérées, et les vies enregistrées avec la version 3 ne se rejouent plus, ce que 0034 prévoit.
- **On perd une part de surprise.** Le hasard reste dans la pêche, les naissances, la durée de vie, l'imitation, les mauvaises années et les sanctions ; les comportements, eux, se lisent directement à partir des traits et des croyances. Les vérifications montrent que le modèle n'en dépendait presque pas.
- **L'indicateur « sans verser » de la robustesse est remplacé** par « les profiteurs au grenier », mesuré par profil et non par geste : dans un village mélangé, celui qui paie moins que le dû est surtout celui qui a peu de marge (trois définitions par geste ont été essayées le 2026-12-16 ; toutes comptaient surtout des villageois pauvres, ou étaient circulaires).
