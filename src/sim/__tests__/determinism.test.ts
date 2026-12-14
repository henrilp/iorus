/**
 * Une partie doit être la même au bit près dans tous les navigateurs (fiche 0034). La norme JavaScript fixe au bit
 * près +, −, ×, ÷ et `Math.sqrt`, mais laisse chaque moteur approcher à sa façon `Math.log`, `Math.exp`, `Math.cos`,
 * `Math.pow`, l'opérateur `**`, etc. Le moteur n'en utilise donc aucune : le logarithme et le cosinus du tirage
 * normal sont calculés dans `rng.ts`.
 */
import { describe, expect, test } from 'vitest';
import { Rng, exactCosTurn, exactLog } from '../rng';

/** Les fonctions de `Math` que la norme laisse approcher (« implementation-approximated »). */
const APPROXIMATED = [
  'acos', 'acosh', 'asin', 'asinh', 'atan', 'atanh', 'atan2', 'cbrt', 'cos', 'cosh', 'exp', 'expm1',
  'hypot', 'log', 'log1p', 'log10', 'log2', 'pow', 'sin', 'sinh', 'tan', 'tanh',
];

const sources = import.meta.glob<string>(['../*.ts'], { query: '?raw', import: 'default', eager: true });

/** Le code sans ses commentaires ni ses chaînes (les textes du registre parlent de « normale », de « log »…). */
function code(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");
}

describe('le même aléa dans tous les navigateurs', () => {
  test('le moteur n’appelle aucune fonction mathématique que les navigateurs approchent à leur façon', () => {
    const found: string[] = [];
    for (const [file, source] of Object.entries(sources)) {
      const c = code(source);
      for (const name of APPROXIMATED) {
        // Le seul appel permis : le repli de `exactLog` pour une entrée hors domaine, jamais atteint par le moteur.
        const calls = [...c.matchAll(new RegExp(`Math\\.${name}\\(`, 'g'))].length;
        const allowed = file.endsWith('/rng.ts') && name === 'log' ? 1 : 0;
        if (calls > allowed) found.push(`${file} : Math.${name}`);
      }
      if (/[\w)\]]\s*\*\*\s*[\w(]/.test(c)) found.push(`${file} : **`);
    }
    expect(found).toEqual([]);
  });

  test('le logarithme exact suit Math.log à quelques ulp près', () => {
    const rng = new Rng(1);
    let worst = 0;
    for (let i = 0; i < 200_000; i++) {
      const u = 1 - rng.next();
      const ref = Math.log(u);
      const err = Math.abs(exactLog(u) - ref) / Math.max(Math.abs(ref), Number.MIN_VALUE);
      worst = Math.max(worst, ref === 0 ? Math.abs(exactLog(u)) : err);
    }
    expect(exactLog(1)).toBe(0);
    expect(exactLog(2 ** -32)).toBeCloseTo(-32 * Math.LN2, 14);
    expect(worst).toBeLessThan(1e-14);
  });

  test('le cosinus exact suit Math.cos à quelques ulp près', () => {
    const rng = new Rng(2);
    let worst = 0;
    for (let i = 0; i < 200_000; i++) {
      const t = rng.next();
      worst = Math.max(worst, Math.abs(exactCosTurn(t) - Math.cos(2 * Math.PI * t)));
    }
    for (const [t, c] of [[0, 1], [0.25, 0], [0.5, -1], [0.75, 0], [0.125, Math.SQRT1_2]] as const) expect(exactCosTurn(t)).toBeCloseTo(c, 15);
    expect(worst).toBeLessThan(1e-15);
  });

  test('le tirage normal garde sa loi : moyenne 0, écart type 1', () => {
    const rng = new Rng(3);
    const n = 200_000;
    let s = 0;
    let s2 = 0;
    for (let i = 0; i < n; i++) {
      const x = rng.normal();
      s += x;
      s2 += x * x;
    }
    expect(Math.abs(s / n)).toBeLessThan(0.01);
    expect(Math.abs(Math.sqrt(s2 / n) - 1)).toBeLessThan(0.01);
  });
});
