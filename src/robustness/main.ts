/**
 * Outil de robustesse : quels résultats du modèle tiennent quand on fait varier les hypothèses ?
 * Lancé par `pnpm robustness` (voir scripts/robustness.mjs), qui écrit le rapport Markdown
 * sur la sortie standard, partie par partie dès que chacune est finie (un arrêt en cours de route ne perd que
 * la partie en cours), et la progression sur la sortie d'erreur.
 *
 * Options :
 *   --params a,b      ne balayer que ces paramètres
 *   --factors 0.5,2   facteurs appliqués aux valeurs par défaut (défaut : 0.5,0.75,1.5,2)
 *   --seeds 10        nombre de graines (défaut : 5, comme les tests ; au moins GAME_MIN_SEEDS pour la configuration du jeu)
 *   --only sweep,game ne produire que ces parties du rapport (une ou plusieurs, séparées par des virgules)
 *                    (sweep : valeurs par défaut du moteur ; game : configuration du jeu et voisinage, fiche 0029 ;
 *                    life : configuration de la vie jouée, fiche 0032 ;
 *                    lake : le lac seul et les indicateurs du village mélangé, fiche 0031)
 */
import { SIZE } from '../checks/compositions';
import { type Condition, holds, SEEDS } from '../checks/helpers';
import { GAME_CHECK_PARAMS, GAME_PARAMS, LIFE_CHECK_PARAMS, LIFE_PARAMS, LIFE_SIZE } from '../sim/gameConfig';
import type { SimParams } from '../sim/params';
import { PARAM_SPECS } from '../sim/paramSpec';
import { STATUS_LABELS } from '../sim/paramSpec';
import {
  LAKE_CAPACITIES,
  LAKE_RATIOS,
  LAKE_WINTERS,
  lakeCell,
  NEIGHBOR_COUNTS,
  VILLAGE_BIRTHS,
  VILLAGE_LAKES,
  VILLAGE_YEARS,
  villageIndicators,
  freeRiderIndicators,
} from './lake';
import { ALL_CHECKS, DEFAULT_FACTORS, evaluate, exclusions, sweep, sweepableParams, type Variation } from './sweep';

/**
 * La configuration du jeu et celle de la vie jouée se vérifient sur au moins 20 graines : sur 5, F1 et H1 y semblaient tenir et cassaient
 * sur 20 (fiche 0032, mesures du 2026-12-11).
 */
export const GAME_MIN_SEEDS = 20;

const num = (x: number, digits = 2) => x.toFixed(digits).replace('.', ',').replace('-', '−');
const factorLabel = (f: number) => `×${num(f, 2).replace(/,?0+$/, '')}`;
const statusLabel = (s: keyof typeof STATUS_LABELS) => STATUS_LABELS[s].fr;

