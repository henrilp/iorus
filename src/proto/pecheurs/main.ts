/**
 * Rapport du prototype de mesure du village de pêcheurs (fiche 0031). Lancé par `pnpm pecheurs`
 * (scripts/pecheurs.mjs) : rapport Markdown sur la sortie standard, progression sur la sortie d'erreur.
 *
 * Options :
 *   --seeds 5          nombre de graines (défaut : 5, comme les tests du moteur)
 *   --only lac|recherche|faits|trajectoires   une seule partie
 */
import { mean } from '../../sim/metrics';
import {
  avg,
  bestEffort,
  collapseEffort,
  facts,
  lakeTargets,
  MIXED,
  runs,
  simTargets,
  SIZE,
  type Target,
  targetHolds,
} from './measure';
import { FISHER_DEFAULTS, type FisherParams } from './model';

const num = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',').replace('-', '−') : '∞');
const cell = (t: Target) => (t.indicator ? num(t.value) : `${targetHolds(t) ? 'ok' : '✗'} ${num(t.value)}`);

function lakeSection(): string[] {
  const lines = ['## 1. Le lac seul', ''];
  lines.push(
    `Calcul déterministe : ${SIZE} pêcheurs au même effort, sans aléa ni enfants, 300 ans, moyenne des 20 dernières années ; croissance ${num(FISHER_DEFAULTS.lakeGrowth)}, repas ${FISHER_DEFAULTS.consumption}, un enfant ${FISHER_DEFAULTS.childConsumption}. Les prises sont par saison, hiver compris.`,
    '',
    '- C1 : prise au meilleur effort commun − (repas + un enfant), > 0.',
    '- C2 : prise au plein effort ÷ prise au meilleur effort, < 0,9 (seuil proposé).',
    '- C4a : prise au plein effort de tous − repas, > 0 (la surpêche appauvrit sans affamer au départ).',
    '- C4b : pêcheurs à plein effort qui vident le lac, en multiple du village de départ, > 1,2 (seuil proposé).',
    '',
    '| Hiver | Capacité / villageois | Pêche max | Rapport | Meilleur effort | C1 | C2 | C4a | C4b | Effort qui vide le lac |',
    '|---|---|---|---|---|---|---|---|---|---|',
  );
  for (const winterSeverity of [0, 0.25, 0.5]) {
    for (const cap of [160, 200, 240]) {
      for (const ratio of [0.15, 0.18, 0.2, 0.22, 0.25]) {
        const params = { winterSeverity, lakeCapacityPerVillager: cap, maxCatch: Math.round(cap * ratio) };
        const p = { ...FISHER_DEFAULTS, ...params };
        const ts = lakeTargets(params);
        const all = ts.every(targetHolds) ? ' ★' : '';
        lines.push(
          `| ${num(winterSeverity)} | ${cap} | ${params.maxCatch}${all} | ${num(params.maxCatch / cap)} | ${num(bestEffort(p, SIZE).effort)} | ${ts.map(cell).join(' | ')} | ${num(collapseEffort(p, SIZE))} |`,
        );
      }
    }
  }
  lines.push('', '★ : les quatre cibles du lac tiennent.', '');
  return lines;
}

/** Les réglages essayés par la recherche ; tout le reste garde les valeurs du prototype. */
function searchGrid(): Partial<FisherParams>[] {
  const grid: Partial<FisherParams>[] = [];
  for (const [lakeCapacityPerVillager, maxCatch, winterSeverity] of [
    [200, 40, 0.5],
    [240, 48, 0.5],
    [200, 36, 0.25],
  ] as const) {
    for (const birthProbability of [0.04, 0.05, 0.06]) {
      // Sans sanctions, le dû ne change rien : on le mesure avec les sanctions du grenier.
      for (const dueRate of [0, 0.3, 0.6]) {
        grid.push({ lakeCapacityPerVillager, maxCatch, winterSeverity, birthProbability, dueRate, sanctionsEnabled: dueRate > 0 });
      }
    }
  }
  return grid;
}

