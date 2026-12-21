# Décisions

Chaque fiche explique une décision importante : le problème, les options envisagées, ce qui a été choisi et pourquoi, et ce que ça implique. Le code dit ce qui est ; ces fiches disent pourquoi c'est ainsi et pas autrement.

Le format s'inspire des ADR (Architecture Decision Records, Michael Nygard) dans leur variante MADR, qui garde la trace des options écartées. C'est ce qu'un lecteur critique voudra voir.

## Règles

- Une fiche par décision, numérotée dans l'ordre (`NNNN-titre-court.md`).
- Une fiche acceptée ne se réécrit pas. Seule sa ligne de statut peut changer. Pour changer d'avis, on écrit une nouvelle fiche qui la remplace, et on met à jour le statut de l'ancienne (« Remplacée par NNNN »).
- La fiche est écrite au moment de la décision, dans le même commit que le changement, et ajoutée à l'index ci-dessous.
- Quand écrire une fiche : voir [AGENTS.md](../../AGENTS.md).

## Modèle

```markdown
# NNNN. Titre de la décision

- Statut : Proposée | Acceptée | Remplacée par [NNNN](NNNN-titre.md)
- Date : AAAA-MM-JJ

## Contexte

Le problème, les contraintes, ce qui a déclenché la décision.

## Options envisagées

1. Option A : ce qu'elle implique, pour et contre.
2. Option B : …

## Décision

L'option retenue et la raison principale.

## Conséquences

Ce qui devient plus facile, plus difficile, ce qu'il faudra surveiller.
```

## Index

