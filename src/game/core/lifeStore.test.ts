import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION, LIFE_PARAMS, LIFE_SIZE, stateFingerprint } from '../../sim';
import { decodeInputs, encodeInputs, lifeCode, readLifeCode } from './lifeCode';
import { LifeStore, MAX_LIVES, playable, type LifeStorage, type SavedLife } from './lifeStore';
import { WalkSession, type LifeSettings, type WalkInput } from './walk';

const MIX = { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } } as const;
const SETTINGS: LifeSettings = { seed: 579, size: LIFE_SIZE, composition: MIX, params: { ...LIFE_PARAMS } };

/** Un stockage en mémoire, comme celui du navigateur. */
function memory(): LifeStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

/** Une vie jouée un moment : des saisons, des cartes, une journée à pied, des gestes. */
function played(seasons: number): WalkSession {
  const s = new WalkSession(SETTINGS);
  for (let i = 0; i < seasons && s.phase === 'alive'; i++) {
    for (let g = 0; s.cards.length > 0 && g < 20; g++) s.resolve(s.cards[0]!.choices.at(-1)!);
    if (s.phase !== 'alive') break;
    if (s.playerAdult && i % 7 === 0) s.walkThisSeason();
    if (s.canFish()) s.fish(i % 4);
    if (s.canGive()) s.give(1);
    if (i % 11 === 0 && s.playerAdult) s.setConduct({ share: 0.5, restraint: 'neighbors' });
    s.endFuneral();
    s.sleep();
  }
  return s;
}

const life = (id: string, savedAt: number, s: WalkSession): SavedLife => ({
  id,
  savedAt,
  trace: s.trace(),
  guided: false,
  ageYears: s.ageYears,
  over: s.phase === 'over',
  facts: s.facts,
  resumedAt: s.resumedAt,
  shared: false,
});

describe('garder ses vies (fiche 0043)', () => {
  it('les gestes s’écrivent en jetons et se relisent à l’identique', () => {
    const inputs: WalkInput[] = [
      { kind: 'season' },
      { kind: 'season' },
      { kind: 'resolve', choice: 'due-2' },
      { kind: 'walk' },
      { kind: 'fish', casts: 3 },
      { kind: 'give', fish: 2 },
      { kind: 'conduct', change: { share: 0.5, gift: 0, restraint: 'neighbors', children: true } },
      { kind: 'rules', granary: true, lake: false, due: 0.3 },
      { kind: 'sanction', targetId: 12, domain: 'lake' },
      { kind: 'funeral' },
      { kind: 'fast' },
      { kind: 'hear', fact: 'sanctionGranary', by: 7 },
      { kind: 'season' },
    ];
    expect(encodeInputs(inputs)).toContain('s2;');
    expect(decodeInputs(encodeInputs(inputs))).toEqual(inputs);
    expect(() => decodeInputs('x1')).toThrow();
    expect(() => decodeInputs('hnothing.3')).toThrow();
  });

  it('une vie gardée se refait au bit près, et se reprend là où elle était', () => {
    const s = played(160);
    const store = new LifeStore(memory());
    store.save(life('a', 1, s));
    const back = store.get('a')!;
    expect(back.trace).toEqual(s.trace());
    expect(playable(back)).toBe(true);
    const again = WalkSession.fromTrace(back.trace);
    expect(stateFingerprint(again.sim)).toBe(stateFingerprint(s.sim));
    expect(again.ageYears).toBe(s.ageYears);
  });

  it('le code d’une vie se relit à l’identique, et un code abîmé est refusé', async () => {
    const s = played(120);
    const code = await lifeCode(s.trace());
    expect(code).toMatch(/^[zp][A-Za-z0-9_-]+$/);
    expect(await readLifeCode(code)).toEqual(s.trace());
    await expect(readLifeCode(`${code.slice(0, 20)}!!`)).rejects.toThrow();
  });

  it('au plus MAX_LIVES vies, les plus récentes ; une vie abîmée n’empêche pas de lire les autres', () => {
    const mem = memory();
    const store = new LifeStore(mem);
    const s = played(8);
    for (let i = 0; i < MAX_LIVES + 5; i++) store.save(life(`v${i}`, i, s));
    const lives = store.list();
    expect(lives).toHaveLength(MAX_LIVES);
    expect(lives[0]!.id).toBe(`v${MAX_LIVES + 4}`);
    const raw = JSON.parse(mem.data.get('iorus.lives.v1')!) as { trace: { inputs: string } }[];
    raw[0]!.trace.inputs = 'x';
    mem.data.set('iorus.lives.v1', JSON.stringify(raw));
    expect(store.list()).toHaveLength(MAX_LIVES - 1);
    store.remove(`v${MAX_LIVES + 3}`);
    expect(store.list()).toHaveLength(MAX_LIVES - 2);
  });

  it('une vie d’une version précédente reste lisible, mais ne se refait pas', () => {
    const s = played(8);
    const store = new LifeStore(memory());
    store.save({ ...life('old', 1, s), trace: { ...s.trace(), engine: ENGINE_VERSION - 1 } });
    const old = store.get('old')!;
    expect(playable(old)).toBe(false);
    expect(() => WalkSession.fromTrace(old.trace)).toThrow();
  });

  it('sans stockage (navigation privée), rien ne casse', () => {
    const store = new LifeStore(null);
    expect(store.save(life('a', 1, played(2)))).toBe(false);
    expect(store.list()).toEqual([]);
  });
});
