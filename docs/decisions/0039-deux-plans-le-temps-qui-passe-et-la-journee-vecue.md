# 0039. Deux plans : le temps qui passe, vu d'en haut, et la journée vécue, à hauteur de personne

- Statut : Proposée, en partie remplacée par 0042 (la pêche du joueur dans une journée vécue) et [0044](0044-le-temps-qui-passe-vite-les-invitations-et-les-interieurs.md) (la journée imposée tous les trois ans devient une invitation) et [0046](0046-les-regles-s-entendent-et-se-notent.md) (la journée des 14 ans tombe l'hiver)
- Date : 2026-12-16
- Remplacerait en partie : [0032](0032-une-vie-enfant-du-chef.md) (le rythme, les vitesses à choisir, l'enfance qui passe vite)

## Contexte

Henri a joué le jeu publié, sur téléphone, le 2026-12-16 : « On ne comprend pas grand-chose. Dès qu'on arrive, le temps passe super vite. Les personnages, les PNJ bougent super vite. » Il demande que son personnage aille à la même vitesse que les villageois à certains moments, voire un peu plus vite pour les rattraper, qu'il y ait donc des moments où ils ralentissent, et un attachement du joueur au village. Il doute qu'il soit pertinent de vivre 60 ans × 4 saisons.

Mesuré dans le code avant de décider :

- **L'enfance tenait une année en 17 secondes**, donc une saison en un peu plus de 4 secondes. Pendant ces 4 secondes, chaque villageois faisait toute sa journée (de sa porte à la cabane, la pêche, la barque jusqu'au grenier, le retour) : une quinzaine de fois plus vite que le joueur, qu'on ne pouvait ni suivre ni rattraper.
- **Dans une journée vécue de 60 secondes**, avec une douzaine de maisons, les pêcheurs allaient au plus à 66 pixels par seconde (30 en moyenne), le joueur à 120, mais le chef montait à 132. Avec trente maisons, les pêcheurs montaient à près de 200.
- **La carte de naissance faisait six paragraphes**, puis le temps filait aussitôt, sans rien demander au joueur pendant quatre minutes.

Le fond du problème : deux horloges tournaient dans la même image. Le joueur marche à l'échelle d'une personne ; le village avance à l'échelle de l'histoire, en saisons et en générations. Tant que les deux sont à l'écran ensemble, l'une des deux a l'air fausse.

Le moteur a besoin de toutes les saisons : l'érosion de la coopération, l'épuisement du lac, les générations ne se voient que sur des décennies. Le joueur, lui, n'a pas besoin de les vivre une à une : il doit sentir le rythme d'une saison (pêcher, payer le dû, avoir faim ou non), ce que quelques journées suffisent à montrer, et le temps long (le lac, les visages qui vieillissent, les enfants qui grandissent), qui se regarde passer.

## Options envisagées

1. **Ralentir tout le temps continu**, pour que chaque saison se joue à vitesse humaine. Écartée : à une minute la saison, trente minutes ne couvrent que sept ans et demi ; une vie entière demanderait quatre heures.
2. **Des chapitres de dix ans, comme dans [0020](0020-une-vie-puis-l-histoire.md).** Écartée par Henri le 2026-12-11 et dans 0032 : les sauts de dix ans cassent l'attachement, et les visages changent d'un chapitre à l'autre.
3. **Garder le temps continu et plafonner seulement la vitesse des villageois.** Écartée : dans une saison de 4 secondes, un villageois plafonné n'atteint jamais sa cabane ; la scène devient fausse au lieu d'être rapide.
4. **Deux plans de caméra, jamais les deux à la fois.** Quand une saison passe sans être vécue, la caméra recule sur tout le village et personne ne marche : on voit le lac, le grenier, les maisons changer, saison après saison, sans saut. Quand une saison est vécue, la caméra revient sur le joueur, et personne ne marche plus vite que lui. La vie se compose d'une vingtaine de journées vécues, réparties sur toute la vie.

## Décision

L'option 4, sur laquelle Henri a dit oui le 2026-12-16, à essayer d'abord sur les cinq premières minutes avant de décider du reste.

- **Le temps qui passe.** Une saison non vécue dure une seconde et demie. La caméra montre tout le village ; les villageois sont chez eux ; on ne marche ni ne parle, et le jour ne se lève ni ne tombe. Les récits de l'enfance, les nouvelles de la famille et les cartes graves s'affichent comme avant. « Vivre cette saison à pied » fait descendre dans la saison en cours.
- **La journée vécue.** La caméra revient sur le joueur, chez lui. Les villageois suivent leur journée sans dépasser 0,8 fois la vitesse du joueur : un villageois que sa journée presse prend du retard, puis rattrape son horaire. Le joueur peut donc toujours les rattraper.
- **Quand on vit une journée** : à 6, 10 et 14 ans, au printemps ; les deux premières saisons d'adulte ; la première saison de chef ; puis une journée au printemps tous les trois ans ; et quand le joueur le demande. Le rendez-vous tous les cinq ans reste.
- **Les journées de l'enfance apprennent une règle chacune**, dite par le parent, et tirée de l'état de la partie :
  - à 6 ans, la pêche : chacun pêche depuis sa cabane d'abord ce que mange son foyer ; les voisins de maison, nommés, sont à aller voir ; les commandes ;
  - à 10 ans, le grenier : le dû en vigueur, le secours, le foyer du chef ;
  - à 14 ans, les règles : le dû, les sanctions autorisées, et la place de chef qui reviendra au joueur.
- **La naissance tient en deux phrases** : chez qui et dans quel village, aucun but n'est donné, la première journée viendra à 6 ans.
- **Plus de vitesses à choisir** (×½ à ×4) : la pause reste. Un enfant ne peut rentrer dormir qu'une fois la journée finie, pour ne pas la sauter dès le matin.

Mesuré sur 40 graines avec la configuration de la vie : une vie médiane compte 20 journées vécues et dure environ 25 minutes, dont 20 de journées (à une minute la journée, sans le temps passé à marcher le soir) et 5 et demie de temps qui passe ; de 17 à 32 minutes selon la graine.

## Conséquences

- **Le moteur ne change pas.** Ni règle, ni paramètre, ni robustesse : c'est le rythme, la caméra, la chorégraphie et l'interface. `WALK_VERSION` passe à 5 : les vies enregistrées avant ne se rejouent plus à l'identique (les saisons vécues ne sont plus les mêmes), et les vies de référence sont régénérées.
- **0032 garde son cadre** (naître enfant du chef, un petit village, aucun but annoncé) et l'esprit du temps continu : le temps ne saute pas, il défile. Ce qui change : on ne marche plus pendant qu'il défile, l'enfance n'est plus quatre minutes de temps rapide, et les vitesses disparaissent.
- **À essayer avant d'aller plus loin**, sur téléphone et sur ordinateur : la durée d'une saison qui passe (une seconde et demie), la durée de la journée (une minute), la cadence adulte (tous les trois ans), et si les journées de l'enfance suffisent à comprendre le village.
- **Reste à faire, si la tranche convainc** : une journée qui s'ouvre sur ce qui a changé chez les voisins et la famille depuis la précédente ; une journée vécue aux moments graves (la mort du parent, une famine, une naissance chez soi) ; un chef qui ne court plus (son trajet est encore dessiné trop court, c'est le plafond qui le ralentit) ; le village regardé, que cette fiche ne touche pas.
- **Ce qui reste fragile.** Le joueur pèse peu sur le village. L'attachement tiendra si ce qu'il fait touche les gens qu'il connaît : ses voisins de maison, que le moteur relie à lui par le voisinage, devraient être mis en avant à chaque journée.
