# 0043. Garder ses vies : dans le navigateur, et un lien pour les partager

- Statut : Acceptée
- Date : 2026-12-18
- Complète : [0034](0034-comparer-les-vies-d-une-graine.md) (les vies d'une graine, comparées le temps d'une visite)

## Contexte

Henri, le 2026-12-18 : « il faudrait un moyen de rejouer sa vie même si le jeu évolue ». En regardant le code, un manque plus simple est apparu : une vie n'était gardée nulle part. Le carnet des vies (`LifeBook`, fiche 0034) ne vivait que le temps d'une visite ; fermer l'onglet la perdait, même sans changer le jeu.

Deux étapes ont été proposées ; Henri a demandé la première :

1. garder les vies dans le navigateur, et pouvoir en partager une par un lien ;
2. plus tard, garder en ligne chaque version publiée du jeu, pour rouvrir une vie ancienne dans sa version.

Rejouer les mêmes gestes avec un moteur plus récent a été écarté : les gestes sont liés aux saisons vécues et aux cartes qui ont existé ; avec d'autres règles, ce ne serait plus la même vie.

## Options envisagées

Où garder les vies :

1. **Sur un serveur.** Écartée : le jeu n'a pas de serveur, et il faudrait des comptes, des données personnelles, une politique pour les garder.
2. **Dans le navigateur (`localStorage`)**, rien n'en sort sans que le joueur partage lui-même une vie.

Comment partager :

1. **Un fichier à télécharger.** Lourd sur un téléphone.
2. **Un lien** qui porte la vie après `#` : le `#` n'est jamais envoyé au serveur qui sert la page.

## Décision

- **Ce qui est gardé** : chaque vie, en cours ou finie, à chaque fin de saison, à chaque réponse à une carte et en quittant la page : sa graine, ses réglages, ses versions (moteur et vie à pied), ses gestes, son âge, ses faits de fin, et si elle a été jouée avec le guide. Une vie à peine commencée (la carte de naissance seule) ne l'est pas. Au plus 30 vies ; au-delà, les plus anciennes partent. Sans stockage (une navigation privée qui le refuse), le jeu marche, sans garder.
- **À l'accueil**, « Tes vies », sous la première vie guidée : graine, village, date, où en est la vie. Reprendre une vie en cours (elle se refait au bit près et continue sous le même nom) ; revoir une vie finie (sa chronique, sa frise, les vies de la graine) ; partager ; oublier, après confirmation.
- **Les vies finies d'une même graine se comparent d'une visite à l'autre** : le carnet de la fiche 0034 reprend celles du navigateur au début de chaque vie.
- **Une vie d'une version précédente** reste dans la liste avec ce qu'elle a été (ses faits de fin), marquée « version précédente du jeu », sans pouvoir la reprendre.
- **Partager** : un lien `…/jeu/#vie=<code>`, depuis l'accueil, le menu de la partie ou la frise de fin. Le code est le texte des gestes, compressé quand le navigateur le sait (deflate), en lettres, chiffres, `-` et `_` : une vie entière tient en quelques centaines de caractères. Le lien est copié si le navigateur le permet, et montré dans tous les cas.
- **Recevoir** : ouvrir le lien, ou coller le lien ou le code à l'accueil. La vie rejoint « Tes vies », marquée « partagée » ; si elle est de cette version, on la refait pour en connaître l'âge et les faits. Une vie déjà gardée ne l'est pas deux fois. Continuer une vie partagée en cours en fait une vie à soi, à côté de l'originale.

Les gestes s'écrivent en jetons (`src/game/core/lifeCode.ts`) ; le stockage reçoit son support en paramètre (`src/game/core/lifeStore.ts`) : ni l'un ni l'autre ne touche au DOM, et les tests en donnent un en mémoire. Le moteur ne change pas.

## Conséquences

- Fermer l'onglet ne perd plus une vie ; on peut montrer sa vie à quelqu'un, et comparer deux vies de la même graine, de deux joueurs.
- Les vies jouées avant cette fiche sont perdues : rien ne les gardait.
- Le menu de la partie arrête le temps quand il est ouvert, comme un panneau : sinon ses boutons étaient redessinés à chaque saison qui passe.
- Reste à faire (étape 2, non décidée) : garder en ligne chaque version publiée du jeu, une étiquette git par version et le CI qui reconstruit les versions gardées, pour rouvrir une vie ancienne dans sa version.
