# Sources

Ce que nous avons lu, ou seulement trouvé, pour fonder les règles du moteur, et ce que nous en tirons. Une source est consultable, jamais brandie : rien ici n'est un argument d'autorité, et aucune ne donne de vérité absolue sur les humains.

Trois endroits du dépôt parlent de sources, chacun pour un usage :

- **Ce fichier** : la base de travail. Pour chaque source, ce qu'elle dit d'utile, ce que nous en tirons, et à quel point nous l'avons vérifiée.
- **[`src/sim/paramSpec.ts`](../src/sim/paramSpec.ts)** : la justification de chaque paramètre du moteur, avec son statut (`source`, `a-sourcer`, `hypothese`). Elle renvoie ici quand il le faut.
- **[`src/sources/observed.ts`](../src/sources/observed.ts)** : les seuls faits observés que le jeu peut montrer au joueur, chacun cité et vérifié.

Niveaux de lecture, du plus solide au plus fragile :

- **lu** : nous avons lu le passage qui sert ;
- **résumé** : nous n'avons lu qu'un résumé, une page de présentation ou une synthèse d'un tiers ;
- **à trouver** : nous savons quelle source chercher, pas encore ce qu'elle dit.

Rien dans le jeu ne cite une source qui n'est pas au niveau « lu » et entrée dans `observed.ts`.

## Ce qu'un foyer pêche, et pourquoi pas plus (fiche 0040)

### Chayanov et Sahlins : la sous-production domestique

