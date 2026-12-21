# 0038. Ce que disent les villageois : des questions, des réponses tirées du moteur, un visage

- Statut : Acceptée, en partie remplacée par [0048](0048-la-faim-et-le-deuil-se-voient.md) (le visage)
- Date : 2026-12-16

## Contexte

Jusqu'ici, parler à un villageois donnait une liste de faits : sa pêche de la saison, sa réserve, sa faim, une amende, « je vois ce que tu fais ». Rien ne laissait deviner ce qui le fait agir. Henri a demandé que leurs paroles reflètent leurs paramètres, en restant objectif sur le lien entre les mots et les nombres, et une boîte de dialogue à la manière des jeux de rôle : le visage du villageois apparaît, et le joueur choisit les questions qu'il lui pose. « Tu me regardes ? » ne doit être proposé que si le villageois regarde vraiment le joueur, pour ne pas surcharger.

Ce que le moteur sait d'un villageois : sa disposition et son influençabilité (fixes, sauf imitation), ses deux croyances (la générosité des autres au grenier, leur modération au lac), ses deux peurs de l'amende, et ce qu'il fait cette saison (la prévision exacte du jeu).

## Options envisagées

Pour le contenu, quatre options ont été proposées à Henri le 2026-12-16 :

1. **Ce qu'il croit des autres** : ses deux croyances, dites comme des croyances, qui peuvent être fausses.
2. **Sa peur, et qui l'a sanctionné** : ses deux peurs telles qu'elles agissent dans le moteur.
3. **Un ton qui dépend de son influençabilité** : peu influençable, il parle de lui ; très influençable, des autres.
4. **Dire sa disposition** (« je pense d'abord à moi », « le village passe avant tout »). Écartée : ce serait donner au joueur la réponse que le jeu lui demande de chercher en regardant faire les villageois, et une étiquette de caractère tourne vite à l'opinion ([0001](0001-fable-sans-etiquette-politique.md)). Sa disposition se lit dans ce qu'il fait, qu'il dit, pas dans ce qu'il est.

Pour le lien entre mots et nombres :

- **Des seuils choisis à la main pour chaque phrase.** Écartée : autant de nombres cachés, et la tentation de les régler pour que le village « parle bien ».
- **Trois tiers égaux pour toute grandeur entre 0 et 1, une phrase par tiers.** Une seule règle, sans réglage, que l'aide peut dire en une ligne.

## Décision

Les options 1, 2 et 3, choisies par Henri le 2026-12-16, avec les tiers égaux. Le registre est `src/game/core/speech.ts` (ni Phaser ni DOM) :

- **Sur eux-mêmes, ils disent vrai, en mots et jamais en chiffres.** Ce qu'ils paient du dû cette saison (tout, une partie, rien, et s'ils donnent en plus ; « je ne peux pas payer plus » quand leurs repas passent avant) et leur modération au lac viennent de la prévision exacte de la saison. Les faits en poissons (prise, réserve, secours) restent dits en poissons.
- **Sur les autres, ils disent leur croyance**, en tiers : ce n'est pas ce que font les autres, c'est ce qu'ils en croient.
- **Le ton** est leur influençabilité en tiers, qui est exactement le poids de leur croyance dans ce qu'ils font, au grenier comme au lac.
- **La peur** est dite telle qu'elle agit : la mémoire des amendes rapportée à `fearSaturation`, en tiers.
- **Les questions** : « Comment ça va ? », « Et le grenier ? », « Et la pêche ? », « Et les sanctions ? » (seulement si une sanction est autorisée ou qu'il en garde la peur), « Tu me regardes ? » (seulement s'il observe le joueur). Un enfant ne répond qu'à la première ; le chef dit qu'il ne paie ni ne pêche, puis ce qu'il croit des autres.
- **Poser une question ne change rien à la partie.** Les gestes (sanctionner) restent sous les questions, aux mêmes conditions qu'avant.
- **L'aide du jeu** montre le registre tel quel, sous « Comment ils parlent » : chaque grandeur, ce qu'elle est dans le moteur, et ses trois phrases.

Le visage est dessiné par le code, en pixels, aux teintes que le villageois a sur la carte (sorties d'`art.ts` dans `look.ts`, sans Phaser). Son âge (enfant, adulte, cheveux gris à partir de 45 ans, pour l'affichage seulement) et son expression (inquiet s'il a faim, renfrogné s'il a eu une amende la saison dernière, sinon neutre) viennent de son état ; le chef porte un bandeau. Le texte s'écrit lettre à lettre, la bouche bouge ; Espace, E ou un clic l'affichent d'un coup, et rien ne s'anime si le navigateur demande de réduire les animations.

## Conséquences

- **Qui observe qui, avec la règle du moteur.** Le jeu calculait les voisins observés parmi tous les adultes, chef compris, alors que le moteur forme les croyances parmi ceux qui pêchent la saison. Quand le chef habitait près du joueur, le jeu pouvait dire qu'un villageois le regardait alors que le moteur ne le faisait pas voir (et l'inverse). Le moteur expose maintenant cette règle (`seen`), et le jeu s'en sert pour « Tu me regardes ? », le panneau du voisinage et l'œil sur la carte. Un joueur chef ou enfant n'est observé par personne, ce qui est vrai dans le moteur. Les vies enregistrées se rejouent à l'identique : ni le moteur ni le sens d'un geste ne changent.
- **Une limite du moteur devient visible.** La croyance sur le grenier est ramenée entre 0 et 1 : 0 veut dire « les autres paient le dû sans donner », mais aussi « les autres ne paient pas le dû ». Un villageois ne peut donc pas croire que les autres refusent le dû ; sa phrase du tiers bas (« personne ici ne donne guère plus que le dû ») reste vraie dans les deux cas, mais il ne dira jamais « ici, personne ne paie ». Le changer serait une décision de modèle, pas d'interface.
- Les tests vérifient que les mots d'un villageois sur lui-même sont ce que le moteur lui fait faire à la fin de la saison, et que « Tu me regardes ? » n'est proposé qu'à ceux dont la croyance change quand le joueur change sa conduite.
