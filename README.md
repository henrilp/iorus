# I or Us

Une fable philosophique jouable dans le navigateur sur la tension entre se préserver soi (I) et préserver le groupe (Us).

On règle le mélange de ces deux élans dans la population d'un village, on lance le temps, et on observe ce qui en émerge : richesse, inégalités, état de la nature, règles collectives. Pas de victoire, pas de morale : seulement des conséquences, et des questions.

- [Vision](docs/VISION.md) : le jeu complet, à long terme.
- [Spec v1](docs/SPEC-v1.md) : la première version jouable, « Le village ».
- [Décisions](docs/decisions/README.md) : pourquoi le modèle est ainsi et pas autrement.
- Labo en ligne : https://henrilp.github.io/iorus/
- Prototype en texte d'une vie : https://henrilp.github.io/iorus/vie/
- Le jeu (une vie à pied, ou un village à regarder) : https://henrilp.github.io/iorus/jeu/
- Pour les agents IA : [AGENTS.md](AGENTS.md).

## Développement

```bash
pnpm install
pnpm dev      # labo du moteur sur http://localhost:5173, prototype d'une vie sur /vie/, jeu sur /jeu/
pnpm test     # tests du moteur, dont les faits stylisés
pnpm robustness > robustesse.md   # quels faits tiennent quand on fait varier les paramètres
pnpm build
```

Le moteur de simulation vit dans `src/sim/`, sans aucune dépendance au rendu. La page `index.html` est un labo qui trace les indicateurs d'une partie complète ; `vie/index.html` est un prototype en texte d'une vie au village, qu'on peut rejouer depuis la passation (code dans `src/vie/`, fiches 0020, 0022 et 0032) ; `jeu/index.html` est le jeu (Phaser 4, code dans `src/game/`) : on peut y vivre une première vie guidée (fiche 0041) ou une vie à pied dans le village (fiche 0030), puis la revoir choix par choix et revenir à n'importe lequel (fiche 0034), la garder dans le navigateur et la partager par un lien (fiche 0043), ou régler un village et le regarder (fiche 0019).

Le site est déployé sur GitHub Pages à chaque push sur `main` (activer Pages avec la source « GitHub Actions » dans les réglages du dépôt).
