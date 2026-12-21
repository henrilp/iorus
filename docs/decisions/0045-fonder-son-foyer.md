# 0045. Fonder son foyer : à la naissance d'un enfant, on s'installe chez soi

- Statut : Acceptée
- Date : 2026-12-18
- Complète : [0023](0023-voisinage-en-option.md) (le voisinage le long de la rive)

## Contexte

Henri, le 2026-12-18 : « dès qu'on a un enfant, on devrait habiter dans sa propre maison. Sinon, il n'y a pas de mécanisme de construction de maison ? Par défaut on réutilise une maison morte. »

Jusqu'ici, un enfant vivait toute sa vie dans la maison de son parent. Les maisons ne s'ajoutaient qu'aux nouveaux venus, aux deux bouts de la rive. Une lignée s'entassait donc dans une maison, pendant que les maisons des morts restaient vides.

Ce n'est pas un détail d'affichage : avec le voisinage (`observedNeighbors`, fiche 0023), chacun observe ses voisins le long de la rive, dans l'ordre des maisons. Changer de maison change qui l'on observe et qui vous observe. Le voisinage est désactivé dans le moteur par défaut (tout le monde observe tout le monde) mais activé dans la configuration du jeu (deux voisins, fiche 0029).

## Options envisagées

1. **Ne déménager qu'à l'écran.** Simple, et le moteur ne change pas. Écartée : les voisins montrés ne seraient plus ceux du modèle, ce qui casse la transparence du moteur (fiche 0003).
2. **Déménager à la majorité.** Chaque jeune adulte quitterait la maison de son parent. Henri a lié le départ à l'enfant ; partir à la majorité viderait aussi les maisons plus vite.
3. **Déménager à la naissance d'un enfant, quand on vit encore avec un autre adulte**, dans la maison vide la plus proche, sinon dans une maison neuve au bout de la rive.

## Décision

L'option 3. À la naissance d'un enfant, le parent s'installe chez lui s'il partage sa maison avec un autre adulte que ses propres enfants, le plus souvent son propre parent, un frère ou une sœur. Il part avec ses enfants qui ne sont pas encore adultes, et le nouveau-né naît dans sa nouvelle maison. Où il va :

- dans la maison vide la plus proche de la sienne le long de la rive (à égalité, celle du côté des maisons plus petites) ;
- s'il n'y en a pas, dans une maison qu'il bâtit au bout de la rive le plus proche (à égalité, à droite), comme le font les nouveaux venus.

Le déménagement ne demande aucun tirage : il ne dépend que des maisons occupées. Aucun paramètre n'est ajouté.

Le jeu le dit au joueur quand c'est lui qui fonde son foyer, ou quand il suit son parent. Une maison vide dit pourquoi elle l'est, et qui s'y installera.

## Conséquences

- Moteur 8 : une partie d'une version antérieure ne se rejoue plus à l'identique.
- Avec les réglages par défaut du moteur, le voisinage étant désactivé, les maisons ne changent aucun résultat : les faits stylisés vérifiés par Vitest tiennent tels quels.
- Avec la configuration du jeu, sur 40 graines et 60 ans, un village voit en moyenne 11 foyers se fonder : 5,5 dans une maison vide, 5,3 dans une maison neuve. La rive compte au plus 22 maisons, pour 12 au départ.
- Un parent et son enfant qui a fondé son foyer ne sont plus forcément voisins : avec deux voisins observés, on peut regarder moins sa famille et plus d'autres foyers. Non mesuré ; les marges ci-dessous n'en montrent pas d'effet.

## Robustesse avant et après

`pnpm robustness` avant et après le changement :

- **Verdicts.** Aucun ne change, ni avec les valeurs par défaut, ni avec la configuration du jeu, ni avec celle de la vie jouée. Ce qui cassait déjà avec la configuration du jeu (F1, F2, H5 ; H2 avec la vie jouée, fiches 0029 et 0040) casse de la même façon.
- **Marges.** Elles bougent à peine. Avec la configuration du jeu, H4 (l'invasion des profiteurs) passe de 0,20 à 0,18 ; avec la vie jouée, H9 (le village peut grandir) de 0,82 à 0,83. Le tableau du voisinage est identique, sauf H4 à deux voisins (0,20 → 0,18).
- **Indicateurs sans seuil** (configuration du jeu, chef compris, 5 graines par case). Quelques cases bougent dans les deux sens, par exemple lac 200 et natalité 0,04 : villages disparus 2/5 → 1/5, morts de faim par partie 42,6 → 32,2. Sur 5 graines, c'est du même ordre que le bruit entre graines : rien n'indique un effet de fond.
