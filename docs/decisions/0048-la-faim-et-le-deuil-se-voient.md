# 0048. La faim et le deuil se voient et se disent : un visage en trois couches

- Statut : Acceptée
- Date : 2026-12-21
- Remplace en partie : [0038](0038-ce-que-disent-les-villageois.md) (le visage et ses expressions)
- Complète : [0041](0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md) (le deuil), [0047](0047-pas-de-mort-au-premier-manque.md) (le délai entre manquer et mourir)

## Contexte

La fiche 0047 garde quatre saisons de faim avant la mort. Ce délai n'a de sens pour le joueur que s'il voit qui a faim. Or la faim était dite en dernier, après la pêche et la réserve, avec la même phrase à la première saison et à la dernière ; le visage, en 24 pixels, la montrait à peine, et rien ne la montrait sur la carte.

Henri, le 2026-12-21 : « il faut que "tel personnage a faim" soit visible dans le jeu. quand on lui parle, "comment ça va ?" devrait traduire son état de faim. Aussi, peut-on améliorer le visuel des visages des personnages ? » Il cite la jeunesse et la vieillesse, la faim, la tristesse (« parent ou voisin mort »).

## Options envisagées

Pour le visage :

1. **Une humeur unique**, comme dans la fiche 0038 (faim, sinon amende, sinon neutre). Écartée : un affamé en deuil ne pouvait montrer qu'une chose.
2. **Trois couches indépendantes** : l'âge, la faim, l'émotion. Retenue.

Pour la définition : 24, 48 et 96 pixels. À 48, Henri ne trouvait pas la colère. À 96, le dessin fait la taille de son cadre dans la boîte de dialogue.

Pour la colère : contenue (bouche pincée) ou intense (dents serrées, joues rouges). Henri a choisi l'intense. Une seule suffit : elle n'a qu'une cause dans le jeu, une amende reçue la saison dernière.

## Décision

**Le visage** a trois couches, tirées de l'état du villageois dans le moteur, par une seule fonction (`faceFor`) pour la boîte de dialogue, le bandeau et les cartes :

- l'âge : enfant, adulte, ancien à partir de 45 ans ;
- la faim, en trois degrés comptés depuis la fin (`hungerLevel`) : au troisième, une saison de faim de plus le tue. Le degré suit donc `starvationSeasons`, sans autre seuil ;
- l'émotion : triste s'il est en deuil, sinon en colère s'il a eu une amende la saison dernière, sinon neutre.

**« Comment ça va ? »** dit la faim en premier, une phrase par degré, puis le deuil, puis la saison et la réserve. La dernière phrase dit le fait : « Une saison de plus sans manger, et je meurs. »

**Le deuil** s'étend, pendant un an, à ceux qui vivaient sous le même toit que le mort et dans les deux maisons d'à côté, le jour de sa mort. La famille passe d'abord, puis la maison, puis les voisins. « À côté » a le sens de la fiche 0041, où les voisins de maison viennent à l'enterrement.

**Sur la carte, aucun signe au-dessus des têtes.** Un bol vide au-dessus des affamés a été essayé ; Henri l'a écarté le 2026-12-21 (« je n'aime pas le bol vide flottant. tant pis il faudra demander »), puis tous les autres (« rien au-dessus de la tête »). Disparaissent donc la marque rouge d'une amende, l'œil au-dessus des voisins observés et la flèche jaune au-dessus du joueur, sur la carte comme dans les pièces. Le nom d'un villageois proche s'affiche toujours : c'est ce qui dit à qui l'on va parler.

**Le blond presque blanc** des jeunes devient un blond doré, sur la carte et sur les portraits : il se confondait avec les cheveux d'un ancien.

L'aide dit d'où vient chaque expression.

## Conséquences

- Rien ne change dans le moteur ni dans le sens d'un geste : les vies enregistrées se rejouent à l'identique.
- Ces visages restent rares, donc parlants. Mesuré sur huit vies avec les réglages de la vie jouée : environ 6 % des visages sont tristes (dont près des deux tiers pour un voisin), 3 % en colère, 2 % affamés.
- Un villageois en deuil qui a reçu une amende montre sa tristesse ; sa colère ne se lit que dans son salut et dans sa réponse sur les sanctions.
- Une amende ne se voit plus de loin. Elle se lit sur le visage, dans le salut et dans la réponse sur les sanctions ; dans le village regardé, sur la fiche d'un villageois.
- Les voisins observés se lisent dans le panneau du voisinage et dans la boîte de dialogue. Le joueur se reconnaît à sa tunique rouge, que personne d'autre ne porte.
- Le premier degré de faim reste discret sur les peaux les plus foncées ; la phrase le dit.
- Qui ne parle à personne peut ne pas voir venir une mort de faim. C'est une raison de plus d'aller vers les gens.
