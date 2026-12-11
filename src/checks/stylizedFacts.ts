/**
 * Faits stylisés : le moteur doit reproduire qualitativement des comportements
 * observés dans les expériences et la théorie (voir docs/SPEC-v1.md).
 * Ce fichier ne contient que des faits observés ; les choix de conception
 * vont dans calibrationHypotheses.ts.
 *
 * Chaque fait est défini une seule fois ici. Il est vérifié avec les paramètres par défaut
 * par stylized-facts.test.ts, et sous des paramètres modifiés par l'outil de robustesse.
 *
 * Depuis le village de pêcheurs (fiche 0031), seuls les faits sur le lac restent ici : ce sont ceux qui ont une
 * source sur une ressource commune. Les faits sur le grenier venaient de jeux de bien public à multiplicateur, alors
 * que le grenier est ici une assurance contre la faim ; ils sont devenus des hypothèses de calibrage.
 */
import { EGOISTS, FREE_RIDERS, GENEROUS, SIZE } from './compositions';
import { avgOver, type Check, years } from './helpers';

export { EGOISTS, FREE_RIDERS, GENEROUS, INFLUENCE } from './compositions';

export const STYLIZED_FACTS: Check[] = [
  {
    id: 'tragedie-des-communs',
    title: 'tragédie des communs : en accès libre, un village d’égoïstes surexploite le lac',
    // Hardin (1968), Gordon (1954) : en accès libre, chacun pêche pour soi et le stock tombe
    // sous le niveau qui donne la plus grande pêche durable (la moitié de la capacité en croissance logistique),
    // et bien plus bas qu'avec des pêcheurs modérés. Surexploitation ne veut pas dire extinction.
    basis: 'Hardin (1968), Gordon (1954)',
    run: (ctx) => {
      const egoists = ctx.runs({ size: SIZE, composition: EGOISTS }, 100);
      const generous = ctx.runs({ size: SIZE, composition: GENEROUS }, 100);
      return [
        {
          label: 'plus haut, sur les graines, du minimum du lac chez les égoïstes',
          value: Math.max(...egoists.map((h) => Math.min(...h.map((m) => m.lake)))),
          op: '<',
          threshold: 0.5,
        },
        {
          label: 'lac, années 40-60 : généreux − égoïstes',
          value: avgOver(generous, 'lake', ...years(40, 60)) - avgOver(egoists, 'lake', ...years(40, 60)),
          op: '>',
          threshold: 0.2,
        },
      ];
    },
  },
  {
    id: 'sanctions-surpeche',
    title: 'sanctions de la surpêche : le lac est mieux préservé',
    // Ostrom, Walker et Gardner : la possibilité de sanctionner réduit la surexploitation d'une ressource commune,
    // mais coûte presque autant qu'elle rapporte. Lu dans la version de conférence de 1991 ; chiffres de 1992 non vérifiés.
    // Mesuré sur les années 5 à 20 (fiche 0031, étape 3) : les naissances étant sans condition, un lac mieux tenu
    // nourrit plus d'enfants, et plus tard l'écart se perd dans la population. Ces années couvrent surtout le temps
    // où les enfants nés pendant la partie ne pêchent pas encore, comme les groupes de taille fixe des expériences.
    basis: 'Ostrom, Walker et Gardner (version de 1991, p. 34 ; article de 1992 non vérifié)',
    run: (ctx) => {
      const without = ctx.runs({ size: SIZE, composition: FREE_RIDERS }, 20);
      const withSanctions = ctx.runs({ size: SIZE, composition: FREE_RIDERS, params: { lakeSanctionsEnabled: true } }, 20);
      return [
        {
          label: 'lac, années 5-20 : avec − sans sanctions',
          value: avgOver(withSanctions, 'lake', ...years(5, 20)) - avgOver(without, 'lake', ...years(5, 20)),
          op: '>',
          threshold: 0.05,
        },
      ];
    },
  },
];
