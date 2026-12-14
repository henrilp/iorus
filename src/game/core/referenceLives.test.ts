/**
 * Les vies de référence (fiche 0034) : des vies enregistrées, gardées dans `reference-lives.json`, avec l'empreinte
 * exacte de l'état du moteur à la fin. Elles doivent se rejouer au bit près.
 *
 * Si ce test échoue, un changement a modifié des parties : c'est peut-être voulu (une règle, une valeur par défaut, le
 * rythme de la vie à pied), mais alors les vies enregistrées ne se comparent plus. Augmenter `ENGINE_VERSION`
 * (`src/sim/version.ts`) ou `WALK_VERSION` (`walk.ts`), puis refaire les références :
 *   UPDATE_REFERENCES=1 pnpm vitest run src/game/core/referenceLives.test.ts
 */
import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, LIFE_PARAMS, LIFE_SIZE, stateFingerprint } from '../../sim';
import SAVED from './reference-lives.json';
import { LIFE_PACING, WALK_VERSION, WalkSession, type LifeSettings, type LifeTrace } from './walk';

interface Reference {
  name: string;
  trace: LifeTrace;
  fingerprint: string;
}

const MIX = { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } } as const;
const FREE = { mode: 'twoGroups', shareA: 0.15, groupA: { disposition: 0, influence: 0 }, groupB: { disposition: 0.6, influence: 0.7 } } as const;

/** Les vies jouées : la vie jouée du jeu (fiche 0032) sur deux villages, et une vie où le joueur sanctionne. */
const CASES: { name: string; settings: LifeSettings; style: number }[] = [
  { name: 'village mêlé, graine 7', settings: { seed: 7, size: LIFE_SIZE, composition: MIX, params: { ...LIFE_PARAMS } }, style: 0 },
  { name: 'village de profiteurs, graine 42', settings: { seed: 42, size: LIFE_SIZE, composition: FREE, params: { ...LIFE_PARAMS } }, style: 1 },
  {
    name: 'sanctions autorisées, graine 3',
    settings: { seed: 3, size: LIFE_SIZE, composition: MIX, params: { ...LIFE_PARAMS, sanctionsEnabled: true, lakeSanctionsEnabled: true } },
    style: 2,
  },
];

/**
 * Un joueur scripté, déterministe, qui fait de tout : il vit des saisons à pied, lance et porte au grenier des quantités
 * qui varient, répond aux cartes, change sa ligne de conduite, sanctionne, fixe des règles de chef, désigne un héritier.
 * `steps` découpe chaque saison en pas de temps, comme le ferait une autre vitesse : la vie ne doit pas en dépendre.
 */
function play(settings: LifeSettings, style: number, steps = 1): WalkSession {
  const s = new WalkSession(settings);
  let turn = 0;
  for (let guard = 0; guard < 20_000 && s.phase !== 'over'; guard++) {
    turn++;
    const card = s.cards[0];
    if (card) {
      const pick = (id: string) => card.choices.find((c) => c.id === id);
      const k = (turn + style) % card.choices.length;
      let choice = pick('go') ?? pick('epilogue');
      if (card.id === 'child') choice = pick(style === 1 ? 'later' : 'yes');
      else if (card.id === 'chief' || card.id === 'chiefRules' || card.id === 'heir') choice = card.choices[k];
      else if (card.id === 'hunger' || card.id === 'sanctioned') choice = pick(turn % 2 === 0 ? 'conduct' : 'keep') ?? card.choices.at(-1);
      else if (card.id === 'rendezvous') choice = card.choices[turn % card.choices.length];
      s.resolve(choice ?? card.choices.at(-1)!);
      if (choice?.id === 'conduct') s.setConduct({ share: ((turn + style) % 5) / 5, restraint: turn % 2 === 0 ? 'neighbors' : 0.4 });
      if (choice?.id === 'rules') s.setRules(turn % 2 === 1, style === 2, ((turn + style) % 6) / 10);
      continue;
    }
    if (s.playerAdult && turn % 5 === style) s.walkThisSeason();
    if (s.canFish()) s.fish((turn * 3 + style) % (LIFE_PACING.maxCasts + 1));
    if (s.canGive()) s.give(Math.round((s.surplusFish * ((turn + style) % 4)) / 3));
    if (style === 2) {
      for (const v of s.adults()) {
        const action = s.talk(v.id)?.actions[0];
        if (action) {
          action.run();
          break;
        }
      }
    }
    if (s.playerIsChief && turn % 7 === 0) s.setRules(turn % 2 === 0, style === 2, ((turn + style) % 5) / 10);
    const season = s.sim.state.season;
    const dt = s.seasonMs / steps;
    for (let n = 0; n < steps && s.phase === 'alive' && s.cards.length === 0 && s.sim.state.season === season; n++) s.tick(dt);
    if (s.walking && s.cards.length === 0 && s.sim.state.season === season) s.sleep();
  }
  expect(s.phase).toBe('over');
  return s;
}

