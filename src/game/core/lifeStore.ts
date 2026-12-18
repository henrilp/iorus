/**
 * Les vies gardées dans le navigateur (fiche 0043) : en cours ou finies, jouées ici ou reçues par un lien. Rien ne quitte
 * l'appareil sans que le joueur partage lui-même une vie.
 *
 * Chaque vie garde de quoi se refaire (graine, réglages, versions, gestes) et, une fois finie, ses faits de fin : une vie
 * d'une version précédente du jeu ne se refait plus, mais ses faits restent lisibles. Le stockage est passé en
 * paramètre : pas de DOM ici, et les tests en donnent un en mémoire.
 */
import { ENGINE_VERSION } from '../../sim';
import { pack, unpack, type PackedTrace } from './lifeCode';
import { WALK_VERSION, type Fact, type LifeTrace } from './walk';

/** Au plus tant de vies gardées : au-delà, les plus anciennes partent. */
export const MAX_LIVES = 30;
const KEY = 'iorus.lives.v1';

export interface SavedLife {
  id: string;
  /** Dernier enregistrement, en millisecondes depuis 1970. */
  savedAt: number;
  trace: LifeTrace;
  /** Jouée avec le guide de la première vie (une préférence d'interface : la partie est la même). */
  guided: boolean;
  /** Âge du joueur au dernier enregistrement (à sa mort, pour une vie finie). */
  ageYears: number;
  /** Vrai une fois la chronique de l'après racontée. */
  over: boolean;
  /** Les faits de la fin, pour une vie finie. */
  facts: Fact[] | null;
  /** L'âge où la vie a repris une vie précédente ; null depuis la naissance. */
  resumedAt: number | null;
  /** Reçue par un lien. */
  shared: boolean;
}

/** Le stockage du navigateur, ou un stockage de test. */
export type LifeStorage = Pick<Storage, 'getItem' | 'setItem'>;

interface Stored extends Omit<SavedLife, 'trace'> {
  trace: PackedTrace;
}

/** Vrai si la vie se refait avec cette version du jeu. */
export function playable(life: Pick<SavedLife, 'trace'>): boolean {
  return life.trace.engine === ENGINE_VERSION && life.trace.walk === WALK_VERSION;
}

/** Un identifiant nouveau, assez unique pour un navigateur. */
export function newLifeId(now = Date.now()): string {
  return `${now.toString(36)}-${Math.floor(Math.random() * 36 ** 4).toString(36)}`;
}

export class LifeStore {
  private readonly storage: LifeStorage | null;

  constructor(storage: LifeStorage | null) {
    this.storage = storage;
  }

  /** Le stockage du navigateur, s'il est disponible (une navigation privée peut le refuser). */
  static browser(): LifeStore {
    try {
      const s = globalThis.localStorage;
      s.getItem(KEY);
      return new LifeStore(s);
    } catch {
      return new LifeStore(null);
    }
  }

  /** Les vies gardées, de la plus récente à la plus ancienne. Une vie illisible est ignorée. */
  list(): SavedLife[] {
    const raw = this.read();
    const out: SavedLife[] = [];
    for (const r of raw) {
      try {
        out.push({ ...r, trace: unpack(r.trace) });
      } catch {
        // Une vie abîmée ne doit pas empêcher de lire les autres.
      }
    }
    return out.sort((a, b) => b.savedAt - a.savedAt);
  }

  get(id: string): SavedLife | undefined {
    return this.list().find((l) => l.id === id);
  }

  /** Garde une vie (la remplace si elle l'est déjà). Renvoie faux si le navigateur refuse. */
  save(life: SavedLife): boolean {
    const others = this.read().filter((r) => r.id !== life.id);
    const all = [{ ...life, trace: pack(life.trace) }, ...others].sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_LIVES);
    return this.write(all);
  }

  remove(id: string): void {
    this.write(this.read().filter((r) => r.id !== id));
  }

  private read(): Stored[] {
    try {
      const text = this.storage?.getItem(KEY);
      const data = text ? (JSON.parse(text) as unknown) : [];
      return Array.isArray(data) ? (data as Stored[]) : [];
    } catch {
      return [];
    }
  }

  private write(all: Stored[]): boolean {
    if (!this.storage) return false;
    try {
      this.storage.setItem(KEY, JSON.stringify(all));
      return true;
    } catch {
      // Stockage plein ou refusé : on garde ce qu'on peut, en laissant partir les plus anciennes.
      if (all.length <= 1) return false;
      return this.write(all.slice(0, Math.ceil(all.length / 2)));
    }
  }
}
