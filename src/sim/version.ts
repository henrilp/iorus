/**
 * Ce qui permet de comparer deux parties d'une même graine (fiche 0034) : la version du moteur et une empreinte exacte
 * de son état.
 *
 * Une partie enregistrée (une graine, des réglages, les gestes du joueur) ne refait la même partie qu'avec le même
 * moteur. `ENGINE_VERSION` change chaque fois qu'un changement du moteur ou de ses valeurs par défaut change une
 * partie, ne serait-ce que d'un bit : les vies de référence des tests (`src/game/core/referenceLives.test.ts`) le
 * signalent. Rien ici n'influence la simulation.
 */
import type { Simulation } from './engine';

/** Version du moteur : à augmenter quand une partie, même d'un bit, ne se rejoue plus à l'identique. */
export const ENGINE_VERSION = 8;

/** Empreinte FNV-1a de 64 bits d'un texte, en hexadécimal (deux empreintes de 32 bits, de graines différentes). */
export function hashText(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x050c5d1f;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x01000193) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

/**
 * Un texte canonique pour une valeur JSON : clés triées, nombres écrits au plus court qui redonne le même nombre
 * (donc exacts au bit près). Deux valeurs égales donnent le même texte, quel que soit l'ordre de leurs clés.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (v instanceof Map) return Object.fromEntries([...v.entries()].sort(([x], [y]) => (String(x) < String(y) ? -1 : 1)));
    if (v instanceof Set) return [...v].sort();
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
    }
    return v;
  });
}

/** Empreinte de l'état complet du moteur : deux parties ont la même si et seulement si leur état est identique. */
export function stateFingerprint(sim: Simulation): string {
  return hashText(canonicalJson(sim.state));
}
