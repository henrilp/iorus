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

  /**
   * Loi normale (Box-Muller). Le logarithme et le cosinus sont calculés ici, par additions, multiplications et
   * divisions, plutôt que par `Math.log` et `Math.cos`, que chaque navigateur est libre d'approcher à sa façon : le
   * tirage est ainsi le même au bit près partout (fiche 0034). `Math.sqrt` est exacte partout.
   */
  normal(mean = 0, sd = 1): number {
    const u = 1 - this.next();
    const v = this.next();
    return mean + sd * Math.sqrt(-2 * exactLog(u)) * exactCosTurn(v);
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(items.length)];
    if (item === undefined) throw new Error('pick() sur une liste vide');
    return item;
  }
}

const LN2 = 0.6931471805599453;
const SQRT2 = 1.4142135623730951;
const SQRT1_2 = 0.7071067811865476;
const TWO_PI = 6.283185307179586;

/**
 * Logarithme népérien de x > 0, à quelques ulp près, par les seules opérations que la norme IEEE 754 fixe au bit près
 * (+, −, ×, ÷) : le même résultat dans tous les moteurs JavaScript. x = m × 2^e avec m entre √½ et √2 (les
 * divisions et multiplications par 2 sont exactes), puis ln m = 2 atanh((m − 1) ÷ (m + 1)), en série.
 */
export function exactLog(x: number): number {
  if (!(x > 0) || x === Infinity) return Math.log(x);
  let m = x;
  let e = 0;
  while (m >= SQRT2) {
    m /= 2;
    e++;
  }
  while (m < SQRT1_2) {
    m *= 2;
    e--;
  }
  const s = (m - 1) / (m + 1);
  const s2 = s * s;
  // |s| ≤ 0,172 : le terme en s^25 est sous 10^-19.
  let term = s;
  let sum = 0;
  for (let k = 1; k <= 25; k += 2) {
    sum += term / k;
    term *= s2;
  }
  return 2 * sum + e * LN2;
}

/** cos x pour |x| ≤ π/4, en série (le terme en x^22 est sous 10^-23). */
function cosSmall(x: number): number {
  const x2 = x * x;
  let term = 1;
  let sum = 1;
  for (let k = 2; k <= 22; k += 2) {
    term *= -x2 / ((k - 1) * k);
    sum += term;
  }
  return sum;
}

/** sin x pour |x| ≤ π/4, en série. */
function sinSmall(x: number): number {
  const x2 = x * x;
  let term = x;
  let sum = x;
  for (let k = 3; k <= 23; k += 2) {
    term *= -x2 / ((k - 1) * k);
    sum += term;
  }
  return sum;
}

/**
 * cos(2πt), à quelques ulp près, par les seules opérations exactes. On ramène t à [0, 1/8] par les symétries du
 * cosinus ; chaque soustraction y est exacte (lemme de Sterbenz), si bien que seule la multiplication par 2π arrondit.
 */
export function exactCosTurn(t: number): number {
  let x = t - Math.floor(t);
  if (x > 0.5) x = 1 - x;
  let sign = 1;
  if (x > 0.25) {
    x = 0.5 - x;
    sign = -1;
  }
  return x > 0.125 ? sign * sinSmall(TWO_PI * (0.25 - x)) : sign * cosSmall(TWO_PI * x);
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
