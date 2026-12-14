# 0034. Comparer les vies d'une graine : les gestes enregistrés, une frise à la fin, le même aléa dans tous les navigateurs

- Statut : Proposée
- Date : 2026-12-14

## Contexte

Henri a joué le prototype en texte de la chefferie ([0032](0032-une-vie-enfant-du-chef.md), étape 4). Son constat : ce qui compte n'est pas la seule chefferie, mais tous les choix qui font la vie d'un joueur sur une graine. Il veut pouvoir les comparer de façon déterministe : revoir à la fin la vie choix par choix, et revenir où l'on veut. Il veut avancer sur le jeu avant l'équilibrage : on ne mesure pas d'abord ce que chaque choix change.

Comparer deux vies d'une graine n'a de sens que si la même version du jeu, les mêmes réglages, la même graine et les mêmes gestes refont la même vie, au bit près, sur n'importe quelle machine. Le moteur est pur ([0002](0002-moteur-pur-deterministe.md)) et chaque tirage a sa clé ([0033](0033-alea-par-cle.md)), mais trois trous restaient :

1. **La vie à pied n'enregistrait pas tous les gestes.** Seul le journal du moteur gardait les décisions ; l'état du récit (les cartes, les moments déjà vus) n'en dépendait pas seulement. La vie en texte, elle, enregistrait déjà ses gestes (0032, étape 4).
2. **Une vie enregistrée n'avait pas de version.** Après un changement du moteur, les mêmes gestes donnent une autre vie ; rien ne le signalait.
3. **Le tirage normal dépendait du navigateur.** `Rng.normal()` appelait `Math.log` et `Math.cos`, que la norme JavaScript laisse chaque moteur approcher à sa façon (« implementation-approximated »). Chrome, Safari et Firefox peuvent différer sur le dernier bit ; ce tirage sert partout (la prise, la modération, la part versée, l'héritage, la durée de vie), et une différence d'un bit peut, rarement, faire basculer un seuil, puis tout le village.

## Options envisagées

Pour les gestes :

1. **Le journal du moteur seul.** Il refait le village, pas le récit : écarté dès 0032 pour la vie en texte.
2. **Enregistrer les gestes du joueur, et rien d'autre.** Les résultats des gestes (lancers, poissons portés, réponse à une carte, ligne de conduite, règles, sanction, fin d'une saison, temps qui file), jamais le temps passé à marcher ni le chemin pris. Retenue.
3. **Enregistrer aussi le temps réel.** Inutile : le temps ne change rien à la partie ([0019](0019-squelette-du-jeu.md)), et cela rendrait une vie dépendante de la vitesse de la machine.

Pour revenir en arrière :

1. **Pendant la vie**, à tout moment. Écarté : la première vie perdrait son poids, chaque choix devenant révocable.
2. **À la fin seulement**, depuis une frise de la vie. Retenue : la première vie se joue d'une traite ; la recherche de meilleurs choix commence après.
3. **Seulement à la passation**, comme le prototype en texte. Trop étroit : c'est précisément ce qu'Henri juge insuffisant.

Pour le tirage normal :

