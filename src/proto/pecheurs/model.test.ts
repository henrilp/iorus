import { describe, expect, it } from 'vitest';
import { MIXED } from './measure';
import { FisherVillage } from './model';

const village = (params = {}) => new FisherVillage({ seed: 7, size: 30, composition: MIXED, params: { chiefEnabled: true, sanctionsEnabled: true, ...params } });

describe('prototype du village de pêcheurs (fiche 0031)', () => {
  it('est déterministe : même graine, mêmes réglages, même histoire', () => {
    expect(village().runYears(40)).toEqual(village().runYears(40));
  });

  it('le grenier ne reçoit que les dépôts et ne rend que le secours et la table du chef', () => {
    const v = village();
    for (let s = 0; s < 160; s++) {
      const before = v.granary;
      const m = v.step();
      expect(v.granary).toBeGreaterThanOrEqual(0);
      expect(v.granary).toBeCloseTo(before + m.deposited - m.relief - m.chiefTake, 6);
    }
  });

  it('le chef ne pêche ni ne verse, et fixe un dû en dixièmes, au plus le dû maximal', () => {
    const v = village();
    let checked = 0;
    for (let s = 0; s < 120; s++) {
      const chief = v.chiefVillager;
      v.step();
      if (!chief || !v.villagers.includes(chief)) continue;
      checked += 1;
      expect(chief.last.caught).toBe(0);
      expect(chief.last.deposited).toBe(0);
      expect(Math.round(v.due * 10) / 10).toBe(v.due);
      expect(v.due).toBeLessThanOrEqual(v.params.dueRateMax);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('on ne verse que sur le surplus : rien quand la prise ne nourrit pas le foyer', () => {
    const v = village();
    for (let s = 0; s < 120; s++) {
      v.step();
      for (const f of v.villagers) if (f.last.surplus === 0) expect(f.last.deposited).toBe(0);
    }
  });

  it('sur la rive, les voisins alternent de part et d’autre, et les deux bouts ne sont pas voisins', () => {
    const v = village();
    const adults = v.villagers.filter((f) => v.isAdult(f)).sort((a, b) => a.home - b.home);
    const first = adults[0]!;
    const middle = adults[10]!;
    expect(v.neighbors(first, adults, 2).map((f) => f.home)).toEqual([adults[1]!.home, adults[2]!.home]);
    expect(v.neighbors(middle, adults, 2).map((f) => f.home)).toEqual([adults[11]!.home, adults[9]!.home]);
    expect(v.neighbors(first, adults, 2)).not.toContain(adults.at(-1));
  });
});