function parseArgs(args: string[]) {
  const get = (name: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const seedCount = Number(get('seeds') ?? SEEDS.length);
  return {
    params: get('params')?.split(',') as (keyof SimParams)[] | undefined,
    factors: get('factors')?.split(',').map(Number) ?? DEFAULT_FACTORS,
    seeds: Array.from({ length: seedCount }, (_, i) => i + 1),
    only: get('only')?.split(',') as Part[] | undefined,
  };
}

type Part = 'sweep' | 'game' | 'life' | 'lake';
const PARTS: Part[] = ['sweep', 'game', 'life', 'lake'];

/** F1, F2… pour les faits, H1, H2… pour les hypothèses, dans l'ordre de `ALL_CHECKS`. */
function checkCodes(): string[] {
  const facts = ALL_CHECKS.filter((c) => c.kind === 'fait').length;
  return ALL_CHECKS.map(({ kind }, i) => (kind === 'fait' ? `F${i + 1}` : `H${i + 1 - facts}`));
}

function describeCondition(c: Condition): string {
  return `${c.label} = ${num(c.value)} (attendu ${c.op} ${num(c.threshold)})`;
}

function sweepReport(
  variations: Variation[],
  factors: number[],
  seeds: number[],
  base: Partial<SimParams> = {},
  heading = 'Balayage un paramètre à la fois',
  intro: string[] = [],
): string[] {
  const lines: string[] = [];
  const codes = checkCodes();
  const baseline = evaluate(base, seeds);
  const baseLabel = Object.keys(base).length === 0 ? 'Avec les valeurs par défaut' : 'Avec la configuration';

  lines.push(`## ${heading}`, '', ...intro);
  lines.push(
    `Chaque paramètre est multiplié par ${factors.map(factorLabel).join(', ')}, borné par les limites du registre et arrondi s'il est entier ; les autres gardent leur valeur de base. Une variation qui retombe sur la valeur de base ou sur une valeur déjà testée est sautée.`,
    '',
  );
  lines.push('Paramètres exclus :', '');
  for (const [k, why] of exclusions(base)) lines.push(`- \`${k}\` : ${why}.`);
  lines.push('', '### Vérifications', '');
  lines.push(`| Code | Vérification | ${baseLabel} | Marge | Casse sous |`, '|---|---|---|---|---|');
  ALL_CHECKS.forEach(({ check, kind }, i) => {
    const base = baseline[i]!;
    const broken = variations.filter((v) => !v.outcomes[i]!.ok).length;
    lines.push(
      `| ${codes[i]} | ${kind === 'fait' ? 'Fait' : 'Hypothèse'} : ${check.title} | ${base.ok ? 'tient' : '**casse**'} | ${num(base.margin)} | ${broken} / ${variations.length} variations |`,
    );
  });

  lines.push('', '### Matrice', '');
  lines.push(
    'Une ligne par variation. « ok » : la vérification tient ; « ✗ » : elle casse. La marge (entre parenthèses quand ça casse) est la distance au seuil de la condition la plus juste.',
    '',
  );
  lines.push(`| Paramètre | Statut | Valeur | ${codes.join(' | ')} |`, `|---|---|---|${codes.map(() => '---').join('|')}|`);
  for (const v of variations) {
    const cells = v.outcomes.map((o) => (o.ok ? 'ok' : `✗ (${num(o.margin)})`));
    lines.push(`| \`${v.param}\` | ${statusLabel(v.status)} | ${num(v.value, 3).replace(/,?0+$/, '')} (${factorLabel(v.factor)}) | ${cells.join(' | ')} |`);
  }

  lines.push('', '### Ce qui casse, en détail', '');
  ALL_CHECKS.forEach(({ check }, i) => {
    const broken = variations.filter((v) => !v.outcomes[i]!.ok);
    lines.push(`**${codes[i]}. ${check.title}**`, '');
    if (broken.length === 0) {
      const minMargin = Math.min(...variations.map((v) => v.outcomes[i]!.margin));
      lines.push(`Tient sous toutes les variations (marge la plus faible : ${num(minMargin)}).`, '');
      return;
    }
    for (const v of broken) {
      const failing = v.outcomes[i]!.conditions.filter((c) => !holds(c)).map(describeCondition);
      lines.push(`- \`${v.param}\` = ${num(v.value, 3).replace(/,?0+$/, '')} (${factorLabel(v.factor)}, ${statusLabel(v.status)}) : ${failing.join(' ; ')}`);
    }
    lines.push('');
  });
  return lines;
}

function lakeReport(seeds: number[], progress: (message: string) => void): string[] {
  const lines: string[] = ['## Le lac seul', ''];
  lines.push(
    `Calcul sans le moteur (src/checks/lake.ts) : ${30} pêcheurs au même effort, sans aléa ni enfants, 300 ans, moyenne des 20 dernières années ; les autres paramètres gardent leur valeur par défaut. Les prises sont par saison, hiver compris. Ce sont les conditions des hypothèses « le lac nourrit », « dilemme du lac » et « la surpêche appauvrit » :`,
    '',
    '- nourrit : prise au meilleur effort − (repas + un enfant), > 0 ;',
    '- dilemme : prise au plein effort ÷ prise au meilleur effort, < 0,9 ;',
    '- plein effort : prise au plein effort de tous − repas, > 0 ;',
    '- effondrement : pêcheurs à plein effort qui vident le lac, en multiple du village de départ, > 1,2.',
    '',
    '| Hiver | Capacité / villageois | Pêche max | Rapport | Meilleur effort | Nourrit | Dilemme | Plein effort | Effondrement |',
    '|---|---|---|---|---|---|---|---|---|',
  );
  const mark = (ok: boolean, text: string) => (ok ? text : `**${text}**`);
  for (const winterSeverity of LAKE_WINTERS) {
    for (const capacity of LAKE_CAPACITIES) {
      for (const ratio of LAKE_RATIOS) {
        const c = lakeCell({ winterSeverity, lakeCapacityPerVillager: capacity, maxCatch: Math.round(capacity * ratio) });
        const all = c.feeds > 0 && c.dilemma < 0.9 && c.fullFeeds > 0 && c.collapse > 1.2;
        lines.push(
          `| ${num(winterSeverity)} | ${capacity} | ${c.maxCatch}${all ? ' ★' : ''} | ${num(c.maxCatch / capacity)} | ${num(c.bestEffort)} | ${mark(c.feeds > 0, num(c.feeds, 1))} | ${mark(c.dilemma < 0.9, num(c.dilemma))} | ${mark(c.fullFeeds > 0, num(c.fullFeeds, 1))} | ${mark(c.collapse > 1.2, num(c.collapse))} |`,
        );
      }
    }
  }
  lines.push('', '★ : les quatre conditions tiennent. En gras : la condition casse.', '');
  lines.push(
    'À pêche maximale égale (40), la taille du lac change aussi le moment où le dilemme apparaît :',
    '',
    '| Capacité / villageois | Meilleur effort | Nourrit | Dilemme | Plein effort | Effondrement |',
    '|---|---|---|---|---|---|',
  );
  for (const capacity of VILLAGE_LAKES) {
    const c = lakeCell({ lakeCapacityPerVillager: capacity });
    lines.push(`| ${capacity} | ${num(c.bestEffort)} | ${num(c.feeds, 1)} | ${num(c.dilemma)} | ${num(c.fullFeeds, 1)} | ${num(c.collapse)} |`);
  }
  lines.push('');

  lines.push('## Le village mélangé : indicateurs, sans seuil', '');
  lines.push(
    `Village mélangé de ${30} (disposition 0,5 ± 0,2), ${VILLAGE_YEARS} ans, ${seeds.length} graines. Le jeu est un bac à sable : famines, chutes et villages disparus sont permis ; ils sont montrés ici, sans seuil (fiche 0031). Croissance : plus haute population ÷ départ (moyenne). Chute : plus forte baisse depuis le plus haut (pire graine). Grenier vide : part des hivers où le grenier n’a pas couvert tout le secours.`,
    '',
  );
  for (const [label, base] of [
    ['Valeurs par défaut', {}],
    ['Configuration du jeu (chef compris)', GAME_PARAMS],
  ] as const) {
    lines.push(`### ${label}`, '');
    lines.push(
      '| Lac | Natalité | Croissance | Disparus | Morts de faim / partie | Chute | Lac moyen | Grenier vide |',
      '|---|---|---|---|---|---|---|---|',
    );
    for (const lakeCapacityPerVillager of VILLAGE_LAKES) {
      for (const birthProbability of VILLAGE_BIRTHS) {
        progress(`\rvillage mélangé, ${label.toLowerCase()} : lac ${lakeCapacityPerVillager}, natalité ${birthProbability}   `);
        const r = villageIndicators({ ...base, lakeCapacityPerVillager, birthProbability }, seeds);
        lines.push(
          `| ${lakeCapacityPerVillager} | ${num(birthProbability)} | ${num(r.growth)} | ${r.extinct}/${r.seeds} | ${num(r.starved, 1)} | ${num(r.worstDrop)} | ${num(r.lake)} | ${num(r.winterUncovered)} |`,
        );
      }
    }
    lines.push('');
  }

  lines.push('## Les profiteurs au grenier : indicateur, sans seuil', '');
  lines.push(
    `L’ancienne cible 3 de la fiche 0031 : celui qui ne verse rien et pêche comme les autres passe-t-il l’hiver sur sa propre réserve ? Village de ${SIZE} à 15 % de profiteurs (disposition 0, insensibles aux autres), ${VILLAGE_YEARS} ans, ${seeds.length} graines. Les profiteurs de départ sont comparés aux autres pêcheurs (leurs enfants comptent parmi les autres), chez les adultes sans enfant à charge. Hivers avec secours : part de leurs hivers où il leur a fallu du secours ou où ils ont eu faim ; entre parenthèses, le nombre d’hivers des profiteurs. Dû payé : poissons du dû payés ÷ poissons dus, sur toute la partie. Mesuré par profil, et non par geste : dans un village mélangé, celui qui paie moins que le dû est surtout celui qui a peu de marge (fiche 0035).`,
    '',
    '| Réglage | Hivers avec secours : profiteurs | Les autres | Dû payé : profiteurs | Les autres |',
    '|---|---|---|---|---|',
  );
  for (const [label, base] of [
    ['Valeurs par défaut', {}],
    ['Valeurs par défaut, sanctions au grenier', { sanctionsEnabled: true }],
    ['Configuration du jeu (sans le chef)', GAME_CHECK_PARAMS],
    ['Configuration du jeu, sanctions au grenier', { ...GAME_CHECK_PARAMS, sanctionsEnabled: true }],
  ] as const) {
    progress(`\rprofiteurs au grenier : ${label.toLowerCase()}   `);
    const { riders, others } = freeRiderIndicators(base, seeds);
    lines.push(`| ${label} | ${num(riders.helped)} (${riders.winters}) | ${num(others.helped)} | ${num(riders.paidShare)} | ${num(others.paidShare)} |`);
  }
  lines.push('');
  progress('\n');
  return lines;
}

function neighborReport(seeds: number[], progress: (message: string) => void): string[] {
  const lines: string[] = ['## Le voisinage dans la configuration du jeu', ''];
  lines.push(
    'La question ouverte de la fiche 0029 : combien de voisins chacun observe. Toutes les vérifications, avec la configuration du jeu (sans le chef, comme plus haut), pour plusieurs nombres de voisins observés ; 0 : tout le village. Chaque case : la marge (négative et en gras quand la vérification casse).',
    '',
  );
  const codes = checkCodes();
  lines.push(`| Voisins | ${codes.join(' | ')} |`, `|---|${codes.map(() => '---').join('|')}|`);
  for (const observedNeighbors of NEIGHBOR_COUNTS) {
    progress(`\rvoisinage : ${observedNeighbors}   `);
    const outcomes = evaluate({ ...GAME_CHECK_PARAMS, observedNeighbors }, seeds);
    lines.push(`| ${observedNeighbors} | ${outcomes.map((o) => (o.ok ? num(o.margin) : `**${num(o.margin)}**`)).join(' | ')} |`);
  }
  progress('\n');
  lines.push('', 'Codes :', '');
  ALL_CHECKS.forEach(({ check, kind }, i) => lines.push(`- ${codes[i]} (${kind}) : ${check.title}.`));
  lines.push('');
  return lines;
}

/**
 * Produit le rapport. `write` reçoit chaque partie dès qu'elle est finie, `progress` des messages d'avancement
 * (le module reste sans dépendance à Node).
 */
export function main(argv: string[], write: (part: string) => void, progress: (message: string) => void = () => {}): void {
  const opts = parseArgs(argv);
  const unknown = opts.only?.filter((part) => !PARTS.includes(part));
  if (unknown?.length) throw new Error(`--only : partie inconnue ${unknown.join(', ')} (attendu : ${PARTS.join(', ')})`);
  const wanted = (part: Part) => opts.only === undefined || opts.only.includes(part);
  const started = Date.now();
  let lines: string[] = ['# Robustesse du modèle', ''];
  /** Écrit ce qui est prêt, pour qu'un arrêt ne perde que la partie en cours. */
  const flush = () => {
    write(lines.join('\n') + '\n');
    lines = [];
  };
  lines.push(
    `Graines : ${opts.seeds.length}, et au moins ${GAME_MIN_SEEDS} pour la configuration du jeu et celle de la vie jouée. Les vérifications sont exactement celles des tests (src/checks/), avec les mêmes seuils.`,
    '',
  );

  flush();

  if (wanted('sweep')) {
    const params = opts.params ?? sweepableParams();
    const variations = sweep(params, opts.factors, opts.seeds, (done, total) => {
      progress(`\rbalayage : ${done}/${total}${done === total ? '\n' : ''}`);
    });
    lines.push(...sweepReport(variations, opts.factors, opts.seeds));
    flush();
  }
  // La configuration du jeu et celle de la vie jouée se vérifient sur au moins GAME_MIN_SEEDS graines.
  const configSeeds =
    opts.seeds.length >= GAME_MIN_SEEDS ? opts.seeds : Array.from({ length: GAME_MIN_SEEDS }, (_, i) => i + 1);
  const show = (k: keyof SimParams, v: unknown) =>
    `${PARAM_SPECS[k].label.fr} = ${typeof v === 'boolean' ? (v ? 'oui' : 'non') : num(Number(v), 3).replace(/,?0+$/, '')}`;
  const configSweep = (base: Partial<SimParams>, label: string) =>
    sweep(
      opts.params ?? sweepableParams(base),
      opts.factors,
      configSeeds,
      (done, total) => progress(`\r${label} : ${done}/${total}${done === total ? '\n' : ''}`),
      base,
    );
  if (wanted('game')) {
    const base = GAME_CHECK_PARAMS;
    const variations = configSweep(base, 'configuration du jeu');
    const intro = [
      `La configuration du jeu (src/sim/gameConfig.ts, fiche 0029) : ${(Object.entries(GAME_PARAMS) as [keyof SimParams, unknown][]).map(([k, v]) => show(k, v)).join(' ; ')}.`,
      '',
      'Les vérifications l’appliquent toutes, sauf le chef : les faits sur les sanctions comparent un village avec et sans sanctions fixées d’avance, qu’un chef changerait en cours de partie. Chaque vérification garde ses propres réglages (composition, sanctions), qui l’emportent.',
      '',
      `Graines : ${configSeeds.length}.`,
      '',
    ];
    lines.push(...sweepReport(variations, opts.factors, configSeeds, base, 'Avec la configuration du jeu', intro));
    flush();
    lines.push(...neighborReport(configSeeds, progress));
    flush();
  }
  if (wanted('life')) {
    const base = LIFE_CHECK_PARAMS;
    const variations = configSweep(base, 'configuration de la vie jouée');
    const intro = [
      `La configuration de la vie jouée (src/sim/gameConfig.ts, fiche 0032) : ${(Object.entries(LIFE_PARAMS) as [keyof SimParams, unknown][]).map(([k, v]) => show(k, v)).join(' ; ')}.`,
      '',
      `Comme pour la configuration du jeu, les vérifications l’appliquent toutes sauf le chef (la chefferie héréditaire n’a donc pas d’effet ici), et chacune garde ses propres réglages. Elles gardent aussi leur village de 30 adultes, et non les ${LIFE_SIZE} de la vie jouée : un si petit village ne permet pas de voir les faits, que le hasard démographique noie (fiche 0032).`,
      '',
      `Graines : ${configSeeds.length}.`,
      '',
    ];
    lines.push(...sweepReport(variations, opts.factors, configSeeds, base, 'Avec la configuration de la vie jouée', intro));
    flush();
  }
  if (wanted('lake')) {
    lines.push(...lakeReport(opts.seeds, progress));
    flush();
  }
  progress(`terminé en ${Math.round((Date.now() - started) / 1000)} s\n`);
}
