/**
 * Les vies jouées sur un même village (fiches 0032 et 0034) : leurs faits de fin, à comparer côte à côte et sans
 * classement, et de quoi les refaire. Une vie ne se compare qu'aux vies de même moteur, même vie à pied et mêmes
 * réglages, graine comprise : jouer un autre village efface les vies gardées. Le navigateur les garde d'une visite à
 * l'autre (fiche 0043, `LifeStore`) ; le carnet les reprend au début de chaque vie.
 */
import { canonicalJson } from '../../sim';
import { traceKey, type Fact, type LifeTrace, type WalkSession } from './walk';

export interface LifeEntry {
  /** L'âge où la vie a repris une vie précédente ; null pour une vie depuis la naissance. */
  resumedAt: number | null;
  facts: Fact[];
  trace: LifeTrace;
}

export class LifeBook {
  private key: string | null = null;
  private readonly entries: LifeEntry[] = [];

  /** Les vies gardées, dans l'ordre où elles ont été vécues. */
  get lives(): readonly LifeEntry[] {
    return this.entries;
  }

  /**
   * Les vies de cette graine gardées dans le navigateur, d'une visite à l'autre (fiche 0043) : elles rejoignent le carnet
   * si elles sont de même moteur, même vie à pied et mêmes réglages ; jouer un autre village efface celles d'avant.
   */
  seed(key: string, saved: readonly LifeEntry[]): void {
    if (key !== this.key) {
      this.key = key;
      this.entries.length = 0;
    }
    for (const e of saved) {
      if (traceKey(e.trace) !== key) continue;
      const inputs = canonicalJson(e.trace.inputs);
      if (!this.entries.some((x) => canonicalJson(x.trace.inputs) === inputs)) this.entries.push(e);
    }
  }

  /** Garde une vie finie. Une vie aux mêmes gestes qu'une vie déjà gardée n'est pas gardée deux fois. */
  add(session: WalkSession): void {
    if (!session.facts) return;
    const trace = session.trace();
    const key = traceKey(trace);
    if (key !== this.key) {
      this.key = key;
      this.entries.length = 0;
    }
    const inputs = canonicalJson(trace.inputs);
    if (this.entries.some((e) => canonicalJson(e.trace.inputs) === inputs)) return;
    this.entries.push({ resumedAt: session.resumedAt, facts: session.facts, trace });
  }
}
