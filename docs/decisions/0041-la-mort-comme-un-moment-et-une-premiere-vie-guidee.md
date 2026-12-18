# 0041. La mort comme un moment : un cimetière, des enterrements vécus, un chemin qui guide, et une première vie guidée

- Statut : Acceptée, en partie remplacée par [0044](0044-le-temps-qui-passe-vite-les-invitations-et-les-interieurs.md) (quels enterrements se vivent, et comment ils finissent)
- Date : 2026-12-18
- Complète : [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) (quand on vit une journée)

## Contexte

Henri, le 2026-12-18 : le jeu doit donner envie de jouer, être plus beau et plus ergonomique, avec une sorte de tutoriel, tout en restant « try-hardable » (même graine, même partie, des vies qui se comparent). Il demande :

- de partir d'une graine où quelqu'un meurt de faim avant que le joueur soit chef, pour comprendre le dû, le secours, et voir que certains gardent de grosses réserves pendant qu'un autre meurt ; voire que certains ne paient pas le dû ;
- que la mort soit un moment à part entière : un enterrement, au cimetière, avec la famille et les deux voisins du mort, et le chef ;
- un chemin rouge fléché qui mène le joueur là où il doit aller (cimetière, grenier, chez lui pour dormir), pendant le tutoriel et les événements.

Mesuré dans le moteur avant de proposer (configuration de la vie, village mêlé, ligne de conduite « comme mes voisins ») :

- **Les quinze premières années ne dépendent pas du joueur** : enfant, il n'a aucun geste qui touche le moteur. Une graine choisie donne donc la même enfance à tout le monde, ce qui permet un tutoriel écrit sur des événements connus, sans rien truquer.
- **Une graine sur trente environ** (11 sur 300) a un mort de faim avant les 15 ans du joueur, presque toujours un enfant. À chaque fois, le grenier est vide, et la moitié des adultes ou plus gardent plus de 20 poissons. La cause est dans le modèle : un dû de 1 poisson par foyer rapporte une dizaine de poissons par saison, et le grenier nourrit d'abord le foyer du chef (11 à 14 poissons). Le secours ne peut presque rien.
- **Ne pas payer le dû est rare dans l'enfance** : un dû de 1 est presque toujours payé (limite déjà notée dans [0035](0035-un-du-fixe-par-foyer.md)). Parmi les 20 graines sur 3 000 qui ont une mort de faim entre 6 et 11 ans et une vie de joueur assez longue, 6 ont un foyer qui a payé moins que le dû alors qu'il pouvait, et dans celles qu'on a regardées de près c'est 0,9 au lieu de 1.
- **Les morts sont nombreuses** : 27 par vie en moyenne, dont 14 de faim, souvent en masse quand le village s'effondre vers les 25 à 30 ans du joueur. On ne peut pas vivre à pied chaque enterrement.

La graine 579 (village mêlé) raconte exactement ce que demande Henri. Le joueur, Berimi, naît enfant de Tanobe, le chef, dans la maison 9 :