1. **Garder `Math.log` et `Math.cos`.** Identique sur une même machine, pas garanti entre deux.
2. **Une loi approchée faite de tirages uniformes** (somme de douze uniformes moins 6). Exacte partout, mais ce n'est plus tout à fait la loi normale : pas de queue au-delà de six écarts types, et six fois plus de tirages.
3. **Box-Muller avec notre propre logarithme et notre propre cosinus**, par les seules opérations que la norme IEEE 754 fixe au bit près (+, −, ×, ÷ ; `Math.sqrt` l'est aussi). Même loi, à quelques ulp près. Retenue.

## Décision

### Les gestes et la version

- La vie à pied (`src/game/core/walk.ts`) inscrit chaque geste du joueur (`WalkInput`). Un geste fait par un autre geste (la conduite fixée par un lancer) ne s'inscrit pas.
- Une vie enregistrée (`LifeTrace`) porte la version du moteur (`ENGINE_VERSION`, `src/sim/version.ts`), celle de la vie à pied (`WALK_VERSION`), les réglages, graine comprise, et les gestes. `WalkSession.fromTrace` la refait jusqu'au geste voulu et refuse une vie d'une autre version. Deux vies ne se comparent que si leurs versions et leurs réglages sont les mêmes.
- **Des vies de référence** (`src/game/core/reference-lives.json`) : trois vies jouées par un joueur scripté qui fait de tout (lancers, grenier, cartes, conduite, règles, sanctions), avec l'empreinte exacte de l'état du moteur à la fin (`stateFingerprint`). Le test (`referenceLives.test.ts`) les rejoue et exige la même empreinte : tout changement qui modifie une partie, même d'un bit, le fait échouer, et oblige à changer de version en le sachant. Il vérifie aussi qu'une saison jouée en un pas de temps ou en cent donne la même vie, et que revenir à n'importe quel geste puis refaire les mêmes redonne la même vie.

### La frise de la fin

- À la fin de la chronique, « Revoir ta vie, choix par choix » ouvre la frise : les choix de la vie, par âge, chacun avec « Revenir ici ». La fin des saisons et les cartes à un seul choix (« continuer ») n'y sont pas.
- Revenir à un choix refait les gestes d'avant : la vie est la même jusque-là, hasard compris, et le joueur choisit à nouveau.
- Sous la frise, les vies jouées sur ce village, côte à côte et sans classement, avec les mêmes faits de fin que le prototype en texte (0032). Une note dit que ces faits valent pour ce village et cette graine, et qu'ils dépendent d'hypothèses, la natalité d'abord. Les vies sont gardées le temps d'une visite.

### Le même aléa partout

- `Rng.normal()` garde Box-Muller ; `exactLog` et `exactCosTurn` (`src/sim/rng.ts`) remplacent `Math.log` et `Math.cos`. Ils suivent les fonctions du navigateur à moins de 10⁻¹⁴ près (testé sur 200 000 tirages), et la loi garde sa moyenne et son écart type.
- Un test (`src/sim/__tests__/determinism.test.ts`) vérifie que le moteur n'appelle aucune fonction de `Math` que la norme laisse approcher, ni l'opérateur `**`.
- Sur V8, 70 % des tirages normaux changent sur leur dernier bit : toutes les parties changent un peu. `ENGINE_VERSION` passe à 2.

## Conséquences

- **Ce qui devient possible** : chercher de meilleurs choix sur une graine, en revenant à n'importe lequel ; et, plus tard, comparer les vies de deux joueurs sur la même graine et la même version, puisque le même aléa tombe partout.
- **Chaque changement du moteur ou du rythme de la vie à pied invalide les vies enregistrées.** C'est voulu : comparer des vies de deux versions comparerait deux mondes. L'équilibrage à venir changera la version plusieurs fois.
- **La frise ne rend pas les choix plus lourds.** Les mesures de 0032 (étape 4) disaient que les autres choix changent la fin dans 53 reprises sur 60, mais souvent de peu, et que la natalité face au lac décide de l'essentiel. Revenir en arrière rendra cela visible plus vite ; c'est à l'équilibrage d'y répondre, pas à la frise.
- **Rien n'est encore prouvé dans les trois navigateurs.** Le test sur les fonctions de `Math` et les vies de référence tournent dans Node (V8). Les lancer aussi dans WebKit et Firefox demanderait un outil de plus (Playwright) : pas fait.
- **Le prototype en texte garde sa reprise à la passation**, sans version ni frise. Si la frise convainc dans le jeu, il faudra choisir entre l'y porter ou le laisser à son rôle de prototype.
- **La frise est construite sur les chapitres actuels.** Elle repose sur les gestes, pas sur les chapitres : le temps continu de 0032 (étape 5) changera ce qu'elle montre, pas son principe. *Le 2026-12-14, avec le temps continu (0032, étape 5a) : la frise montre aussi les saisons vécues à pied à la demande, les rendez-vous et la carte de l'héritier ; son principe n'a pas changé.*
- Les vies ne sont gardées ni d'une visite à l'autre, ni partagées : une graine et ses gestes tiennent en quelques kilooctets de JSON, ce qui suffira le jour où il le faudra.

## Robustesse avant et après

`pnpm robustness`, lancé avant le changement du tirage normal et après, sur les mêmes graines (le balayage des valeurs par défaut, la configuration du jeu et celle de la vie jouée, le voisinage, le lac seul) : les deux rapports, de 2 063 lignes chacun, ne diffèrent que par deux nombres.

- Configuration du jeu, `winterSeverity` = 1 (×2) : H5 vaut −11,48 au lieu de −11,60.
- Configuration de la vie jouée, `maxCatch` = 20 (×0,5) : H5 vaut −5,24 au lieu de −5,23.

Aucune vérification ne change d'état, aucune marge par défaut ne bouge ; aucun seuil n'a été changé. 70 % des tirages normaux changent sur leur dernier bit, mais presque aucune partie n'en est changée au point de se voir dans le rapport : une différence d'un bit ne compte que si elle fait basculer un seuil. C'est aussi ce qui rendait le défaut entre navigateurs rare : rare, mais pas nul, et une seule bascule suffit à faire diverger deux vies qu'on veut comparer.
