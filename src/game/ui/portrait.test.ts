import { describe, expect, it } from 'vitest';
import type { Face } from '../core/speech';
import { PORTRAIT_SIZE, portraitGrid } from './portrait';

const FACE: Face = { id: 7, stage: 'adult', hunger: 0, emotion: 'neutral', chief: false };
const draw = (f: Partial<Face>, open = false) => JSON.stringify(portraitGrid({ ...FACE, ...f }, open));

describe('le portrait en trois couches (fiche 0048)', () => {
  it('fait toujours la même taille, et le même visage pour le même état', () => {
    for (const stage of ['child', 'adult', 'elder'] as const) {
      const g = portraitGrid({ ...FACE, stage });
      expect(g).toHaveLength(PORTRAIT_SIZE);
      expect(g.every((row) => row.length === PORTRAIT_SIZE)).toBe(true);
    }
    expect(draw({})).toBe(draw({}));
  });

  it('chaque âge, chaque degré de faim et chaque émotion se distinguent, seuls ou ensemble', () => {
    for (const id of [1, 2, 3, 7, 12]) {
      const all: string[] = [];
      for (const stage of ['child', 'adult', 'elder'] as const)
        for (const hunger of [0, 1, 2, 3] as const) for (const emotion of ['neutral', 'sad', 'angry'] as const) all.push(draw({ id, stage, hunger, emotion }));
      expect(new Set(all).size).toBe(36);
    }
  });

  it('la bouche s’ouvre quand il parle, et le chef porte un bandeau', () => {
    expect(draw({}, true)).not.toBe(draw({}));
    expect(draw({ chief: true })).not.toBe(draw({}));
  });
});
