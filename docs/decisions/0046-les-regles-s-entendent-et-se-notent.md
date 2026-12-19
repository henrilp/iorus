# 0046. Les règles s'entendent et se notent ; le défilé de l'enfance sans bandeau

- Statut : Proposée
- Date : 2026-12-19
- Remplace en partie : [0032](0032-une-vie-enfant-du-chef.md) (les récits de l'enfance, étape 5c), [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) (la journée des 14 ans, au printemps)
- Complète : [0038](0038-ce-que-disent-les-villageois.md) (ce que disent les villageois), [0044](0044-le-temps-qui-passe-vite-les-invitations-et-les-interieurs.md) (le temps qui passe vite)

## Contexte

Henri, le 2026-12-19, après avoir lancé une vie : « lorsqu'on démarre le jeu, le temps commence par défiler, et c'est cool de voir la carte et le passage des saisons. les popups d'info cassent un peu l'expérience. ces popups à 1,2,3,4 ans donnent des infos mixtes : fonctionnement du jeu et évènements. ça manque de cohérence. d'ailleurs, pour tout ce qui est contrôle, les personnages ne devraient pas en parler. »

Puis : « pour les mécaniques du jeu, type : "l'hiver réduit la pêche de moitié", on peut les faire dire par des PNJ non ? ça peut motiver à parler aux gens. » Il retient le carnet, et veut qu'au moins une journée de l'enfance soit un hiver, « à 14 ans par exemple ».

Avant cette fiche, le défilé de l'enfance (0 à 6 ans) affichait des bulles :
- les huit récits de la fiche 0032 (étape 5c). Certains disaient une règle chiffrée : l'hiver, la mauvaise année, le dû dès 2 ans. D'autres disaient un événement : quelqu'un de son âge, une naissance. D'autres encore mêlaient les deux : le secours, une sanction, une mort de faim ;
- les avis de décès des saisons qui passent.

Le parent disait aussi les commandes, sur la carte des 6 ans et dans la bulle du guide.

## Décision

**Les commandes ne sont dites par personne.** Elles ne restent que dans l'aide (« Marcher », « Agir »). Le reste se lit à l'écran : la surbrillance, le chemin rouge, l'invite en bas.

**Avant la première journée vécue, rien ne s'affiche.** Les saisons défilent sans bulle et sans bouton « Vivre cette journée » : l'enfant ne marche pas avant 6 ans.

Ce qui s'est passé pendant ce temps, le parent le raconte au matin des 6 ans, en tête de la carte de la journée :
- les naissances dans la maison ;
- les nouvelles de la famille (un déménagement, la mort d'un parent) ;
- les morts du village, de faim et de vieillesse ;
- un enfant de son âge, avec qui grandir.

**Les morts qu'on n'enterre pas à pied se lisent sur leur tombe.** Quand une tombe se creuse pendant une saison qui passe, le nom du mort en monte un instant. Il est rosé pour un mort de faim. La taille du texte suit le zoom de la caméra, pour rester lisible en vue d'ensemble. Les bulles ne portent plus que les nouvelles de la famille (une naissance, une mort, un déménagement), et seulement après la première journée.

**Les règles du village sont dites par les villageois.** Neuf règles, chacune avec les nombres du moteur :

| Règle | Qui la dit | Ce qu'elle dit |
|---|---|---|
| La faim | qui a faim | au bout de `starvationSeasons` saisons de faim d'affilée, on meurt |
| Le secours | qui a reçu du grenier la saison dernière | le grenier donne ce qui manque aux repas, tant qu'il en a ; le foyer du chef d'abord |
| Le dû | le chef (ses propres mots valent la règle) | le chef fixe le dû, pris sur la réserve si la pêche ne suffit pas |
| L'amende au grenier | le chef, ou qui en a déjà reçu une | plus de `sanctionGap` sous le dû ; `sanctionFine` perdus, `sanctionCost` dépensés par qui sanctionne |
| L'amende au lac | le chef, ou qui en a déjà reçu une | qui pêche nettement plus que les autres ; mêmes nombres |
| La vieillesse | un ancien (45 ans et plus) | on meurt autour de `lifeExpectancy` ans, le plus souvent à `lifeExpectancySd` près |
| La mauvaise année | tout adulte, pendant une mauvaise année | `leanYearSeasons` saisons, `leanYearSeverity` de pêche en moins |
| L'hiver | tout adulte, à l'automne et l'hiver | `winterSeverity` de pêche en moins ; ce qui manque se prend sur la réserve, puis au grenier |
| Le poisson qui se perd | tout adulte qui a une réserve | `spoilage` de la réserve se perd chaque saison, au grenier aussi |

**Comment elles se disent.**
- Un villageois qui a une règle à dire la dit en premier, avant son bilan et avant les questions.
- S'il en a plusieurs, il dit la première du tableau : d'abord ce qu'il vit, puis sa place, puis la saison.
- Une règle n'est dite qu'une fois dans une vie. Celui qui l'a dite la redit dans la même saison ; ensuite, plus personne.
- Les enfants n'en disent pas.

**Le carnet.**
- Une règle entendue va dans le carnet, avec qui l'a dite et à quel âge.
- C'est un geste (`hear`, jeton `h<règle>.<id>`) : une vie refaite par ses gestes retrouve son carnet.
- Le carnet est dans le panneau « Règles et carnet » du menu, sous les règles fixées par le chef.
- La conversation dit « Noté dans ton carnet ».

**L'hiver des 14 ans.** La journée des 14 ans tombe l'hiver de cet âge (`LIFE_PACING.winterChildDay`) ; celles de 6 et 10 ans restent à la première saison de l'âge.
- Le parent dit, en tête de la carte : « C'est l'hiver : le lac a gelé sur les bords. Demande aux pêcheurs ce que ça change. »
- Le guide mène d'abord à un voisin qui dira la règle de l'hiver.

`WALK_VERSION` passe à 9 : les journées vécues et les gestes changent, les vies gardées d'avant ne se rejouent plus. Le moteur ne change pas.

## Mesures

- Sur 40 enfances (configuration de la vie jouée, graines 1 à 40), les journées de l'enfance tombent toutes à 6 et 10 ans à la première saison de l'âge, et à 14 ans l'hiver.
  - Aucune bulle n'arrive avant 6 ans.
  - La carte des 6 ans nomme un enfant de son âge dans au moins 36 vies.
  - Le guide des 14 ans mène d'abord à un pêcheur voisin dans au moins 36 vies.
  - Ce sont les seuils des tests.
- Un joueur qui parle à tous les villageois à chaque journée vécue, et accepte toutes les invitations, jusqu'à 40 ans (village mêlé, graines 1 à 20) :
  - il a en moyenne 7,5 règles au carnet, dont 5,5 avant 15 ans ;
  - l'hiver, le poisson qui se perd, le dû et la vieillesse dans toutes les vies ;
  - les deux amendes et le secours dans 18 ou 19 ;
  - la faim dans 12 ;
  - la mauvaise année dans 3 (il y en a environ deux par vie de 45 ans).
- Un joueur qui parle peu en aura moins : c'est voulu. Le carnet a des trous, et parler les remplit.

## Pourquoi pas…

- **Garder les récits, mais plus courts ?** Le défaut n'était pas la longueur. Une même bulle mêlait une règle chiffrée et un événement, et coupait le seul moment où l'on regarde le village vivre de haut.
- **Tout mettre dans l'aide d'emblée ?** Le joueur n'aurait plus de raison de parler aux gens. Les règles restent consultables avec leurs sources dans le labo du moteur, et le registre `rules.ts` est la référence. Le carnet ne cache donc rien : il dit ce que le joueur a appris en jouant.
- **Des règles dites au hasard ?** Une règle qui tombe sans lien avec celui qui parle devient une astuce du jour. La faim dite par qui a faim, l'hiver dit à l'automne : la règle vient de la vie du village.
- **Arrondir en mots (« moitié moins ») ?** Le texte prend la valeur du paramètre telle quelle, en pourcentage : il reste juste si le réglage change. La fiche 0038 garde son principe : sur eux-mêmes, les villageois parlent en mots. Les règles du village sont autre chose : elles sont exactes et chiffrées.
- **Un enterrement à pied avant 6 ans, au moins celui d'un parent ?** L'enfant ne marche pas avant sa première journée. La mort d'un parent est dite au matin des 6 ans, et sa tombe porte son nom.

## Limites

- Le texte de la règle sur l'amende au lac dit « nettement plus que les autres ». La condition exacte est une modération inférieure de plus de `sanctionGap` à la moyenne des autres : on ne l'a pas mise en mots plus précis.
- Un joueur peut traverser son premier hiver d'adulte sans avoir entendu la règle de l'hiver, s'il n'a parlé à personne. La journée des 14 ans et son guide rendent ce cas rare, sans l'empêcher.
- La phrase « Noté dans ton carnet » s'affiche dans la conversation à chaque fois que ce villageois redit sa règle dans la saison.