| Saison | Âge du joueur | Ce qui arrive |
|---|---|---|
| 17 | 4 ans | Betadu, 44 ans, meurt de vieillesse (maison 8, à côté) ; sa fille Tabesa, 4 ans, reste seule |
| 24 | 6 ans | Première journée vécue (la pêche) |
| 26 | 6 ans | Rilimi, 56 ans, meurt de vieillesse (maison 10, l'autre voisin) |
| 31, 32 | 7 et 8 ans | Samisa et Nolori meurent de vieillesse (plus loin sur la rive) |
| 37 | 9 ans | **Tabesa, 8 ans, meurt de faim.** Le grenier a d'abord nourri le foyer du chef, celui du joueur (14 poissons), puis donné 0,9 poisson à Tabesa, à qui il en manquait 3. Katari garde 47 poissons, Mamama 41, Vesasa 39. |
| 40 | 10 ans | Journée du grenier |

Le joueur vit ensuite jusqu'à 57 ans ; Tanobe meurt à 34 ans du joueur. Les deux refus de payer de cette graine (Livelo et Mamilo, 0,9 sur 1, saisons 11 et 13) sont trop faibles pour servir : le tutoriel ne s'appuiera pas dessus.

## Options envisagées

Quels enterrements vivre à pied :

1. **Tous.** Écartée : 27 morts par vie, des dizaines dans une famine ; la vie durerait des heures et l'enterrement perdrait son poids.
2. **Seulement ceux de la famille.** Trop rare (1,7 par vie) : le joueur ne verrait presque jamais mourir quelqu'un de faim.
3. **La famille, les deux maisons voisines, et les morts de faim, au plus un enterrement par an hors famille.** Les morts d'une même saison sont enterrés ensemble. Les autres morts ont leur tombe et un bandeau, sans journée vécue.

Où placer l'enterrement dans la journée :

1. **Pendant la journée**, entre la pêche et le grenier. Écartée : il faudrait comprimer la pêche et les passages au grenier, et le joueur pourrait arriver après la fin.
2. **À l'aube, le temps arrêté jusqu'à l'arrivée du joueur.** Les proches attendent au cimetière, les autres chez eux ; à l'arrivée du joueur, la cérémonie ; puis un fondu, chacun rentre, et la journée commence. On peut passer l'enterrement d'un bouton.

Le tutoriel :

1. **Un mode à part, avec des événements écrits à la main.** Écartée : il divergerait du jeu au premier changement du moteur.
2. **Un guide posé sur une vie normale**, déclenché par l'état de la partie (première journée, premier enterrement, première pêche…), qui n'ajoute ni geste ni saison vécue. Une « première vie guidée » le lance sur la graine 579 ; il reste disponible sur toute graine. Une vie guidée et une vie sans guide sur la même graine se comparent.

## Décision

### Le cimetière

- Un cimetière derrière les maisons, au sud-ouest de l'arc, dans la clairière (aucun arbre dessus), avec une clôture basse et un sentier. Une tombe par mort, rangée par rangée dans l'ordre des morts : **une croix rouge pour un mort de faim, grise sinon** (choix d'Henri), le nom et l'âge à portée. Quand les rangées sont pleines (40 tombes), les plus anciennes deviennent un tas de pierres commun.
- C'est du décor : il ne bloque pas la marche et ne change aucune règle. Tout est dans `villageMap.ts` (emplacement, place de chaque tombe) et se teste sans navigateur.

### L'enterrement

- **Qui est enterré à pied** : option 3 ci-dessus, à partir de 6 ans (avant, le joueur ne se déplace pas : la mort reste un récit de l'enfance). Valeurs dans `LIFE_PACING` (âge de départ, une fois par an hors famille), affichées dans « Le rythme de la vie ».
- **Qui vient** : la famille vivante du mort (parent, enfants, frères et sœurs), les adultes des deux maisons voisines de la sienne, le chef, et le joueur (avec son parent s'il est enfant).
- **Le déroulé** : la saison qui suit la mort se vit à pied ; elle s'ouvre à l'aube, les proches en demi-cercle devant les tombes, le temps arrêté ; un chemin rouge y mène le joueur ; à son arrivée, la cérémonie (une carte, sur le côté pour laisser voir la scène, dit qui est mort, montre les visages des présents et ce qui s'est passé) ; puis chacun rentre chez soi à pied et la journée commence. Le joueur peut parler aux présents, ou passer l'enterrement d'un bouton.
- **Ce que dit la carte**, tiré du moteur, sans conclusion :
  - mort de vieillesse : l'âge ; à qui va sa réserve (ses enfants) ou qu'elle se perd ;
  - mort de faim : les saisons de faim ; orphelin depuis quel âge s'il l'était ; ce que le grenier avait, ce qu'il a d'abord donné au foyer du chef (nommé), ce qu'il a donné en secours et ce qui manquait ; le dû et combien de foyers l'ont payé en entier (les noms de ceux qui ne l'ont pas payé, s'il y en a) ; les trois plus grosses réserves du village ce soir-là, nommées.
- **La mort du joueur** : après la carte de la mort, la caméra montre son enterrement (sans marcher).

Rien de tout cela ne touche le moteur. Les journées vécues changent (les enterrements en ajoutent) : `WALK_VERSION` passe à 6 et les vies de référence sont régénérées.

### L'intérieur du grenier

Demandé par Henri le 2026-12-18. On entre par la porte, sur l'îlot, à toute journée vécue, enfant compris. La vue d'intérieur (une scène Phaser à part) montre trois étagères de claies, qui se remplissent avec le stock, et une toise peinte au mur : vide, bas (moins d'une saison de repas de tout le village), moyen (moins de trois), haut. Ces seuils ne servent qu'à l'affichage et sont dits dans le panneau. À côté, ce que la dernière saison a fait au grenier (apporté par les foyers, pris d'abord par le foyer du chef, donné en secours et ce qui manquait, perdu), ce que les voisins observés y ont déjà porté, et, pour un adulte qui pêche, ce qu'il y porte. Le geste du grenier se fait désormais à l'intérieur.

### Le chemin rouge

- Un chemin calculé du joueur à son but (A* sur une grille de 16 pixels, avec les obstacles de `blocked` ; l'eau se traverse), lissé, recalculé quand le joueur s'en écarte. Dessiné en tirets rouges avec des chevrons qui avancent vers le but, un anneau qui pulse au but, et une flèche au bord de l'écran quand le but est hors champ.
- **Le but du moment** vient de la session : le cimetière avant un enterrement ; à l'âge adulte, la cabane si l'on n'a pas pêché, le grenier si l'on peut y porter du poisson, sa porte une fois la journée finie ; et les étapes du guide. Un bandeau en haut dit le but ; le toucher fait marcher le joueur le long du chemin (utile au téléphone).
- Le chemin se montre pendant le guide et les événements (enterrement, premières journées d'adulte, première journée de chef) ; il peut être affiché toujours, ou jamais, depuis le menu.

### La première vie guidée

- L'accueil propose « Première vie (guidée) », graine 579, village mêlé, guide actif ; et « Une vie », graine au hasard, guide au choix.
- Le guide (`src/game/core/guide.ts`, sans Phaser ni DOM, testé) est une suite d'étapes déclenchées par l'état de la partie, chacune avec un but sur la carte et une bulle de texte qui n'arrête pas le temps :
  - **6 ans, la pêche** : rejoindre son parent à la cabane ; ce qu'il faut pêcher (repas, dû, réserve d'hiver) ; parler à un voisin ; suivre les barques jusqu'au grenier ; rentrer dormir ;
  - **le premier enterrement** : le cimetière, la cérémonie, à qui parler ;
  - **le premier mort de faim** : après l'enterrement, aller voir le grenier, où un panneau en lecture seule (l'enfant ne porte rien) montre ce qui y est entré cette saison, ce qu'a pris le foyer du chef et ce qui est allé au secours ;
  - **10 et 14 ans** : les journées existantes, avec leur but sur la carte ;
  - **15 ans** : la première pêche (les lancers), le premier passage au grenier (dû et don), dormir ;
  - **la première saison de chef** : la carte du dû rappelle des faits, pas un conseil : le grenier qu'il y avait quand l'enfant est mort de faim, et ce que rapporterait chaque dû possible par saison (dû × foyers).
- Un test vérifie que la graine 579 donne toujours, avant les 15 ans du joueur, un enterrement d'un voisin puis celui d'un mort de faim : si le moteur change, on le sait.

### Plus beau, plus lisible

- **Le bandeau** devient compact : visage, nom et âge, saison (icône) et année, réserve (icône de poisson), le jour en arc de soleil plutôt qu'une jauge ; Pause en icône ; les panneaux dans un menu. « 1 ans » devient « 1 an » (pluriels dans `i18n`).
- **Le but du moment** en bandeau sous la barre ; **l'invite** en pastille avec la touche ou le geste.
- **Les cartes** prennent le visage de qui parle (`drawPortrait` existe déjà), un titre plus net, une entrée en fondu.
- **Le temps qui passe** cadre le lac, les maisons et le cimetière plutôt que toute la forêt, avec une teinte un peu passée qui le distingue de la journée vécue.
- **Le village** : ombres sous les personnages, fumée des cheminées le soir, neige l'hiver et feuilles l'automne (décor seul, tiré de `hash01`, jamais du hasard du moteur), le cimetière dessiné.

## Décisions d'Henri (2026-12-18)

- Le plan est accepté, à implémenter d'une traite, le diff montré avant le commit. La fiche est acceptée le même jour, avant qu'Henri ait joué une vie entière avec.
- Des croix sur les tombes : rouges pour les morts de faim, grises sinon.
- Entrer dans le grenier, avec une représentation visuelle du stock (voir plus haut).
- Un chef dont le grenier ne suffit pas va pêcher, et une journée vécue sans aller à sa cabane ne rapporte rien ; la confirmation avant de dormir seulement si c'est nécessaire. C'est un changement de règle : fiche [0042](0042-le-chef-peche-ce-qui-lui-manque.md). La graine 579 garde son enfance avec cette règle.

## Ce qui est laissé de côté, à décider plus tard

- **Donner directement à un foyer qui a faim.** Le modèle n'a pas ce geste : le seul levier est le don au grenier, plafonné à un dixième des repas. Le joueur verra « Katari gardait 47 poissons » sans que Katari ait pu donner à Tabesa autrement qu'au grenier. Les faits restent vrais, mais la carte peut se lire comme un reproche sans objet. Ce serait un changement de règle, avec sa fiche.
- **Le chef qui tient compte de qui donne quoi**, pour repérer ceux qui ne paient pas : un jeu d'enquête possible (idée d'Henri, à ne pas faire maintenant). L'intérieur du grenier ne montre donc que les totaux, et ce que portent les voisins que le joueur observe déjà.
- **Le village de profiteurs** : avant 0042, dans environ 40 graines sur 300, le parent du joueur, chef, mourait de faim dès la première année. Avec le chef qui pêche ce qui lui manque, cela n'arrive plus (0 sur 300, mesuré le 2026-12-18).
- **L'effondrement des villages** vers les 25 à 30 ans du joueur, avec la ligne de conduite par défaut : fréquent dans les mesures (une famine qui emporte presque tout le monde), pas compté précisément.

## Conséquences

- Cette fiche ne change pas le moteur : ni règle, ni paramètre, ni robustesse. Le chef qui pêche est dans la fiche 0042.
- `WALK_VERSION` 6, vies de référence régénérées. Les tests du rythme d'une vie tiennent (une vie médiane d'au moins 20 minutes) ; les enterrements ajoutent quelques journées.
- Les textes du jeu s'accordent en nombre (`{n|an|ans}` dans `i18n`) : plus de « 1 ans » ni de « poisson(s) ».
- Le guide et le chemin ne s'inscrivent pas dans la vie enregistrée : une vie guidée se compare à une vie sans guide.
- Textes en français et en anglais.