- **Références.** A. V. Chayanov, *The Theory of Peasant Economy* (1925 ; trad. anglaise 1966). M. Sahlins, *Stone Age Economics* (1972), chapitre « The Domestic Mode of Production: The Structure of Underproduction » ([archive.org](https://ia601309.us.archive.org/15/items/StoneAgeEconomics_201611/StoneAgeEconomics-MarshallSahlins.pdf)).
- **Ce qu'elles disent.** Un foyer qui produit pour lui-même travaille en proportion de ses bouches à nourrir (le rapport consommateurs sur travailleurs) et s'arrête bien avant ce qu'il pourrait produire. Sahlins appelle « règle de Chayanov » le fait que plus un foyer a de bras par rapport à ses besoins, moins chacun travaille.
- **Ce que nous en tirons.** Personne ne pêche plus sans raison : la prise visée part de ce qu'il faut au foyer (ses repas, le dû, une réserve d'hiver), et l'excès est l'exception, pas la norme.
- **Limites.** Sahlins sort la règle de Chayanov de son contexte ([critique, Era](https://era.anthropology.ac.uk/Era_Resources/Era/Peasants/theory07.html)) ; le modèle de Chayanov ignore les liens plus larges que le foyer. Aucune proportion chiffrée n'en sort pour notre excès.
- **Niveau.** Résumé (présentation de l'ouvrage, [article de Berkeley sur la règle de Chayanov](https://digitalassets.lib.berkeley.edu/anthpubs/ucb/text/kas057_058-010.pdf), [Wikipédia](https://en.wikipedia.org/wiki/Alexander_Chayanov)).

### La pêche de subsistance

- **Références.** Synthèse sur la pêche de subsistance comme filet de sécurité ([PMC10589092](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10589092/)) ; étude des pêcheurs de concombres de mer, qui cite les pêcheurs des Tonga ([PMC5145150](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5145150/)) ; sortie de la pêche dans le golfe de Davao, Philippines ([ResearchGate](https://www.researchgate.net/publication/364089513_Factors_that_influence_small-scale_Fishers'_readiness_to_exit_a_declining_fishery_in_Davao_Gulf_Philippines)).
- **Ce qu'elles disent.** Des pêcheurs des Tonga pêchent pour manger et pour l'entraide, pas pour le revenu. Mais aucune étude trouvée ne montre un seuil net où l'on cesse de pêcher une fois nourri ; aux Philippines, les pêcheurs ne quittaient la pêche qu'avec un revenu de remplacement.
- **Ce que nous en tirons.** La prise visée selon les besoins est défendable, pas démontrée.
- **Niveau.** Résumé.

### L'excès dans les ressources communes

- **Références.** Ostrom, Gardner et Walker, *Rules, Games, and Common-Pool Resources* (1994) ; *The Drama of the Commons* (National Research Council, 2002), chapitre sur les expériences ([nationalacademies.org](https://www.nationalacademies.org/read/10287/chapter/7)) ; revue récente du jeu de ressource commune ([Cambridge, 2025](https://www.cambridge.org/core/product/2BA22816765D4F2CE260EA2ACECA6D22/core-reader)).
- **Ce qu'elles disent.** En laboratoire, sans communication ni sanction, les gens prélèvent plus que l'optimum du groupe, près du choix égoïste ; la discussion et la possibilité de sanctionner réduisent cet excès.
- **Ce que nous en tirons.** Un excès retenu par la modération, et les sanctions contre la surpêche. La valeur de l'excès le plus haut (le double de ses repas) est un choix d'Henri, pas une valeur tirée de ces expériences, dont les gains n'ont rien de commun avec des repas.
- **Niveau.** Résumé. La version de conférence d'Ostrom, Walker et Gardner (1991) est déjà lue et citée dans `observed.ts` pour les sanctions.

### La prise et le stock : Schaefer

- **Référence.** M. B. Schaefer (1954), *Some aspects of the dynamics of populations important to the management of the commercial marine fisheries*, Inter-American Tropical Tuna Commission Bulletin, 1(2).
- **Ce qu'elle dit.** La prise vaut la capturabilité fois l'effort fois le stock : à effort égal, on pêche moins quand il reste moins de poissons.
- **Ce que nous en tirons.** La prise par effort suit le stock (fiche 0031) ; le filet de la cabane le montre.
- **Limites.** Pour des poissons qui vivent en bancs, la prise par effort peut rester haute presque jusqu'à l'effondrement (« hyperstabilité ») : à vérifier avant d'en parler.
- **Niveau.** À trouver (le texte de 1954 n'est pas encore lu ; la forme est celle des manuels).

## Garder le poisson (fiche 0040)

### La FAO sur le stockage du poisson artisanal

- **Références.** FAO, *Food loss and waste in fish value chains*, page sur le stockage des produits artisanaux ([fao.org](https://www.fao.org/flw-in-fish-value-chains/value-chain/processing-storage/artisanal-fish-product-storage/en)) ; FAO, *Post-harvest losses in small-scale fisheries* (recueil d'études de cas, à trouver).
- **Ce qu'elles disent.** Le poisson séché, salé ou fumé se garde jusqu'à plusieurs mois selon le produit et son humidité. Il se perd par les insectes, les rats, la moisissure, les chocs et l'oxydation des graisses.
- **Ce que nous en tirons.** Une part des réserves et du grenier se perd chaque saison. La part elle-même (15 %) reste à chiffrer : le paramètre `spoilage` est « à sourcer ».
- **Niveau.** Résumé pour la page de la FAO ; à trouver pour le recueil de cas, qui devrait donner des pourcentages.

### Testart : le stockage chez les chasseurs-cueilleurs

- **Référence.** A. Testart (1982), « The Significance of Food Storage Among Hunter-Gatherers », *Current Anthropology*, 23(5), 523–537 ([uchicago](https://www.journals.uchicago.edu/doi/10.1086/202894)).
- **Ce qu'elle dit.** Le stockage massif apparaît là où les ressources sont abondantes à une saison et rares à une autre ; il change l'organisation sociale.
- **Ce que nous en tirons.** Une réserve d'hiver, puisque l'hiver divise la pêche. Sa taille (une saison de repas) est une hypothèse.
- **Niveau.** Résumé (le résumé de l'article seulement).

## La prise qui baisse moins vite que le stock (fiche 0047, option écartée)

### Harley, Myers et Dunn : l'hyperstabilité

- **Référence.** S. J. Harley, R. A. Myers et A. Dunn (2001), « Is catch-per-unit-effort proportional to abundance? », *Canadian Journal of Fisheries and Aquatic Sciences*, 58(9), 1760–1772.
- **Ce qu'elle dit.** Sur de nombreux stocks, la prise par unité d'effort baisse moins vite que l'abondance (hyperstabilité) : les pêcheurs trouvent encore du poisson quand le stock s'effondre.
- **Ce que nous en tirons.** Rien dans le moteur : la pêche reste proportionnelle au stock (Schaefer, fiche 0010). L'hyperstabilité a été essayée pour garder « manque = mort » et écartée, car elle fait mourir le lac et le village d'un bloc (fiche 0047).
- **Niveau.** À trouver : nous ne connaissons que le titre et la conclusion générale, pas les chiffres.
