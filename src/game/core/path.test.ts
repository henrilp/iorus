import { describe, expect, it } from 'vitest';
import { clearLine, findPath, freeToward, goalPoint } from './path';
import { CEMETERY_GATE, blocked, buildVillageMap, cemeteryGround, doorPoint, placeAt, type VillageMap } from './villageMap';

const map: VillageMap = buildVillageMap(0, 11, 12);

describe('le chemin rouge (fiche 0041)', () => {
  it('chaque but est un lieu où l’on peut se tenir, et le bon lieu pour agir', () => {
    for (const home of [0, 5, 11]) {
      expect(placeAt(map, goalPoint(map, 'cemetery', home), home)).toBe('cemetery');
      expect(placeAt(map, goalPoint(map, 'granary', home), home)).toBe('granary');
      expect(placeAt(map, goalPoint(map, 'cabin', home), home)).toBe('cabin');
      expect(placeAt(map, goalPoint(map, 'home', home), home)).toBe('home');
      for (const place of ['cemetery', 'granary', 'home'] as const) expect(blocked(map, goalPoint(map, place, home))).toBe(false);
    }
  });

  it('de chaque porte, un chemin sans obstacle mène au cimetière et au grenier', () => {
    for (let home = 0; home < 12; home++) {
      const from = freeToward(map, doorPoint(map, home), map.center);
      for (const place of ['cemetery', 'granary'] as const) {
        const to = goalPoint(map, place, home);
        const path = findPath(map, from, to);
        expect(path.length).toBeGreaterThan(0);
        let at = from;
        for (const [i, p] of path.entries()) {
          // Le premier pas rejoint la grille : il peut frôler un mur sur quelques pixels.
          if (i > 0 || Math.hypot(p.x - at.x, p.y - at.y) > 32) expect(clearLine(map, at, p)).toBe(true);
          at = p;
        }
        expect(Math.hypot(at.x - to.x, at.y - to.y)).toBeLessThan(20);
      }
    }
  });

  it('la clôture du cimetière ne se traverse pas : on entre par la porte, côté village (fiche 0044)', () => {
    const c = map.cemetery;
    const gate = c.x + c.width / 2;
    // Juste au-dessus de la clôture, à côté de l'entrée : la ligne droite vers l'intérieur heurte la clôture.
    const from = { x: c.x + 14, y: c.y - 24 };
    const to = { x: c.x + 14, y: c.y + 30 };
    expect(clearLine(map, from, to)).toBe(false);
    const path = findPath(map, from, to);
    expect(path.length).toBeGreaterThan(1);
    let at = from;
    let crossed = false;
    for (const p of path) {
      expect(clearLine(map, at, p)).toBe(true);
      // Le passage de la clôture se fait dans l'entrée.
      if ((at.y - c.y) * (p.y - c.y) < 0) {
        const x = at.x + ((p.x - at.x) * (c.y - at.y)) / (p.y - at.y);
        expect(Math.abs(x - gate)).toBeLessThan(CEMETERY_GATE);
        crossed = true;
      }
      at = p;
    }
    expect(crossed).toBe(true);
  });

  it('le cimetière est dans la clairière : aucun arbre dedans, ni là où ses rangées continuent', () => {
    const c = cemeteryGround(map);
    for (const t of map.trees) expect(t.x > c.x - 20 && t.x < c.x + c.width + 20 && t.y > c.y - 20 && t.y < c.y + c.height + 20).toBe(false);
  });
});