| N° | Décision | Statut |
|---|---|---|
| [0001](0001-fable-sans-etiquette-politique.md) | Une fable sans étiquette politique ni argument d'autorité | Acceptée |
| [0002](0002-moteur-pur-deterministe.md) | Un moteur pur, déterministe et séparé du rendu | Acceptée, en partie remplacée par 0018 |
| [0003](0003-transparence-totale-du-moteur.md) | Transparence totale du moteur : registres, statuts, aucune constante cachée | Acceptée |
| [0004](0004-comportement-a-un-seul-trait.md) | Un seul trait I/Us, le suivi des autres dosé par la distance au centre | Remplacée par 0005 |
| [0005](0005-deux-traits-disposition-influencabilite.md) | Deux traits : disposition et influençabilité | Acceptée |
| [0006](0006-premier-calibrage.md) | Premier calibrage : survivre sans partager est possible, les enfants coûtent, l'étang peut renaître | Acceptée, en partie remplacée par 0010 et 0031 |
| [0007](0007-sanctions-limitees-au-grenier.md) | En v1, des sanctions informelles limitées au grenier | Acceptée, en partie remplacée par 0011, 0021 et 0031 |
| [0008](0008-imitation-de-la-reussite.md) | L'imitation copie la réussite, et seulement la disposition | Acceptée, en partie remplacée par 0014 |
| [0009](0009-publication-publique-adresse-anonyme.md) | Dépôt public, signé avec l'adresse anonyme GitHub | Acceptée |
| [0010](0010-peche-de-schaefer.md) | La pêche suit le modèle de Schaefer | Acceptée |
| [0011](0011-sanctions-de-la-surpeche.md) | Sanctions contre la surpêche, sur le modèle de celles du grenier | Acceptée, en partie remplacée par 0021 |
| [0012](0012-mesures-honnetes.md) | Des mesures qui ne trompent pas : revenus et patrimoine, répartition, profils | Acceptée |
| [0013](0013-outil-de-robustesse.md) | Un outil de robustesse : chaque fait est revérifié quand on fait varier les paramètres | Acceptée |
| [0014](0014-imitation-du-revenu.md) | L'imitation compare les revenus, pas les réserves | Acceptée |
| [0015](0015-modele-v1-fige.md) | Le modèle de la v1 est figé : ce qui reste, ce qui est reporté | Acceptée, en partie remplacée par 0028 |
| [0016](0016-taille-de-l-etang-au-choix.md) | La taille de l'étang est un réglage du joueur : grand ou petit | Acceptée, en partie remplacée par 0031 |
| [0017](0017-premieres-sources-verifiees.md) | Premières sources vérifiées : les chiffres de l'intro et quatre paramètres | Acceptée |
| [0018](0018-phaser-4.md) | Phaser 4 plutôt que Phaser 3 | Acceptée |
| [0019](0019-squelette-du-jeu.md) | Le squelette du jeu : une page à part, l'interface en HTML, le village en Phaser, une saison racontée après coup | Acceptée |
| [0020](0020-une-vie-puis-l-histoire.md) | Une vie, puis l'histoire : le joueur vit une vie au village, puis regarde ce qu'il en reste | Proposée |
| [0021](0021-sanctions-graduees.md) | Des sanctions graduées : la peine grandit avec la faute, pas avec la taille du village | Acceptée, en partie remplacée par 0031 |
| [0022](0022-le-joueur-conduit-son-villageois.md) | Le joueur conduit son villageois : ses choix remplacent la règle commune, et un journal permet de rejouer sa vie | Acceptée |
| [0023](0023-voisinage-en-option.md) | Le voisinage, en option : chacun peut n'observer que ses voisins sur l'anneau des maisons | Acceptée, en partie remplacée par 0031 |
| [0024](0024-secheresse-en-option.md) | La sécheresse, en option : une année où les champs donnent moitié moins, tirée de la graine | Acceptée, en partie remplacée par 0031 |
| [0025](0025-nouveaux-venus-en-option.md) | Des nouveaux venus, en option : tirés comme les villageois de départ, sans choix d'accueil | Acceptée, en partie remplacée par 0031 |
| [0026](0026-le-chef.md) | Le chef, en option : trois chemins tirés au hasard, et des règles qui lui survivent | Acceptée, en partie remplacée par 0027 et 0031 |
| [0027](0027-chemins-du-chef-equilibres.md) | Les chemins du chef rééquilibrés : le revenu plutôt que la réserve, et un tirage parmi les trois premiers | Acceptée |
| [0028](0028-la-nourriture-se-perd.md) | La nourriture se perd : 2 % de la réserve chaque saison | Remplacée par 0031 |
| [0029](0029-configuration-du-jeu.md) | La configuration du jeu en un seul endroit, revérifiée par l'outil de robustesse | Acceptée (valeurs à trancher) |
| [0030](0030-une-vie-a-pied.md) | Une vie à pied : les maisons sur l'anneau du moteur, la saison prévue sur une copie, des gestes qui fixent la ligne de conduite | Proposée, en partie remplacée par 0031 |
| [0031](0031-village-de-pecheurs.md) | Un village de pêcheurs au bord d'un lac : une seule nourriture, un grenier qui stocke, un dû fixé par le chef | Acceptée, en partie remplacée par 0035, 0036, 0037 et 0042 |
| [0032](0032-une-vie-enfant-du-chef.md) | Une vie en trente minutes : naître enfant du chef, un temps qui ne saute pas, un petit village, aucun but annoncé | Proposée ; 0039 en remplacerait le rythme ; 0046 en remplace les récits de l'enfance |
| [0033](0033-alea-par-cle.md) | Un aléa par clé : chaque tirage ne dépend que de la graine et de ce qu'il tire, pour qui et quand | Acceptée |
| [0034](0034-comparer-les-vies-d-une-graine.md) | Comparer les vies d'une graine : les gestes enregistrés, une frise à la fin, le même aléa dans tous les navigateurs | Proposée |
| [0035](0035-un-du-fixe-par-foyer.md) | Un dû fixe par foyer : un nombre de poissons par saison, payé sur ce qui reste après les repas, et un petit don libre en plus | Acceptée, en partie remplacée par 0036 |
| [0036](0036-sans-imprevu-des-comportements.md) | Sans imprévu des comportements : deux villageois aux mêmes traits et aux mêmes croyances font pareil | Acceptée |
| [0037](0037-ni-alea-de-peche-ni-variation-a-la-naissance.md) | Ni aléa de la pêche ni variation à la naissance | Acceptée |
| [0038](0038-ce-que-disent-les-villageois.md) | Ce que disent les villageois : des questions, des réponses tirées du moteur par un registre de tiers égaux, un visage en pixels | Acceptée, en partie remplacée par 0048 |
| [0039](0039-deux-plans-le-temps-qui-passe-et-la-journee-vecue.md) | Deux plans : le temps qui passe, vu d'en haut, et la journée vécue, où personne ne va plus vite que le joueur | Proposée, en partie remplacée par 0042, 0044 et 0046 |
| [0040](0040-ce-qu-un-foyer-peche.md) | Ce qu'un foyer pêche : ce qu'il lui faut (repas, dû, réserve d'hiver), plus un excès borné ; le poisson qui se perd | Proposée, en partie remplacée par 0042 |
| [0041](0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md) | La mort comme un moment : un cimetière, des enterrements vécus, un chemin rouge qui guide, l'intérieur du grenier et une première vie guidée | Acceptée, en partie remplacée par 0044 |
| [0042](0042-le-chef-peche-ce-qui-lui-manque.md) | Le chef pêche ce que le grenier ne lui donne pas, et une saison vécue sans pêcher ne rapporte rien | Acceptée |
| [0043](0043-garder-ses-vies.md) | Garder ses vies : dans le navigateur, et un lien pour les partager | Acceptée |
| [0044](0044-le-temps-qui-passe-vite-les-invitations-et-les-interieurs.md) | Le temps passe vite, on choisit ses journées (invitations, « Laisser passer ») ; la ligne de conduite s'apprend des gestes ; des intérieurs où l'on entre ; enterrer d'abord, dans un cimetière ouvert | Acceptée |
| [0045](0045-fonder-son-foyer.md) | Fonder son foyer : à la naissance d'un enfant, qui vit encore avec un autre adulte s'installe dans la maison vide la plus proche, sinon dans une maison neuve au bout de la rive | Acceptée |
| [0046](0046-les-regles-s-entendent-et-se-notent.md) | Les règles s'entendent et se notent : les villageois disent les règles du village, un carnet les garde ; le défilé de l'enfance sans bandeau ; l'hiver des 14 ans | Acceptée |
| [0047](0047-pas-de-mort-au-premier-manque.md) | On ne meurt pas au premier manque : sans délai entre manquer et mourir, la tragédie des communs disparaît | Acceptée |
| [0048](0048-la-faim-et-le-deuil-se-voient.md) | La faim et le deuil se voient et se disent : un visage en trois couches (âge, faim, émotion), la faim dite en premier, le deuil des voisins d'à côté, aucun signe au-dessus des têtes | Acceptée |
