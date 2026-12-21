import { describe, expect, it } from 'vitest';
import { DICTIONARIES } from '../../i18n';
import { DEFAULT_PARAMS, GAME_PARAMS, canonicalJson } from '../../sim';
import { SCALES, cannotPayMore, fearFactor, hungerLevel, paymentKey, say, third } from './speech';
import { WalkSession, type LifeSettings } from './walk';

const SETTINGS: LifeSettings = {
  seed: 11,
  size: 30,
  composition: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  params: { ...GAME_PARAMS, sanctionsEnabled: true, lakeSanctionsEnabled: true },
};

function closeCards(s: WalkSession): void {
  while (s.cards.length > 0) s.resolve(s.cards[0]!.choices.at(-1)!);
}

function endSeason(s: WalkSession): void {
  if (s.walking) s.sleep();
  else s.tick(s.seasonMs);
}

const answer = (s: WalkSession, id: number, q: string) => s.talk(id)?.questions.find((x) => x.id === q)?.answer ?? null;

describe('le registre des paroles (fiche 0038)', () => {
  it('coupe chaque grandeur en trois tiers égaux', () => {
    expect([0, 0.33, 1 / 3, 0.5, 0.66, 2 / 3, 1].map(third)).toEqual([0, 0, 1, 1, 1, 2, 2]);
  });

  it('chaque échelle a trois phrases distinctes, en français et en anglais', () => {
    for (const s of SCALES) {
      expect(new Set(s.words).size).toBe(3);
      for (const k of [...s.words, s.what]) {
        expect(DICTIONARIES.fr[k], k).toBeTruthy();
        expect(DICTIONARIES.en[k], k).toBeTruthy();
      }
    }
  });

  it('compte les degrés de faim depuis la fin : au dernier, une saison de plus le tue (fiche 0048)', () => {
    expect([0, 1, 2, 3, 4].map((n) => hungerLevel(n, { starvationSeasons: 4 }))).toEqual([0, 1, 2, 3, 3]);
    expect([1, 2, 3, 4, 5].map((n) => hungerLevel(n, { starvationSeasons: 6 }))).toEqual([1, 1, 1, 2, 3]);
    expect(hungerLevel(1, { starvationSeasons: 2 })).toBe(3);
  });

  it('« Comment ça va ? » dit la faim en premier, et elle se voit sur le visage (fiche 0048)', () => {
    const s = new WalkSession(SETTINGS);
    s.tick(s.seasonMs);
    closeCards(s);
    for (const role of ['child', 'adult', 'chief'] as const) {
      const v = s.sim.state.villagers.find((o) => o.id !== s.playerId && s.roleOf(o) === role);
      if (!v) continue;
      for (const n of [1, 2, 3] as const) {
        v.hungerSeasons = n;
        expect(answer(s, v.id, 'how')![0]!.key).toBe(`life.talk.hungry${n}`);
        expect(s.talk(v.id)!.face.hunger).toBe(n);
        expect(s.faceOf(v.id)).toEqual(s.talk(v.id)!.face);
      }
      v.hungerSeasons = 0;
      expect(answer(s, v.id, 'how')!.some((l) => l.key.startsWith('life.talk.hungry'))).toBe(false);
      expect(s.talk(v.id)!.face.hunger).toBe(0);
    }
  });

  it('une amende met en colère la saison qui suit (fiche 0048)', () => {
    const s = new WalkSession(SETTINGS);
    s.tick(s.seasonMs);
    closeCards(s);
    const v = s.sim.state.villagers.find((o) => o.id !== s.playerId && s.roleOf(o) === 'adult' && s.faceOf(o.id)!.emotion !== 'sad')!;
    v.last.sanctionsReceived = 1;
    expect(s.faceOf(v.id)!.emotion).toBe('angry');
    v.last.sanctionsReceived = 0;
    v.last.lakeSanctionsReceived = 0;
    expect(s.faceOf(v.id)!.emotion).toBe('neutral');
  });

  it('dit ce qu’il paie du dû : tout, une partie, rien, et le don', () => {
    expect(paymentKey({ owed: 2, paid: 2, gift: 0 })).toBe('life.speech.paid.all');
    expect(paymentKey({ owed: 2, paid: 2, gift: 0.2 })).toBe('life.speech.paid.allGift');
    expect(paymentKey({ owed: 2, paid: 1.2, gift: 0 })).toBe('life.speech.paid.part');
    expect(paymentKey({ owed: 2, paid: 0, gift: 0 })).toBe('life.speech.paid.none');
    expect(paymentKey({ owed: 0, paid: 0, gift: 0 })).toBe('life.speech.paid.noDue');
    expect(cannotPayMore({ owed: 2, paid: 1, payable: 1 })).toBe(true);
    expect(cannotPayMore({ owed: 2, paid: 0.5, payable: 1 })).toBe(false);
    expect(cannotPayMore({ owed: 2, paid: 2, payable: 2 })).toBe(false);
  });

  it('la peur dite est celle qui agit dans le moteur, saturée à 1', () => {
    const p = DEFAULT_PARAMS;
    expect(fearFactor(0, p)).toBe(0);
    expect(fearFactor(p.fearSaturation / 2, p)).toBeCloseTo(0.5, 12);
    expect(fearFactor(10 * p.fearSaturation, p)).toBe(1);
  });
});

