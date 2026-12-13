/**
 * Générateur pseudo-aléatoire à graine (mulberry32).
 * Tout l'aléa du moteur passe par ici : même graine, même partie.
 *
 * Le moteur ne tire pas dans un seul flux : chaque tirage vient d'un générateur à part, désigné par une clé
 * (ce qu'on tire, pour qui, quand), et `at` le dérive de la graine. Un tirage ne dépend ainsi que de la graine et
 * de sa clé, jamais du nombre de tirages faits avant lui : changer un choix du joueur ne rebat pas le hasard du
 * reste de la partie (fiche 0033).
 */
export class Rng {
  private readonly seed: number;
  private state: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  /** Le générateur d'une clé : il ne dépend que de la graine et de la clé, pas de ce qu'on a déjà tiré. */
  at(...key: number[]): Rng {
    return new Rng(hashKey(this.seed, ...key));
  }

  /** Nombre dans [0, 1[. */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Nombre dans [min, max[. */
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** Entier dans [0, n[. */
  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  /** Loi normale (Box-Muller). */
  normal(mean = 0, sd = 1): number {
    const u = 1 - this.next();
    const v = this.next();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(items.length)];
    if (item === undefined) throw new Error('pick() sur une liste vide');
    return item;
  }
}

/** Mélange un entier de 32 bits dans une empreinte (étape de MurmurHash3). */
function mix32(h: number, x: number): number {
  let k = Math.imul(x >>> 0, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  h ^= k;
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) >>> 0;
}

/** Empreinte de 32 bits d'une suite d'entiers (MurmurHash3, finalisation comprise). */
export function hashKey(...parts: number[]): number {
  let h = 0x9747b28c;
  for (const x of parts) h = mix32(h, x);
  h ^= parts.length;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
