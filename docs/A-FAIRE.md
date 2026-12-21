# À faire plus tard

Pistes notées par Henri, à ne pas commencer sans lui. Chacune, si elle change le modèle, demandera une fiche de décision, la mise à jour du registre (`src/sim/rules.ts`) et `pnpm robustness` avant et après.

## Modèle

- **La mort de faim est binaire.** Aujourd'hui, on meurt après `starvationSeasons` saisons de faim d'affilée (4, soit un an), et une saison compte comme une saison de faim qu'il manque 0,1 poisson ou tout le repas. C'est trop dur pour un petit manque et trop doux pour une famine complète. « Manque = mort » a été essayé et écarté (fiche [0047](decisions/0047-pas-de-mort-au-premier-manque.md)) : sans délai entre manquer et mourir, la tragédie des communs disparaît. Une autre règle devra garder un délai.
- **Une sanction ne devrait pas détruire de poisson.** Aujourd'hui, l'amende retirée au fautif et le coût payé par le sanctionneur disparaissent. Proposition d'Henri : le coût et l'amende reviennent au grenier. À mesurer : le grenier devient alors plus riche quand on sanctionne, ce qui change l'intérêt de sanctionner et peut-être les faits F et les hypothèses H qui portent sur les sanctions.

## Jeu

- **Le chef enquête.** Le chef pourrait tenir compte de qui donne quoi au grenier pour repérer les tricheurs (jeu d'enquête), noté dans la fiche [0041](decisions/0041-la-mort-comme-un-moment-et-une-premiere-vie-guidee.md).
- **Archiver chaque version publiée** pour rouvrir une vie gardée dans la version où elle a été jouée (étape 2 de la fiche [0043](decisions/0043-garder-ses-vies.md)).