/** Refait les références sur demande (voir plus haut), sinon lit celles du dépôt. */
async function references(): Promise<Reference[]> {
  const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
  if (!env.UPDATE_REFERENCES) return SAVED as Reference[];
  const refs = CASES.map(({ name, settings, style }) => {
    const s = play(settings, style);
    return { name, trace: s.trace(), fingerprint: stateFingerprint(s.sim) };
  });
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as { writeFileSync(file: URL, text: string): void };
  fs.writeFileSync(new URL('./reference-lives.json', import.meta.url), JSON.stringify(refs, null, 1) + '\n');
  return refs;
}

const REFERENCES = await references();

describe('les vies de référence se rejouent au bit près', () => {
  it('il y a une vie de référence par cas, enregistrée avec le moteur et la vie à pied actuels', () => {
    expect(REFERENCES.map((r) => r.name)).toEqual(CASES.map((c) => c.name));
    for (const r of REFERENCES) {
      expect(r.trace.engine, `${r.name} : version du moteur`).toBe(ENGINE_VERSION);
      expect(r.trace.walk, `${r.name} : version de la vie à pied`).toBe(WALK_VERSION);
      expect(r.trace.inputs.length).toBeGreaterThan(50);
    }
  });

  for (const r of REFERENCES) {
    it(`${r.name} : les gestes enregistrés refont exactement le même état`, () => {
      const s = WalkSession.fromTrace(r.trace);
      expect(s.phase).toBe('over');
      expect(stateFingerprint(s.sim)).toBe(r.fingerprint);
      expect(s.trace().inputs).toEqual(r.trace.inputs);
    });
  }

  it('les vies de référence font de tout : lancers, grenier, cartes, conduite, règles, sanctions', () => {
    const kinds = new Set(REFERENCES.flatMap((r) => r.trace.inputs.map((i) => i.kind)));
    expect([...kinds].sort()).toEqual(['conduct', 'fish', 'give', 'resolve', 'rules', 'sanction', 'season', 'walk']);
  });
});

describe('le déterminisme d’une vie à pied', () => {
  const { settings, style } = CASES[2]!;
  const whole = play(settings, style);
  const trace = whole.trace();

  it('la vitesse ne change rien : une saison en un pas ou en cent donne la même vie', () => {
    const slow = play(settings, style, 100);
    expect(slow.trace().inputs).toEqual(trace.inputs);
    expect(stateFingerprint(slow.sim)).toBe(stateFingerprint(whole.sim));
  });

  it('revenir à n’importe quel geste puis refaire les mêmes donne la même vie', () => {
    for (const k of [0, 1, Math.floor(trace.inputs.length / 3), Math.floor((2 * trace.inputs.length) / 3), trace.inputs.length - 1]) {
      const partial = WalkSession.fromTrace(trace, k);
      expect(partial.trace().inputs).toEqual(trace.inputs.slice(0, k));
      const rest = WalkSession.fromTrace({ ...partial.trace(), inputs: [...partial.trace().inputs, ...trace.inputs.slice(k)] });
      expect(stateFingerprint(rest.sim), `reprise au geste ${k}`).toBe(stateFingerprint(whole.sim));
    }
  });

  it('la frise garde chaque geste, avec son âge, dans l’ordre', () => {
    const marks = whole.timeline();
    expect(marks.map((m) => m.index)).toEqual(trace.inputs.map((_, i) => i));
    for (let i = 1; i < marks.length; i++) expect(marks[i]!.season).toBeGreaterThanOrEqual(marks[i - 1]!.season);
    expect(marks.filter((m) => m.input.kind === 'resolve').every((m) => m.card !== undefined)).toBe(true);
  });

  it('une vie d’une autre version est refusée', () => {
    expect(() => WalkSession.fromTrace({ ...trace, engine: ENGINE_VERSION + 1 })).toThrow();
    expect(() => WalkSession.fromTrace({ ...trace, walk: WALK_VERSION + 1 })).toThrow();
  });

  it('les faits de la fin sont là, les mêmes d’une vie à l’autre', () => {
    expect(whole.facts?.length).toBeGreaterThan(5);
    expect(WalkSession.fromTrace(trace).facts).toEqual(whole.facts);
  });
});