function searchSection(seeds: number[], progress: (m: string) => void): string[] {
  const lines = ['## 2. Recherche : les cibles qui demandent le village entier', ''];
  lines.push(
    `Village mélangé (disposition 0,5 ± 0,2, influençabilité 0,7 ± 0,15), ${SIZE} au départ, ${seeds.length} graines, sans chef. Trois lacs qui tiennent les cibles du lac, trois natalités, trois dus (avec les sanctions du grenier quand le dû n'est pas nul). Le dépassement suivi d'une famine est voulu : la chute et les morts de faim sont des indicateurs, sans seuil.`,
    '',
    '- C3 : part des hivers d’adultes sans enfant qui n’ont rien versé de l’année où il a fallu du secours, années 1-20, < 0,1.',
    '- C5 : part des hivers où le grenier n’a pas couvert tout le secours, années 1-20, < 0,1.',
    '- C6a : plus haute population ÷ départ, > 1,5 (le village peut grandir ; une partie n’a pas à être stable).',
    '- I0 : part des graines où le village disparaît ; I1 : plus forte chute depuis le plus haut, pire graine ; I2 : morts de faim par partie ; I3 : part des morts dues à la faim.',
    '',
    '| Lac (cap., max, hiver) | Natalité | Dû | C3 | C5 | C6a | I0 | I1 | I2 | I3 | Tient |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  );
  const grid = searchGrid();
  let done = 0;
  let best: { params: Partial<FisherParams>; held: number } | undefined;
  for (const params of grid) {
    const ts = simTargets(params, seeds);
    const goals = ts.filter((t) => !t.indicator);
    const held = goals.filter(targetHolds).length;
    if (!best || held > best.held) best = { params, held };
    lines.push(
      `| ${params.lakeCapacityPerVillager}, ${params.maxCatch}, ${num(params.winterSeverity ?? 0)} | ${num(params.birthProbability ?? 0)} | ${num(params.dueRate ?? 0, 1)} | ${ts.map(cell).join(' | ')} | ${held}/${goals.length} |`,
    );
    progress(`\rrecherche : ${++done}/${grid.length}${done === grid.length ? '\n' : ''}`);
  }
  lines.push('', `Meilleur réglage : ${best ? JSON.stringify(best.params) : '—'} (${best?.held ?? 0} cibles tenues).`, '');
  return lines;
}

/** Les réglages montrés en détail : le lac de l'exemple de la fiche corrigé pour l'hiver, avec chaque règle de naissance. */
const SHOWN: { label: string; params: Partial<FisherParams> }[] = [
  { label: 'effort = 1 − modération (fiche), natalité 0,05', params: { lakeCapacityPerVillager: 200, maxCatch: 40, birthProbability: 0.05, restraintAboveNeed: false } },
  { label: 'besoin d’abord, natalité 0,05', params: { lakeCapacityPerVillager: 200, maxCatch: 40, birthProbability: 0.05, restraintAboveNeed: true } },
  { label: 'besoin d’abord, natalité 0,05, sanctions et dû 0,6', params: { lakeCapacityPerVillager: 200, maxCatch: 40, birthProbability: 0.05, sanctionsEnabled: true, dueRate: 0.6 } },
];

function factsSection(seeds: number[], progress: (m: string) => void): string[] {
  const lines = ['## 3. Les faits stylisés du moteur, transposés', ''];
  lines.push(
    'Mêmes scénarios et mêmes seuils que src/checks/, lus dans le modèle de la fiche : la part versée devient la part du surplus, l’étang devient le lac. Le dû est celui du prototype (0,3) : les sanctions du grenier visent ceux qui versent moins que 0,2.',
    '',
  );
  const results = SHOWN.map((s) => {
    progress(`faits : ${s.label}\n`);
    return facts(s.params, seeds);
  });
  lines.push(`| Code | Mesure | Seuil | ${SHOWN.map((s) => s.label).join(' | ')} |`, `|---|---|---|${SHOWN.map(() => '---').join('|')}|`);
  results[0]!.forEach((t, i) => {
    lines.push(`| ${t.id} | ${t.title} : ${t.label} | ${t.op} ${num(t.threshold)} | ${results.map((r) => cell(r[i]!)).join(' | ')} |`);
  });
  lines.push('');
  return lines;
}

function trajectorySection(seeds: number[]): string[] {
  const lines = ['## 4. Trajectoires du village mélangé', ''];
  lines.push('Moyennes sur les graines, une ligne toutes les 10 années : population, adultes, lac, prise moyenne par saison, grenier, personnes affamées par an, effort moyen.', '');
  for (const s of SHOWN) {
    const rs = runs(s.params, MIXED, 150, seeds);
    lines.push(`### ${s.label}`, '', '| Année | Population | Adultes | Lac | Prise | Grenier | Affamés / an | Effort |', '|---|---|---|---|---|---|---|---|');
    for (let y = 0; y < 150; y += 10) {
      const hungry = mean(rs.map((h) => h.filter((m) => m.year === y).reduce((a, m) => a + m.hungry, 0)));
      lines.push(
        `| ${y + 1} | ${num(avg(rs, (m) => m.population, y, y + 1), 0)} | ${num(avg(rs, (m) => m.adults, y, y + 1), 0)} | ${num(avg(rs, (m) => m.lake, y, y + 1))} | ${num(avg(rs, (m) => m.meanCatch, y, y + 1), 1)} | ${num(avg(rs, (m) => m.granary, y, y + 1), 0)} | ${num(hungry, 0)} | ${num(avg(rs, (m) => m.meanEffort, y, y + 1))} |`,
      );
    }
    lines.push('');
  }
  return lines;
}

export function main(argv: string[], progress: (message: string) => void = () => {}): string {
  const get = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const seeds = Array.from({ length: Number(get('seeds') ?? 5) }, (_, i) => i + 1);
  const only = get('only');
  const started = Date.now();
  const lines = ['# Village de pêcheurs : mesures du prototype (fiche 0031)', ''];
  lines.push(
    'Prototype à part du moteur publié (src/proto/pecheurs/). Les seuils marqués « proposé » ne sont pas dans la fiche : ils sont à confirmer ou corriger.',
    '',
  );
  if (!only || only === 'lac') lines.push(...lakeSection());
  if (!only || only === 'recherche') lines.push(...searchSection(seeds, progress));
  if (!only || only === 'faits') lines.push(...factsSection(seeds, progress));
  if (!only || only === 'trajectoires') lines.push(...trajectorySection(seeds));
  progress(`terminé en ${Math.round((Date.now() - started) / 1000)} s\n`);
  return lines.join('\n');
}
