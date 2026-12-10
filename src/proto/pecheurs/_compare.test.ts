import { describe, expect, it } from 'vitest';
import { Simulation } from '../../sim/engine';
import { MIXED, FREE_RIDERS } from './measure';
import { FisherVillage } from './model';

describe('moteur = prototype', () => {
  for (const [label, extra] of [
    ['défaut', {}],
    ['sanctions', { sanctionsEnabled: true, lakeSanctionsEnabled: true }],
    ['chef, voisins, mauvaises années, arrivées', { chiefEnabled: true, observedNeighbors: 2, leanYearProbability: 0.04, arrivalProbability: 0.03 }],
  ] as const) {
    it(label, () => {
      for (const composition of [MIXED, FREE_RIDERS]) {
        for (const seed of [1, 2, 3]) {
          const params = { maxCatch: 40, lakeCapacityPerVillager: 200, birthProbability: 0.05, ...extra };
          const a = new Simulation({ seed, size: 30, composition, params }).runYears(80);
          const b = new FisherVillage({ seed, size: 30, composition, params }).runYears(80);
          expect(a.length).toBe(b.length);
          a.forEach((m, i) => {
            const o = b[i]!;
            for (const k of ['population', 'lake', 'granary', 'meanShare', 'meanDisposition', 'sanctions', 'starved', 'due'] as const) {
              expect(m[k], `${k} saison ${i}`).toBeCloseTo(o[k] as number, 9);
            }
          });
        }
      }
    });
  }
});