describe('ce que disent les villageois, face au moteur', () => {
  it('ce qu’ils disent d’eux-mêmes au grenier et au lac est ce que le moteur leur fait faire à la fin de la saison', () => {
    const s = new WalkSession(SETTINGS);
    let checked = 0;
    for (let season = 0; season < 12 && s.phase === 'alive'; season++) {
      closeCards(s);
      const said = new Map<number, { granary: string; lake: string }>();
      for (const v of s.adults()) {
        if (v.id === s.playerId || !s.forecastOf(v.id)?.actor) continue;
        said.set(v.id, { granary: answer(s, v.id, 'granary')![0]!.key, lake: answer(s, v.id, 'lake')![0]!.key });
      }
      endSeason(s);
      for (const v of s.sim.state.villagers) {
        const words = said.get(v.id);
        if (!words) continue;
        expect(words.granary, `villageois ${v.id}`).toBe(paymentKey(v.last));
        expect(words.lake, `villageois ${v.id}`).toBe(say('restraint', v.last.restraint).key);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('ce qu’ils disent des autres et de leur peur, c’est leur croyance et leur peur du moment', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    for (const v of s.adults()) {
      if (v.id === s.playerId || !s.forecastOf(v.id)?.actor) continue;
      expect(answer(s, v.id, 'granary')!.map((l) => l.key)).toContain(say('beliefShare', v.beliefShare).key);
      expect(answer(s, v.id, 'lake')!.map((l) => l.key)).toContain(say('beliefRestraint', v.beliefRestraint).key);
      expect(answer(s, v.id, 'granary')!.map((l) => l.key)).toContain(say('tone', v.influence).key);
      expect(answer(s, v.id, 'sanctions')!.map((l) => l.key)).toContain(say('fearGranary', fearFactor(v.fearGranary, s.p)).key);
    }
  });

  it('« Tu me regardes ? » n’est proposé qu’à ceux dont la croyance change selon ce que fait le joueur', () => {
    // Deux fois la même saison, le joueur au plus généreux puis au moins : ceux qui l'observent croient autre chose.
    const run = (generous: boolean) => {
      const s = new WalkSession(SETTINGS);
      closeCards(s);
      s.setConduct(generous ? { share: 1, gift: 1, restraint: 1 } : { share: 0, gift: 0, restraint: 0 });
      return s;
    };
    const a = run(true);
    const b = run(false);
    const asked = new Set(a.adults().filter((v) => answer(a, v.id, 'watch') !== null).map((v) => v.id));
    expect(asked.size).toBeGreaterThan(0);
    endSeason(a);
    endSeason(b);
    const changed = new Set<number>();
    for (const v of a.sim.state.villagers) {
      const w = b.byId(v.id);
      if (w && v.id !== a.playerId && Math.abs(v.beliefRestraint - w.beliefRestraint) > 1e-12) changed.add(v.id);
    }
    expect([...asked].sort()).toEqual([...changed].sort());
  });

  it('parler ne change rien à la partie', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    const before = canonicalJson(s.sim.state);
    for (const v of s.sim.state.villagers) s.talk(v.id);
    expect(canonicalJson(s.sim.state)).toBe(before);
  });

  it('un enfant ne répond qu’à « Comment ça va ? » ; le chef ne parle pas de ce qu’il paie ni de sa pêche', () => {
    const s = new WalkSession(SETTINGS);
    const findChild = () => s.sim.state.villagers.find((v) => v.id !== s.playerId && s.roleOf(v) === 'child');
    for (let i = 0; i < 40 && !findChild() && s.phase === 'alive'; i++) {
      closeCards(s);
      endSeason(s);
    }
    closeCards(s);
    const child = findChild();
    expect(child).toBeDefined();
    expect(s.talk(child!.id)!.questions.map((q) => q.id)).toEqual(['how']);
    expect(s.talk(child!.id)!.face.stage).toBe('child');
    const chief = s.sim.state.chief;
    if (chief && chief.id !== s.playerId) {
      const t = s.talk(chief.id)!;
      expect(t.face.chief).toBe(true);
      expect(t.questions.find((q) => q.id === 'granary')!.answer[0]!.key).toBe('life.speech.chief.granary');
      expect(t.questions.find((q) => q.id === 'lake')!.answer[0]!.key).toBe('life.speech.chief.lake');
    }
  });
});
