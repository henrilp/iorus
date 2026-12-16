/**
 * La règle de comportement, testée villageois par villageois.
 */
import { describe, expect, test } from 'vitest';
import { conditionalChoice, fishingEffort, fishingTarget, giftCap, reserveGap } from '../behavior';
import { DEFAULT_PARAMS } from '../params';

const grid = Array.from({ length: 21 }, (_, i) => i / 20);

describe('règle de comportement', () => {
  test('à influençabilité et croyance égales, plus de disposition ne donne jamais moins', () => {
    for (const influence of grid) {
      for (const belief of grid) {
        for (let k = 1; k < grid.length; k++) {
          const lower = conditionalChoice(grid[k - 1]!, influence, belief, DEFAULT_PARAMS);
          const higher = conditionalChoice(grid[k]!, influence, belief, DEFAULT_PARAMS);
          expect(higher, `influence ${influence}, croyance ${belief}`).toBeGreaterThanOrEqual(lower);
        }
      }
    }
  });

  test('à disposition et influençabilité égales, croire les autres plus généreux ne fait jamais donner moins', () => {
    for (const disposition of grid) {
      for (const influence of grid) {
        for (let k = 1; k < grid.length; k++) {
          const lower = conditionalChoice(disposition, influence, grid[k - 1]!, DEFAULT_PARAMS);
          const higher = conditionalChoice(disposition, influence, grid[k]!, DEFAULT_PARAMS);
          expect(higher).toBeGreaterThanOrEqual(lower);
        }
      }
    }
  });

  test('influençabilité 0 : on agit selon sa seule disposition, quoi que fassent les autres', () => {
    for (const disposition of grid) {
      for (const belief of grid) {
        expect(conditionalChoice(disposition, 0, belief, DEFAULT_PARAMS)).toBeCloseTo(disposition);
      }
    }
  });

  test('influençabilité 1 : on suit les autres, avec le biais à la baisse, quelle que soit sa disposition', () => {
    for (const disposition of grid) {
      for (const belief of grid) {
        expect(conditionalChoice(disposition, 1, belief, DEFAULT_PARAMS)).toBeCloseTo(
          DEFAULT_PARAMS.conditionalSlope * belief,
        );
      }
    }
  });

  test('la prise visée : ce qu’il faut, plus un excès que la modération retient (fiche 0040)', () => {
    const p = DEFAULT_PARAMS;
    const need = 11;
    const due = 2;
    // Réserve pleine : ce qu'il faut, ce sont les repas et le dû.
    const full = p.winterReserve * need;
    expect(fishingTarget(need, due, full, 1, p)).toBeCloseTo(need + due, 12);
    expect(fishingTarget(need, due, full, 0, p)).toBeCloseTo(need + due + p.excessShare * need, 12);
    // Réserve vide : on pêche aussi pour la remplir.
    expect(reserveGap(need, 0, p)).toBeCloseTo(full, 12);
    expect(fishingTarget(need, due, 0, 1, p)).toBeCloseTo(need + due + full, 12);
    // Plus de modération ne fait jamais pêcher plus, et jamais moins que ce qu'il faut.
    for (let k = 1; k < grid.length; k++) {
      const more = fishingTarget(need, due, full, grid[k]!, p);
      expect(more).toBeLessThanOrEqual(fishingTarget(need, due, full, grid[k - 1]!, p) + 1e-12);
      expect(more).toBeGreaterThanOrEqual(need + due - 1e-12);
    }
  });

  test('l’effort : celui qu’il faut pour sa prise visée au niveau du lac, au plus 1', () => {
    expect(fishingEffort(10, 40)).toBeCloseTo(0.25, 12);
    expect(fishingEffort(10, 20)).toBeCloseTo(0.5, 12);
    // Un lac trop bas : même à plein effort, on n'y arrive pas.
    expect(fishingEffort(10, 5)).toBe(1);
    expect(fishingEffort(10, 0)).toBe(1);
  });

  test('le don le plus haut : une part des repas, sur ce qui reste une fois la réserve assurée', () => {
    const p = DEFAULT_PARAMS;
    expect(giftCap(100, 10, p, false)).toBeCloseTo(p.giftShare * 10, 12);
    expect(giftCap(0.3, 10, p, false)).toBeCloseTo(0.3, 12);
    expect(giftCap(0, 10, p, true)).toBe(0);
    // Le joueur porte des poissons entiers : il peut toujours en donner un s'il lui en reste un.
    expect(giftCap(5, 2, p, true)).toBe(1);
  });
});
