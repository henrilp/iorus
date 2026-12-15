/**
 * Hypothèses de calibrage : ce ne sont pas des faits observés, mais des choix de conception
 * assumés, ou des comportements venus d'expériences qui ne portent pas sur ce que le moteur modélise.
 * Elles sont vérifiées pour qu'aucune modification des paramètres ne les change par accident.
 * Chacune doit être décrite dans la note des paramètres concernés (src/sim/paramSpec.ts).
 *
 * Fiche 0031, étape 2 : les faits sur le grenier (passager clandestin, sanctions, invasion) viennent de jeux de bien
 * public à multiplicateur ; ici, le grenier est une assurance contre la faim. Ils restent vérifiés, comme hypothèses.
 */
import { DEFAULT_PARAMS } from '../sim/params';
import { mean } from '../sim/metrics';
import { EGOISTS, FREE_RIDERS, GENEROUS, MIXED, SIZE } from './compositions';
import { avgOver, type Check, years } from './helpers';
import { bestEffort, collapseSize, lakeAlone } from './lake';

export const CALIBRATION_HYPOTHESES: Check[] = [
  {
    id: 'genereux',
    title: 'village généreux : la part versée reste élevée et le lac tient',
    basis: 'choix de conception, sans source (fiche 0031)',
    run: (ctx) => {
      const runs = ctx.runs({ size: SIZE, composition: GENEROUS }, 50);
      return [
        { label: 'part du dû payée, années 40-50', value: avgOver(runs, 'meanShare', ...years(40, 50)), op: '>', threshold: 0.7 },
        { label: 'lac, années 40-50', value: avgOver(runs, 'lake', ...years(40, 50)), op: '>', threshold: 0.5 },
      ];
    },
  },
  {
    id: 'passager-clandestin',
    title: 'passager clandestin : sans sanction, le don au grenier décline au fil des saisons',
    // Reformulé avec la fiche 0035 : le dû est un nombre de poissons, que presque tout le monde paie tant qu'il est
    // petit devant ce qu'on a ; ce qui est libre, et décline, c'est le don en plus du dû. La croyance porte sur l'écart
    // au dû (payer le dû vaut 0, le refuser compte en moins, le don en plus). Seuil inchangé.
    basis: 'Fehr et Gächter (2000, Tableau 3 ; 2002, p. 138), observé dans des jeux de bien public à multiplicateur, extrapolé au don au grenier (fiches 0031 et 0035)',
    run: (ctx) => {
      const runs = ctx.runs({ size: SIZE, composition: FREE_RIDERS }, 10);
      const start = avgOver(runs, 'meanGiftLevel', 0, 4);
      const end = avgOver(runs, 'meanGiftLevel', 36, 40);
      return [{ label: 'niveau du don : année 10 − année 1', value: end - start, op: '<', threshold: -0.1 }];
    },
  },
  {
    id: 'sanctions-du',
    title: 'sanctions au grenier : presque personne ne verse nettement moins que le dû',
    // Reformulé à l'étape 2 de la fiche 0031 : avec un dû, la peur pousse vers le dû et pas au-delà, si bien que
    // l'écart de part versée avec et sans sanctions est plafonné par le dû. On mesure donc la part de ceux qui ont un
    // surplus et en versent moins que le dû moins l'écart toléré. Sans sanctions, cette part vaut environ 0,16 : ce
    // sont les profiteurs (15 %). Le seuil de 0,1 sépare les deux cas ; c'est une proposition, à valider par Henri.
    basis: 'Fehr et Gächter (2000, Tableau 3 ; 2002, p. 138), extrapolé au grenier et au dû (fiche 0031)',
    run: (ctx) => {
      const runs = ctx.runs({ size: SIZE, composition: FREE_RIDERS, params: { sanctionsEnabled: true } }, 10);
      return [{ label: 'part sous le dû, année 10, avec sanctions', value: avgOver(runs, 'belowDue', 36, 40), op: '<', threshold: 0.1 }];
    },
  },
  {
    id: 'invasion',
    title: 'invasion : sans sanction, une minorité de profiteurs gagne la population au fil des générations',
    basis: 'choix de conception, sans source',
    run: (ctx) => {
      const runs = ctx.runs({ size: SIZE, composition: FREE_RIDERS }, 200);
      const start = avgOver(runs, 'meanDisposition', 0, 1);
      const end = avgOver(runs, 'meanDisposition', ...years(190, 200));
      return [{ label: 'disposition moyenne : années 190-200 − départ', value: end - start, op: '<', threshold: -0.2 }];
    },
  },
  {
    id: 'egoistes-survivent',
    title: 'un village d’égoïstes survit, plus petit qu’un village généreux',
    // Ce n'est plus une arithmétique garantie : depuis la fiche 0031, le lac peut s'effondrer et l'on peut mourir de
    // faim. C'est une conséquence mesurée des valeurs du lac (voir la note de consumption et de maxCatch) : vérifiée
    // pour qu'un changement de paramètre ne la fasse pas disparaître sans qu'on le voie.
    basis: 'note de consumption et de maxCatch',
    run: (ctx) => {
      const egoists = ctx.runs({ size: SIZE, composition: EGOISTS }, 100);
      const generous = ctx.runs({ size: SIZE, composition: GENEROUS }, 100);
      return [
        {
          label: 'plus petite population finale des égoïstes, sur les graines',
          value: Math.min(...egoists.map((h) => (h.length >= 100 * 4 ? (h.at(-1)?.population ?? 0) : 0))),
          op: '>',
          threshold: 0,
        },
        {
          label: 'population, années 90-100 : généreux − égoïstes',
          value: avgOver(generous, 'population', ...years(90, 100)) - avgOver(egoists, 'population', ...years(90, 100)),
          op: '>',
          threshold: 0,
        },
      ];
    },
  },
  {
    id: 'lac-nourrit',
    title: 'au départ, au meilleur effort commun, un adulte pêche de quoi manger et nourrir un enfant',
    basis: 'fiche 0031, cible 1 ; note de consumption ; calcul du lac seul',
    run: (ctx) => {
      const p = { ...DEFAULT_PARAMS, ...ctx.params };
      const best = bestEffort(p, SIZE, SIZE);
      return [
        {
          label: 'lac seul, prise par saison au meilleur effort, hiver compris − (repas + un enfant)',
          value: best.perFisher - (p.consumption + p.childConsumption),
          op: '>',
          threshold: 0,
        },
      ];
    },
  },
  {
    id: 'dilemme-du-lac',
    title: 'le dilemme du lac existe dès le départ : le plein effort de tous donne nettement moins que le meilleur effort commun',
    basis: 'fiche 0031, cible 2 ; note de maxCatch ; calcul du lac seul',
    run: (ctx) => {
      const p = { ...DEFAULT_PARAMS, ...ctx.params };
      const best = bestEffort(p, SIZE, SIZE);
      const full = lakeAlone(p, SIZE, SIZE, 1);
      return [
        {
          label: 'lac seul : prise au plein effort ÷ prise au meilleur effort',
          value: best.perFisher > 0 ? full.perFisher / best.perFisher : 1,
          op: '<',
          threshold: 0.9,
        },
      ];
    },
  },
  {
    id: 'surpeche-appauvrit',
    title: 'la surpêche appauvrit avant de tuer : le lac ne s’effondre qu’une fois le village grandi',
    basis: 'fiche 0031, cible 4 ; note de maxCatch ; calcul du lac seul',
    run: (ctx) => {
      const p = { ...DEFAULT_PARAMS, ...ctx.params };
      const full = lakeAlone(p, SIZE, SIZE, 1);
      return [
        { label: 'lac seul, au départ : prise par saison au plein effort de tous − repas', value: full.perFisher - p.consumption, op: '>', threshold: 0 },
        { label: 'lac seul : pêcheurs à plein effort qui vident le lac, en multiple du village de départ', value: collapseSize(p, SIZE), op: '>', threshold: 1.2 },
      ];
    },
  },
  {
    id: 'village-grandit',
    title: 'le village peut grandir',
    // Fiche 0031, cible 6 allégée : le jeu est un bac à sable. Famines, chutes et villages disparus sont permis et
    // mesurés par l'outil de robustesse, sans seuil.
    basis: 'fiche 0031, cible 6 ; note de birthProbability',
    run: (ctx) => {
      const runs = ctx.runs({ size: SIZE, composition: MIXED }, 150);
      return [
        {
          label: 'village mélangé, 150 ans : plus haute population ÷ départ, moyenne des graines',
          value: mean(runs.map((h) => Math.max(...h.map((m) => m.population)))) / SIZE,
          op: '>',
          threshold: 1.5,
        },
      ];
    },
  },
];
