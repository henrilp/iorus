# Les moments d'une vie

Brouillon de travail pour la proposition [0020](decisions/0020-une-vie-puis-l-histoire.md) : la liste des moments où le jeu sollicite le joueur pendant sa vie, et ce que chacun fait dans le moteur. Ce document disparaîtra dans la spec si la proposition est acceptée.

La proposition [0032](decisions/0032-une-vie-enfant-du-chef.md) remplace les chapitres par une vie en temps continu, née enfant du chef. Le jeu à pied (`jeu/`) l'a adoptée : la section « Le jeu à pied en temps continu », à la fin, dit ce qui y change. Le reste de ce brouillon décrit encore les chapitres ; il sera réécrit si la proposition est acceptée.

Un prototype en texte met les moments des chapitres à l'épreuve : la page `vie/` (code dans `src/vie/`), sans graphismes ni déplacement. Tous les moments des chapitres, ci-dessous, y sont.

## Règles d'écriture

- **Un moment ne fait que présenter une décision que le moteur sait exécuter.** Ses effets sont ceux du moteur, rien d'autre : aucune conséquence écrite à la main (« elle s'en souviendra »). Une scène sans décision possible dans le modèle est un récit avec un seul bouton « Continuer », jamais un faux choix.
- **Le geste fixe la décision, le moteur calcule le résultat.** Aucun jeu d'adresse ne décide d'une prise.
- **Celui qui parle est un vrai villageois de la partie** (le parent, un enfant, le voisin le plus proche), avec son nom, et ses répliques sont tirées de l'état du moteur.
- **Les villageois disent ce qu'ils font et ce qu'ils voient, jamais ce qu'il faudrait faire.** « J'ai porté au grenier le dû et un poisson de plus. Paul, rien. » et non « Il faut punir Paul. »
- **Les coûts sont affichés en poissons, les traits jamais.** Le joueur voit sa prise, ce que mange son foyer, sa réserve, ce que coûte un enfant ou une sanction ; il ne voit ni sa disposition ni celle des autres.
- **Chaque moment fait sentir un arbitrage entre les leviers** (soi, la descendance, l'exemple, les règles, le lac), sans bonne réponse.

## Le rythme d'une vie

Cinq chapitres, à 15, 25, 35, 45 et 55 ans, d'environ une année chacun. Pendant un chapitre, le joueur se déplace dans le village et le temps avance à la vitesse de la marche. Entre deux chapitres, dix années passent vite.

- **Pendant un chapitre** : les gestes au lac et au grenier, les villageois à qui l'on peut parler, et les moments liés à ce que le joueur voit autour de lui.
- **Entre deux chapitres** : la ligne de conduite s'applique seule. Seuls les moments graves interrompent le passage rapide, par une carte de dialogue ; tout le reste est raconté à l'ouverture du chapitre suivant.
- **À l'ouverture d'un chapitre** : ce qui s'est passé en dix ans, puis ce qui a changé autour du joueur, dit par les villageois.

La mort peut venir entre deux chapitres : la vie s'arrête là, sans chapitre de rattrapage.

## La ligne de conduite

Le villageois du joueur suit sa ligne de conduite, formulée en mots ; chaque mot correspond à une valeur que reçoit le moteur, affichée à côté du mot. Ces valeurs sont un choix du prototype, comme la position d'un curseur, pas une règle du moteur ([0022](decisions/0022-le-joueur-conduit-son-villageois.md)).

- **Au lac** : pêcher tout ce que je peux, un peu plus que ce que mange mon foyer, comme mes voisins, seulement ce que mange mon foyer. On pêche toujours d'abord ce que mange son foyer ; la modération ne porte que sur l'effort au-delà ([0031](decisions/0031-village-de-pecheurs.md)).
- **Au grenier** : rien, la moitié du dû, comme mes voisins, le dû, le dû et un peu plus. Le dû est un nombre de poissons par foyer, payé sur ce qui reste une fois le foyer nourri, puis sur la réserve ; le don en plus se prend sur ce qui reste de la pêche, au plus une petite part ([0035](decisions/0035-un-du-fixe-par-foyer.md)).

« Comme mes voisins » reprend ce que ses voisins ont fait la saison passée. C'est une façon de choisir d'être coopérateur conditionnel sans que le mot soit prononcé.

Elle se change depuis un panneau, accessible à tout moment, et par les gestes pendant un chapitre : au grenier, le joueur voit sa prise, ce que mange son foyer et ce qui reste (« tu as pêché 11, ton foyer en mange 8, il en reste 3 ; le dû : 1 poisson »), et le nombre de poissons qu'il porte fixe la part du dû payée puis le don, qui deviennent sa ligne de conduite jusqu'au prochain changement. S'il ne va pas au grenier, son villageois suit sa ligne de conduite : oublier d'y aller n'est pas un choix. Même logique au lac avec le nombre de lancers. Le prototype en texte n'a pas de gestes : seulement le panneau et les moments.

S'il est chef, le joueur ne pêche ni ne porte rien au grenier pendant son mandat : sa ligne de conduite reprend à la fin. Il fixe le dû et les sanctions autorisées.

Sanctionner ne fait pas partie de la ligne de conduite : c'est une décision prise au cas par cas (moment 8), pour qu'elle ait un visage et un coût. Une ligne « toujours sanctionner » ferait du joueur un sanctionneur plus zélé que n'importe quel villageois du moteur.

## Les moments

« Moteur » dit ce qui existe déjà et ce qu'il faudrait ajouter (lettres renvoyant à la liste de la fin). Les moments liés à l'état du village reviennent au plus une fois toutes les quelques années : ce délai est propre au jeu, écrit dans sa configuration et affiché, puisqu'il décide quand le joueur peut changer d'avis.

### Premier chapitre : 15 ans, la première année adulte

**1. Chez le parent.** Au lancement. Récit : le village au bord du lac, les cabanes, le grenier qui garde ce qu'on y porte et nourrit ceux à qui il manque de quoi manger (et le chef), le dû en vigueur. Le joueur commence à 15 ans, l'âge adulte du moteur : il pêche dès sa première saison, avec une réserve vide. Moteur : le joueur naît enfant d'un villageois existant (D).

**2. Première pêche (15 ans).** Avant la première saison. Récit : on pêche d'abord de quoi nourrir son foyer, au-delà chacun choisit ; plus on pêche, plus le lac se vide ; en hiver, on prend moins. À la première saison, personne n'a encore pêché : le moment donne le niveau du lac, sans réplique. Geste : lancer sa ligne. Moteur : la modération du joueur vient de son choix (A).

**3. Le grenier (15 ans).** Juste après. Parle : le parent ou un voisin qui a eu un surplus, quand il y en a un. « Il me restait 12 une fois mon foyer nourri ; j'ai porté 2 au grenier, pour un dû de 1. Les voisins, entre 1 et 2. » Le dû en vigueur et ce que garde le grenier. Geste : porter des poissons au grenier. Moteur : A.

### Ouverture des chapitres suivants : 25, 35, 45 et 55 ans

**4. Dix ans ont passé.** Récit, en quelques phrases : les naissances et les morts dans sa famille (dont la mort du parent et ce qu'il a laissé : « Ta mère est morte à 61 ans. Sa réserve, 36, a été partagée entre ses 3 enfants : tu as reçu 12. »), les mauvaises années, les chefs et le dû qu'ils ont fixé, ce qu'est devenue sa réserve, la taille du village, le lac et le grenier. Moteur : existe.

**5. Ce qui a changé autour de toi.** Les voisins du joueur se comparent à ce qu'ils faisaient au chapitre précédent : « Je porte au grenier 1 poisson par saison, j'en portais 2 quand tu avais 25 ans. » ; « J'ai pêché 9 cette saison. Il y a dix ans j'en prenais 15. » Récit, sans prétendre que c'est grâce ou à cause du joueur : on montre ce que les voisins font et voient, le joueur fait le lien. C'est le retour principal du levier de l'exemple, et il peut montrer une érosion autant qu'une contagion, puisque l'imitation copie la réussite. Les nouveaux venus sont présentés par leurs liens (« le fils de Paul »), pour que la comparaison se lise. Moteur : voisinage (E).

**6. Tes enfants adultes (45 et 55 ans).** Parle : chaque enfant adulte, ou le plus âgé. « Je porte au grenier 1,5 poisson par saison. Autour de moi, on en porte 1 et 2. » Récit, sans choix : le joueur ne décide pas pour ses enfants. C'est là qu'il découvre qu'ils ressemblent au village plus qu'à lui. À 55 ans, il peut avoir des petits-enfants. Moteur : existe.

### Pendant un chapitre adulte

**7. Un voisin porte au grenier moins que le dû.** Quand un voisin du joueur paie nettement moins que le dû (au-delà de l'écart toléré, `sanctionGap`, compté en part du dû) plusieurs saisons de suite, qu'il ait pu payer ou non (les saisons sans dû ne comptent ni pour ni contre). Parle : un autre voisin. « Paul paie moins que le dû depuis plusieurs saisons : rien cette saison, quand le dû est de 2. » Choix : ne rien porter moi aussi, ne rien changer, et, si les sanctions sont autorisées au village, le sanctionner (moment 8). Moteur : A, et B pour la sanction. Version pêche : même moment quand la modération d'un voisin est nettement sous la moyenne. Sans dû, personne n'est en faute au grenier ; sans sanctions, le moment le dit (« les sanctions ne sont pas d'usage ») et rien n'oblige à payer le dû en entier : le jeu le laisse voir sans le commenter.

**8. Sanctionner.** Ouvert depuis le moment 7. « Le sanctionner te coûte 1 ; il perd 3. » Choix : oui, non. Moteur : une amende du joueur, aux mêmes conditions que celles des villageois (au grenier, cible sous le dû moins l'écart ; au lac, sous la moyenne moins l'écart ; plafond de la sanction graduée, coût et perte du registre) (B). Le joueur chef, qui ne pêche ni ne verse, peut sanctionner comme tout adulte.

**9. Un voisin a faim.** Quand un voisin du joueur passe une saison de faim, c'est-à-dire que le grenier n'a pas suffi à le secourir. Parle : ce voisin. « Je n'ai plus rien depuis deux saisons. » Le moment dit ce que fait le grenier et ce qu'il n'a pas pu faire : il nourrit d'abord le chef, puis ceux à qui il manque de quoi manger, au prorata quand il ne suffit pas ; ce qu'il a donné cette saison, ce qui manquait encore. Choix : porter beaucoup au grenier, ne rien changer. Ce qu'on y porte sert au secours des saisons suivantes, à qui en manquera : on ne peut aider un voisin qu'à travers le grenier. Moteur : A.

**10. Le secours.** Pas un moment : le bilan de la saison dit quand le grenier a secouru le foyer du joueur (« il te manquait de quoi manger : le grenier t'a secouru de 4 »), et quand il n'avait pas assez pour tous. Les voisins du bilan aussi (« secouru par le grenier »), ce qui laisse voir un foyer nombreux qui vit du secours sans le commenter. Moteur : existe.

**11. Le lac baisse.** Quand le stock est sous la moitié de la capacité, une fois par chapitre. Parle : un voisin. « J'ai pêché 9 cette saison ; mon foyer en mange 11. » Geste : lancer sa ligne, ou changer sa ligne de conduite. Moteur : A.

### Cartes : moments graves, qui interrompent le passage rapide

Ils peuvent aussi arriver pendant un chapitre ; entre deux chapitres, ils arrêtent l'accélération le temps de la carte, puis le temps repart.

**12. Tu as été sanctionné.** Quand le joueur reçoit une amende. Parle : celui qui l'a sanctionné. « Tu as porté au grenier 0, pour un dû de 2. Je t'ai fait perdre 3, ça m'a coûté 1. » Choix : changer ma ligne de conduite, ne rien changer. Moteur : existe (les villageois sanctionnent déjà le joueur) ; la peur du moteur ne s'applique pas au joueur, c'est lui qui décide (A).

**13. Tu as faim.** Quand il a manqué au joueur de quoi manger après le secours : sa réserve ne suffisait pas, et le grenier non plus. « Il te reste 0. Tu manges 8 par saison. Le grenier n'a pas pu donner à tous ce qui leur manquait. Après 4 saisons de faim, on meurt. » Choix : porter presque rien au grenier, pêcher tout ce que je peux, ne rien changer. S'il est chef, c'est un récit : il ne pêche pas, et le dû se change depuis le panneau des règles. Moteur : A.

**14. Tu pourrais avoir un enfant.** Quand le joueur est en âge fertile, puis à nouveau s'il a répondu « pas maintenant ». Il n'y a plus de condition de réserve ([0031](decisions/0031-village-de-pecheurs.md)) : le moment dit que l'enfant est une bouche à nourrir, 3 par saison jusqu'à ses 15 ans, pris sur la prise avant le surplus, puis sur la réserve, puis sur le secours du grenier. Choix : je veux des enfants, pas maintenant, jamais. Moteur : « je veux » laisse jouer la règle commune (une chance par an) ; « pas maintenant » et « jamais » l'empêchent (C). Le joueur peut refuser un enfant, il ne peut pas en forcer un. Les naissances elles-mêmes sont racontées à l'ouverture du chapitre suivant, ou sur le moment pendant un chapitre.

**15. Une mauvaise année.** Environ deux fois par vie en moyenne dans le prototype (une chance sur 25 chaque année), tirée de la graine, sans plafond : certaines vies n'en auront pas, d'autres trois. Parle : un voisin. « Le poisson se fait rare. J'ai pêché 6 cette saison ; mon foyer en mange 8. » Le moment dit combien on prend de moins et pendant combien de saisons, et ce que garde le grenier. Choix : porter presque rien au grenier, pêcher tout ce que je peux (au risque de vider le lac), porter beaucoup au grenier, ne rien changer. Moteur : une prise réduite pendant quelques saisons, avec sa fréquence, sa durée et sa force au registre (F, [0024](decisions/0024-secheresse-en-option.md) et [0031](decisions/0031-village-de-pecheurs.md)).

**16. Des nouveaux venus.** Une ou deux fois par vie dans le prototype (3 chances sur 100 chaque année), tirée de la graine. Récit pendant un chapitre, ligne de la décennie sinon : « 5 personnes venues d'ailleurs s'installent au bout du village : Mila, Tobe… Leurs maisons prolongent la rive. Comme tout le monde, elles pêcheront au lac, porteront au grenier une part de leur surplus, et le grenier les secourra s'il leur manque de quoi manger. » Pas de choix : le joueur ne décide pas de leur venue, et le jeu ne dit rien de leurs traits. Moteur : des villageois tirés comme ceux du départ (G, [0025](decisions/0025-nouveaux-venus-en-option.md)).

### Le chef

**17. Un nouveau chef.** Quand la place est libre (mort du chef ou fin de son mandat de 10 ans), le moteur tire l'un de trois chemins (l'âge, le revenu de l'année, ce qu'on a apporté au grenier dans l'année), puis le chef au sort parmi les trois premiers de ce chemin. Récit pendant un chapitre, ligne de la décennie sinon : « Berimi devient chef, par tirage au sort parmi les 3 personnes les plus âgées du village, pour 10 ans. Pendant son mandat, Berimi ne pêche pas : le grenier nourrit son foyer. Désormais, le dû est de 2 poissons par foyer, et les sanctions sont autorisées au grenier, pas au lac. » Moteur : un chef non joueur autorise chaque sanction avec une probabilité égale à sa disposition et fixe le dû à sa disposition × `dueAmountMax`, arrondi au poisson (H, [0026](decisions/0026-le-chef.md), [0027](decisions/0027-chemins-du-chef-equilibres.md), [0031](decisions/0031-village-de-pecheurs.md), [0035](decisions/0035-un-du-fixe-par-foyer.md)).

**18. Le village te choisit comme chef.** Carte : le temps s'arrête. « Le sort te désigne parmi les 3 personnes qui ont le plus gagné cette année. Le village te confie cette place pour 10 ans. » Le jeu dit que le chef ne pêche ni ne verse et que le grenier le nourrit, ce que garde le grenier, et le dû en vigueur. Deux cartes à la suite : le dû, de 0 au dû maximal par dixièmes ; puis les sanctions (au grenier et au lac, au grenier seulement, au lac seulement, aucune), avec leur coût. Pendant le mandat, le joueur peut changer d'avis depuis le panneau des règles. Ses saisons de chef se résument au bilan : ce que le grenier lui a donné, ce que font ses voisins ; il peut encore sanctionner (moment 8). Moteur : H.

### Fin de vie

**19. La mort.** Pendant un chapitre ou entre deux, par la vieillesse ou la faim. Récit : « Ta vie s'arrête à 52 ans. Ta réserve, 30, est partagée entre tes 2 enfants. » Puis le temps s'accélère et la chronique de l'après commence. Moteur : existe.

## Ce qui reste hors de cette liste

- **D'autres pouvoirs du chef** (d'autres règles de partage du grenier, des quotas de pêche, un officier de justice, l'accueil des nouveaux venus). Le chef du prototype ne décide que du dû et des sanctions ([0026](decisions/0026-le-chef.md), [0031](decisions/0031-village-de-pecheurs.md)).
- **Décider de l'arrivée de nouveaux venus**, par le chef ou par le village. Le moment 16 n'offre aucun choix : un choix d'accueil, ou des nouveaux venus aux traits différents de ceux du village, en ferait un tract ([0025](decisions/0025-nouveaux-venus-en-option.md)).
- **Donner à un voisin précis.** Le moteur n'a pas d'échanges à deux. Le moment 9 traduit la scène dans le modèle : on aide à travers le grenier ; une vraie aide directe demanderait une règle à sourcer.
- **Léguer au grenier avant de mourir.** Ce serait une manière simple de « laisser des ressources », mais la règle n'existe pas (la réserve va aux enfants ou se perd).

## Ce que le moteur doit gagner

A à D sont faits ([0022](decisions/0022-le-joueur-conduit-son-villageois.md)) ; E, F, G et H le sont en option, désactivés par défaut ([0023](decisions/0023-voisinage-en-option.md), [0024](decisions/0024-secheresse-en-option.md), [0025](decisions/0025-nouveaux-venus-en-option.md), [0026](decisions/0026-le-chef.md)).

- **A. Le joueur décide de sa conduite.** Sa part versée et sa modération viennent de sa ligne de conduite ou de ses gestes, pas de la règle de comportement, sans bruit et sans peur. La partie devient : graine, réglages et journal des choix ; rejouer le journal redonne la même partie. Déjà prévu par 0020, avec une fiche à part.
- **B. Le joueur sanctionne une cible précise**, une fois, aux conditions des autres villageois.
- **C. Le joueur peut refuser d'avoir des enfants.**
- **D. Le joueur commence à 15 ans, enfant d'un villageois existant**, au lieu d'arriver jeune adulte (règle `player` actuelle).
- **E. Le voisinage** : chacun observe ses voisins le long de la rive, pas tout le village. Prévu par 0020, avec sa fiche et la revérification des faits stylisés. Les moments 5, 7 et 9 en dépendent ; sans lui, « tes voisins » voudrait dire « tout le village ».
- **F. La sécheresse**, nouvelle règle tirée de la graine ; devenue la mauvaise année avec [0031](decisions/0031-village-de-pecheurs.md).
- **G. Les nouveaux venus**, tirés comme les villageois de départ.
- **H. Le chef**, qui décide des sanctions autorisées et, depuis [0031](decisions/0031-village-de-pecheurs.md), fixe le dû.

A, B, C et D ne touchent que le villageois du joueur : les faits stylisés, qui se jouent sans joueur, ne bougent pas. E, F, G et H changent le modèle de tous. Les chapitres, eux, ne demandent rien au moteur : le jeu décide seulement quand il calcule vite et quand il laisse le joueur agir.

## Points faibles à garder en tête

- **Le moment 5 est le seul vrai retour du levier de l'exemple**, et il dépend du voisinage (E). Sans lui, le joueur ne verra jamais que sa conduite compte.
- **Le rythme est un réglage caché du jeu.** Le délai entre deux moments et la place des chapitres décident combien de fois le joueur peut sanctionner ou changer d'avis. Ils ne touchent pas le moteur, mais ils pèsent sur la partie : ils doivent être affichés comme le reste.
- **Le joueur garde un avantage** : il ne fait pas d'erreurs (pas de bruit) et ne cède pas à la peur, contrairement aux villageois. C'est le sens même de « vivre sa vie », mais une comparaison entre sa lignée et les autres doit le dire.
- **Geste et ligne en mots ne parlent pas la même langue.** Le geste donne des poissons précis (le dû et un poisson de plus), la ligne de conduite des mots, dont « comme mes voisins », qui n'est pas une part fixe. Le panneau affichera la part choisie par le geste sous le mot le plus proche ; « comme mes voisins » ne s'obtient que depuis le panneau ou un dialogue. À éprouver sur le prototype.
- **Dix ans entre deux chapitres, c'est long.** Le village double ou triple, les voisins changent. Si les repères (sa maison, les maisons voisines, les liens de parenté) ne suffisent pas, l'ouverture de chapitre sera une liste d'inconnus.
- **La durée** : cinq chapitres d'un an, avec des saisons d'environ une minute, font une vingtaine de minutes, plus les cartes. À mesurer sur le premier chapitre.
- **Une vie peut être vide** si les moments liés à l'état du village se déclenchent peu (village calme, grand lac). À mesurer sur un prototype en texte avant de dessiner quoi que ce soit.
- **Les chapitres de chef sont pauvres.** Le chef ne pêche ni ne verse : ses saisons se résument au bilan, et ses seules décisions sont le dû, les sanctions autorisées et une sanction de temps en temps. Dix ans de mandat peuvent couvrir un chapitre entier. À éprouver, sans inventer de mécanique pour le remplir ([0031](decisions/0031-village-de-pecheurs.md), Conséquences).
- **« Pas maintenant » revient souvent.** Sans condition de réserve, le moment 14 revient tous les cinq ans du prototype, de 18 à 45 ans, et interrompt le passage rapide entre deux chapitres.

## Le jeu à pied en temps continu (fiche 0032, étape 5)

Dans le jeu à pied, le temps ne saute plus. Les moments des chapitres deviennent :

- **Les rendez-vous**, à 15 ans puis tous les cinq ans, à la place de l'ouverture des chapitres (moments 4, 5 et 6) : ce qui s'est passé depuis le précédent, l'état du village, ce que les voisins et les enfants portent au grenier. On peut y revoir sa ligne de conduite, et le chef ses règles.
- **Les saisons à pied**, à la place des chapitres adultes : les deux premières saisons d'adulte, la première saison de chef, et toute saison que le joueur choisit de vivre à pied. Les moments « pendant un chapitre » y ont lieu.
- **Les cartes graves** ne changent pas. La carte d'enfant revient une fois par rendez-vous au lieu d'une fois par chapitre. Une carte nouvelle laisse le joueur chef désigner son héritier.

### L'enfance : des récits

De la naissance à 15 ans, l'enfant ne décide rien : il apprend les règles du village en les voyant. Chaque récit vient une seule fois, la première fois que l'événement arrive dans la partie, et ne demande rien. Il s'affiche en bandeau, sans arrêter le temps ; le joueur met en pause s'il veut lire. Tous sont tirés de l'état du moteur :

| Récit | Quand | Ce qu'il dit |
|---|---|---|
| L'hiver | le premier hiver | le lac gèle, la pêche donne moins (`winterSeverity`) ; ceux qui ne pêchent pas assez mangent sur leur réserve, puis sur le grenier |
| Le dû | à 2 ans | qui est chef (le parent, le plus souvent) et le dû qu'il a fixé, ou qu'il n'y en a pas |
| Quelqu'un de son âge | à 4 ans | l'enfant du village le plus proche de son âge, à deux ans près |
| Une naissance | la première chez son parent | une bouche de plus dans la maison |
| Le secours | la première fois que le grenier secourt quelqu'un | ce que mange son foyer, et ce que le grenier lui a donné |
| Une sanction | la première vue, au grenier ou au lac | qui a fait payer qui, pour quelle faute, et ce que cela a coûté aux deux |
| Une mauvaise année | la première | pendant combien de saisons, et de combien la pêche baisse |
| Une mort de faim | la première | qui, à quel âge, après combien de saisons de faim |

Sur 40 enfances, 4,75 récits en moyenne : toutes voient l'hiver et apprennent le dû, 37 rencontrent quelqu'un de leur âge, une sur trois ou plus voit un secours, une sanction, une naissance ou une mauvaise année ; aucune n'a vu de mort de faim.

