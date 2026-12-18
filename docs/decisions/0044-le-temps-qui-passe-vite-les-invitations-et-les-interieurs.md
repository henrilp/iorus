# 0044. Le temps passe vite, on choisit ses journées ; des intérieurs où l'on entre ; enterrer d'abord

- Statut : Proposée
- Date : 2026-12-18
- Remplace en partie : [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) (la journée vécue tous les trois ans), [0041](0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md) (quels enterrements se vivent, et comment ils finissent)

## Contexte

Henri, après avoir joué la vie guidée le 2026-12-18 :

- au bout de quelques saisons, les gestes de pêche deviennent une corvée ; on ne comprend pas pourquoi le temps cesse de passer vite. Il propose de laisser le temps passer vite, de pouvoir à tout moment vivre le vrai temps ou repasser en rapide, d'être averti des événements avec une proposition d'y aller, et de vivre obligatoirement certains d'entre eux : les premières années, le passage à chef, les décès ;
- à 15 ans, « Changer ma ligne de conduite » apparaît avant qu'on ait rien fait : la ligne devrait s'apprendre de ce qu'on fait ;
- on veut entrer dans les bâtiments et s'y déplacer : le lit pour dormir, la porte pour sortir, les autres maisons, les cabanes ; voir les pêcheurs venir au comptoir du grenier ; voir les villageois rentrer chez eux, fenêtre allumée ;
- il veut vivre l'enterrement de son père avant de devenir chef, avec tout le village ; la carte de l'enterrement ne devait pas l'empêcher de parler aux présents, ni les faire partir en la fermant ; le cimetière ne doit plus être fermé, car la place peut manquer.

Rien de tout cela ne touche le moteur : ce sont le rythme de la vie à pied, ses gestes et ce qu'elle montre.

## Options envisagées

Le rythme :

1. **Garder la journée imposée tous les trois ans** (fiche 0039), en ajoutant un bouton « rapide ». Le temps continuerait de ralentir sans que le joueur l'ait choisi, et c'est ce qu'Henri ne comprenait pas.
2. **Le temps passe vite ; seules quelques journées s'imposent ; le reste est une invitation.** Le joueur choisit quand il descend vivre une journée, et peut toujours la laisser passer.

La pêche répétée :

1. **Tout automatiser par la ligne de conduite.** C'est déjà ce que fait une saison rapide.
2. **Un bouton « Pêcher comme d'habitude »** à la cabane, qui fait les lancers de sa ligne d'un coup, et « Laisser passer » pour le reste de la journée.

La ligne de conduite avant le premier geste :

1. **La laisser modifiable dès 15 ans.** C'est ce qui troublait Henri.
2. **Elle s'apprend des gestes** (les gestes la fixaient déjà) ; tant que le joueur n'a rien fait de ses mains, il fait comme ses voisins, et le rendez-vous le dit au lieu de proposer de la changer.

Les nouvelles de la saison où l'on enterre son parent chef :

1. **Les montrer avant l'enterrement**, comme avant : on devenait chef avant d'avoir enterré son père.
2. **Les retenir jusqu'à la fin de l'enterrement.** Pour qu'une vie se refasse à l'identique (fiche 0034), la fin de l'enterrement devient un geste.

## Décision

**Le temps passe vite par défaut.** Une journée se vit à pied, obligatoirement :

- dans l'enfance, aux journées des 6, 10 et 14 ans ;
- les deux premières saisons d'adulte ;
- la première saison de chef ;
- aux enterrements de la famille et du chef, et, dans l'enfance, à ceux des voisins de maison et des morts de faim (au plus une fois tous les quatre saisons, comme avant).

Le reste est une **invitation** : l'enterrement d'un voisin ou d'un mort de faim, une fois adulte, et une journée au village tous les trois ans, au printemps. L'invitation retient le temps quelques secondes (`LIFE_PACING.invitationMs`), puis s'efface ; « Y aller » vit la journée à pied (le geste `walk`, qui ouvre la journée au cimetière s'il s'agit d'un enterrement). « Vivre cette journée » reste possible à tout moment.

**« Laisser passer »** (le geste `fast`) rend la saison vécue au temps rapide : la ligne de conduite fait ce que le joueur n'a pas fait. Il est possible dans une journée choisie. Dans une journée obligatoire, il ne l'est qu'une fois son but atteint : pêché et porté pour un adulte, le soir pour un enfant. Il ne l'est jamais pendant qu'un enterrement attend. Quand le temps ralentit de lui-même, un bandeau dit pourquoi.

**La ligne de conduite s'apprend des gestes.** Ce que le joueur pêche et porte de ses mains devient sa ligne, et un bandeau la lui redit (« Ta façon de faire, désormais »). Le rendez-vous ne propose de la changer qu'une fois apprise. « Pêcher comme d'habitude » fait d'un coup les lancers de sa ligne.

**Les intérieurs.** On entre :

- dans sa maison et dans celles des autres, habitées ou vides : la réserve sur la claie, ceux qui sont rentrés, le lit chez soi ;
- au grenier, où les pêcheurs viennent au comptoir à leur tour ;
- dans sa cabane et dans celles des autres, où l'on voit le matériel, l'ouverture sur le lac et le pêcheur s'il y est.

On s'y déplace d'un clic sur le sol. Un clic sur un objet ou une personne y mène, puis s'en sert ou lui parle. Tout s'éclaire au survol. Dormir avant le soir, ou sans avoir pêché quand il le faut, se confirme. Dans une maison, au grenier ou dans la cabane d'un autre, le temps passe, et la fenêtre suit le ciel. Au village :

- ceux qui sont rentrés chez eux ne se voient plus, et leur fenêtre s'allume ;
- une ligne ne sort d'une cabane que si l'on y pêche ;
- un drapeau vert marque la maison du joueur, un drapeau or celle du chef.

**Enterrer d'abord.** Les cartes de la saison d'un enterrement vécu (devenir chef, un rendez-vous) attendent sa fin, qui est un geste (`funeral`). À l'enterrement du chef, tout le village vient. La carte de l'enterrement ne retient plus le joueur : il marche parmi les présents et leur parle, et ils restent tant qu'il est au cimetière ; l'enterrement finit quand il en part, ou par « Se recueillir, puis partir ».

**Le cimetière** a une clôture et une seule entrée du côté du village, et une clôture sur ses côtés, qu'on ne traverse pas. Vers la forêt, il est ouvert : quand la partie close est pleine, cinq rangées de plus s'y ajoutent, avant le tas de pierres commun.

## Conséquences

- La vie à pied change de version (8) : une vie gardée d'une version antérieure ne se reprend plus.
- Une vie dure moins longtemps si l'on n'accepte aucune invitation. Mesure sur 40 graines, au rythme ×1 :
  - en refusant toutes les invitations : 14 minutes en médiane (de 10 à 18), environ 9 journées vécues ;
  - en les acceptant toutes : 30 minutes en médiane (de 14 à 43), environ 24 journées vécues.

  Le test « une vie médiane dure environ une demi-heure » joue désormais un joueur qui accepte les invitations ; ses seuils n'ont pas bougé.
- Le joueur peut passer une vie presque entière en spectateur. Les journées obligatoires, les invitations et les rendez-vous l'en empêchent en partie ; à surveiller en jouant.
- Les intérieurs montrent ce que le moteur sait déjà (réserves, dépôts, qui pêche) : rien n'y est inventé. Le comptoir du grenier montre le dépôt de chacun, comme les chiffres qui flottaient déjà au-dessus des pêcheurs au grenier.
