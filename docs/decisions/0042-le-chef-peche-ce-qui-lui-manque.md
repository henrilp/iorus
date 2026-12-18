# 0042. Le chef pêche ce que le grenier ne lui donne pas, et une saison vécue sans pêcher ne rapporte rien

- Statut : Acceptée
- Date : 2026-12-18
- Remplace en partie : [0031](0031-village-de-pecheurs.md) et [0040](0040-ce-qu-un-foyer-peche.md) (le chef ne pêche jamais, que le grenier nourrit ; le chef peut mourir de faim sans autre règle) et [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) (dans une journée vécue, la ligne de conduite pêche pour le joueur qui ne va pas à sa cabane)

## Contexte

Henri, le 2026-12-18, en préparant la fiche [0041](0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md) : « un chef avec un grenier vide doit aller pêcher, c'est plus réaliste ». Le 2026-12-16, il avait gardé la règle de 0031 (le chef ne pêche pas, le grenier le nourrit en premier, et il peut mourir de faim) ; avec la perte du poisson de 0040, le joueur devenu chef mourait de faim dans 19 vies sur 40.

En discutant le geste du chef joueur, une seconde question est venue : dans une journée vécue, un joueur qui ne va pas à sa cabane pêchait quand même, par sa ligne de conduite. Henri l'a jugé irréaliste ; il a demandé qu'on ne lui demande de confirmer le sommeil sans avoir pêché que si c'est nécessaire, c'est-à-dire si le grenier (pour le chef) et sa réserve ne couvrent pas ses repas.

## Options envisagées

Pour le chef :

1. **Garder 0031** : le chef ne pêche jamais. Écartée par Henri.
2. **Le chef pêche comme un adulte** (prise visée, modération, excès) et ne verse rien. Il deviendrait un pêcheur de plus, avec un dilemme qui n'est pas le sien.
3. **Le chef pêche ce qui manque** : les repas de son foyer que ni le grenier, tel qu'il est au début de la saison, ni sa réserve ne couvrent. Rien quand le grenier suffit, jamais d'excès, ni dû ni don.

Pour la journée vécue :

1. **Garder 0039** : la ligne de conduite pêche toujours pour le joueur qui ne va pas à sa cabane.
2. **Dans une saison vécue à pied, ne pas aller pêcher, c'est ne rien pêcher**, adulte ou chef (le chef seulement s'il devait pêcher). Les saisons qui passent sans être vécues, la ligne de conduite pêche toujours pour lui.

## Décision

L'option 3 pour le chef, l'option 2 pour la journée vécue, acceptées par Henri le 2026-12-18.

- **Le chef** : prise visée = max(0, repas du foyer − grenier au début de la saison − réserve) ; l'effort est celui qu'il faut pour cette prise au niveau du lac, au plus 1, comme pour les autres (Schaefer). Il pêche avec les autres et entre dans le garde-fou du stock. Il ne verse rien, et n'est pas de ceux qui s'observent pour former leurs croyances. Le grenier le nourrit toujours en premier, de ce qu'il a.
- **Le joueur qui ne va pas pêcher** : une décision `skipFishing`, inscrite au journal à la fin d'une saison vécue à pied quand le joueur adulte n'a pas pêché (ou, chef, quand il devait pêcher et ne l'a pas fait) ; le moteur lui donne un effort nul pour cette saison seulement. Ce n'est pas un geste de plus : la fin de la saison est déjà inscrite, et la décision s'en déduit ; une vie se refait toujours au bit près.
- **Dans le jeu** : le chef joueur qui doit pêcher voit le chemin rouge le mener à sa cabane ; il y pêche ce qui manque, sans lancers à choisir. Avant de dormir sans avoir pêché, une confirmation, seulement si sa réserve (et le grenier, pour le chef) ne couvre pas ses repas de la saison.

`rules.ts` (la pêche, le chef, le joueur) est mis à jour ; aucun paramètre nouveau ; `ENGINE_VERSION` passe à 7.

## Mesures (2026-12-18)

`pnpm robustness` avant et après : **toutes les vérifications sont identiques**, avec les valeurs par défaut, la configuration du jeu et celle de la vie jouée. Elles tournent sans chef (`GAME_CHECK_PARAMS`, `LIFE_CHECK_PARAMS`) ; la règle de la journée vécue ne touche que le joueur. Seul l'indicateur sans seuil « configuration du jeu, chef compris » bouge, dans les deux sens selon la taille du lac et la natalité, sur 5 graines : villages disparus 26 parties sur 45 avant, 29 après ; morts de faim par partie à peu près les mêmes (62,6 en moyenne avant, 61,2 après).

Dans la configuration de la vie jouée, 40 graines, 60 ans, ligne de conduite « comme mes voisins » (sans journées vécues) :

| | Avant | Après |
|---|---|---|
| Chefs morts de faim | 53 | 17 |
| Le joueur, chef, mort de faim | 25 vies sur 40 | 17 vies sur 40 |
| Morts de faim au total | 973 | 1 039 |
| Villages éteints au bout de 60 ans | 16 | 18 |

Un chef qui pêche meurt bien moins de faim, mais il prend au lac ce que le grenier ne lui donnait pas, et un chef qui vit plus longtemps reste servi le premier : les morts de faim du village augmentent un peu. Ce sont des hypothèses non sourcées (la règle du chef comme celle de 0031) ; aucun fait vérifié n'en dépend.

La graine de la première vie guidée (579) garde son enfance : Tabesa, 8 ans, meurt toujours de faim quand le joueur a 9 ans, le grenier vide ; son parent, chef, doit désormais aller pêcher 2,1 poissons cette saison-là.

## Conséquences

- Le chef n'est plus un simple mangeur du grenier : on peut le voir pêcher, et l'enterrement d'un mort de faim le dit.
- Une journée vécue engage le joueur : il peut perdre une saison de poisson en flânant. Il est prévenu par le chemin rouge et avant de dormir.
- `WALK_VERSION` 6 (avec 0041) et `ENGINE_VERSION` 7 : les vies enregistrées avant ne se rejouent plus ; les vies de référence sont régénérées.
- Les textes du jeu et du prototype en texte qui disaient « le chef ne pêche pas » sont réécrits.
