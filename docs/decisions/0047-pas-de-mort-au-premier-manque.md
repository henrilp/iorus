# 0047. On ne meurt pas au premier manque : la tragédie des communs a besoin d'un délai

- Statut : Acceptée
- Date : 2026-12-21
- Complète : [0031](0031-village-de-pecheurs.md) (le village de pêcheurs), [0040](0040-ce-qu-un-foyer-peche.md) (ce qu'un foyer pêche)

## Contexte

On meurt de faim après `starvationSeasons` saisons de faim d'affilée (4, soit un an). Une saison compte comme une saison de faim, qu'il manque un dixième de poisson ou tout le repas. Henri l'a noté comme une faiblesse et a proposé plus simple : « manque = mort ». Une saison où il manque de quoi manger tue à la fin de cette saison, sans seuil.

La règle a été écrite et mesurée le 2026-12-21, avec des avertissements dans le jeu (famine annoncée au réveil, au grenier et au coucher), puis annulée.

## Options envisagées

1. **Manque = mort, seule.** La règle est plus simple à dire, et il y a un peu moins de morts de faim (22 par partie contre 23, sur 40 villages de la vie jouée). Mais elle casse un fait observé.
   - F1, la tragédie des communs : avec les valeurs par défaut, sa marge passe de +0,04 à −0,04, et elle casse sous 105 variations sur 112.
   - H5, « un village d'égoïstes est plus petit qu'un village généreux » : sa marge passe de +0,34 à −17,9 habitants.
   - La raison : sans délai, ceux qui manquent meurent dès la saison où ils manquent. La population suit donc le lac saison par saison, sans le dépasser. Sur 20 villages d'égoïstes, aucun ne s'éteint, et le lac ne descend jamais sous 20 %. Avec l'ancienne règle, 11 s'éteignent : les affamés pêchaient encore un an, le lac continuait de baisser, et le village mourait d'un bloc.
   - Le jeu montrerait un lac sauvé par la famine des plus mal lotis. C'est une morale cachée dans la mécanique ([0001](0001-fable-sans-etiquette-politique.md)).
2. **Manque = mort, avec une prise hyperstable.** La prise par effort suit (stock ÷ capacité)^β, avec β < 1 : elle baisse moins vite que le stock, comme observé sur de nombreuses pêcheries (Harley, Myers et Dunn, 2001).
   - À β = 0,5, F1 et H5 reviennent largement.
   - H8, « la surpêche appauvrit avant de tuer », casse dans toutes les configurations.
   - Le lac tombe à zéro d'un coup, et un lac à zéro ne repousse jamais. 19 villages d'égoïstes sur 20 meurent entre 10 et 30 ans, sans un seul affamé avant.
   - En configuration de jeu, presque tous les villages mélangés disparaissent en 150 ans.
   - De β = 0,6 à 0,8, il n'y a pas de juste milieu : les villages d'égoïstes s'effondrent moins souvent, mais toujours d'un bloc, et ceux qui survivent gardent un lac haut, donc F1 casse.
3. **Manque = mort, avec une pêche plus efficace** (`maxCatch` de 70 ou plus). F1 revient, mais H8 casse par le même mécanisme : 30 pêcheurs à fond vident le lac dès le départ.
4. **Manque = mort, avec des réserves qui se gardent** (`spoilage` plus bas). Les réserves remettent un délai. Mais il faut descendre à 3 % de perte par saison, contre 15 % aujourd'hui, ce qui contredit 0040 (le poisson séché se garde des mois). Et F1 tient encore à 0,05 près, et casse dès qu'on bouge un autre paramètre.
5. **Garder un an de faim** (règle actuelle).

## Décision

Option 5, choisie par Henri le 2026-12-21 : « ok on annule ».

Une tragédie des communs lente a besoin d'un délai entre manquer et mourir. Sans ce délai, il ne reste que deux issues :
- la population suit le lac, et il n'y a pas de tragédie ;
- le lac peut être vidé par le village du moment, et c'est l'effondrement total.

Ce qui manque n'est pas un comportement des villageois, c'est le délai. Les expériences sur les ressources communes (Ostrom, Gardner et Walker, 1994) le confirment : on y surexploite sans communication, et c'est ce que fait déjà l'effort des égoïstes.

## Conséquences

- La faiblesse notée reste : un petit manque compte autant qu'une famine complète. Toute autre règle de mort de faim devra garder un délai, et être mesurée sur F1, H5 et H8.
- Puisque la faim dure, elle doit se voir dans le jeu : qui a faim doit le dire et le montrer. Demande d'Henri du même jour.
- Le code de la règle annulée n'est pas gardé dans le dépôt.
