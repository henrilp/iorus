/**
 * Une vie en texte court (fiche 0043) : de quoi la garder dans le navigateur et la partager par un lien. Une vie, c'est
 * sa graine, ses réglages, ses versions et ses gestes (fiche 0034) ; le temps passé à marcher n'y est pas.
 *
 * Les gestes s'écrivent en jetons séparés par « ; » : `s` (une fin de saison, `s12` pour douze à la suite), `w` (vivre
 * la saison à pied), `v` (la laisser passer vite, fiche 0044), `u` (la fin d'un enterrement), `f3` (trois lancers), `g2` (deux poissons portés), `r<choix>` (réponse à une carte), `c{…}` (ligne
 * de conduite), `R<grenier><lac>,<dû>` (règles du chef), `S<id><g|l>` (sanction), `h<règle>.<id>` (une
 * règle du village entendue, fiche 0046). Le lien compresse ce texte quand le
 * navigateur le permet. Pas de Phaser ni de DOM ici.
 */
import type { PlayerConduct } from '../../sim';
import { FACTS, type FactId, type LifeTrace, type WalkInput } from './walk';

/** Les gestes d'une vie, en jetons. */
export function encodeInputs(inputs: readonly WalkInput[]): string {
  const out: string[] = [];
  let seasons = 0;
  const flush = () => {
    if (seasons > 0) out.push(seasons === 1 ? 's' : `s${seasons}`);
    seasons = 0;
  };
  for (const i of inputs) {
    if (i.kind === 'season') {
      seasons++;
      continue;
    }
    flush();
    switch (i.kind) {
      case 'walk':
        out.push('w');
        break;
      case 'fast':
        out.push('v');
        break;
      case 'funeral':
        out.push('u');
        break;
      case 'fish':
        out.push(`f${i.casts}`);
        break;
      case 'give':
        out.push(`g${i.fish}`);
        break;
      case 'resolve':
        out.push(`r${i.choice}`);
        break;
      case 'conduct':
        out.push(`c${JSON.stringify(i.change)}`);
        break;
      case 'rules':
        out.push(`R${i.granary ? 1 : 0}${i.lake ? 1 : 0},${i.due}`);
        break;
      case 'sanction':
        out.push(`S${i.targetId}${i.domain === 'granary' ? 'g' : 'l'}`);
        break;
      case 'hear':
        out.push(`h${i.fact}.${i.by}`);
        break;
    }
  }
  flush();
  return out.join(';');
}

/** Les gestes d'une vie, depuis leurs jetons. Lève une erreur sur un jeton inconnu. */
export function decodeInputs(text: string): WalkInput[] {
  const out: WalkInput[] = [];
  if (text === '') return out;
  for (const t of text.split(';')) {
    const head = t[0];
    const rest = t.slice(1);
    const int = (s: string) => {
      if (!/^-?\d+$/.test(s)) throw new Error(`nombre attendu : ${t}`);
      return Number(s);
    };
    switch (head) {
      case 's': {
        const n = rest === '' ? 1 : int(rest);
        for (let k = 0; k < n; k++) out.push({ kind: 'season' });
        break;
      }
      case 'w':
        out.push({ kind: 'walk' });
        break;
      case 'v':
        out.push({ kind: 'fast' });
        break;
      case 'u':
        out.push({ kind: 'funeral' });
        break;
      case 'f':
        out.push({ kind: 'fish', casts: int(rest) });
        break;
      case 'g':
        out.push({ kind: 'give', fish: int(rest) });
        break;
      case 'r':
        out.push({ kind: 'resolve', choice: rest });
        break;
      case 'c':
        out.push({ kind: 'conduct', change: JSON.parse(rest) as Partial<PlayerConduct> });
        break;
      case 'R': {
        const m = /^([01])([01]),(-?\d+(?:\.\d+)?)$/.exec(rest);
        if (!m) throw new Error(`règles illisibles : ${t}`);
        out.push({ kind: 'rules', granary: m[1] === '1', lake: m[2] === '1', due: Number(m[3]) });
        break;
      }
      case 'S': {
        const m = /^(\d+)([gl])$/.exec(rest);
        if (!m) throw new Error(`sanction illisible : ${t}`);
        out.push({ kind: 'sanction', targetId: Number(m[1]), domain: m[2] === 'g' ? 'granary' : 'lake' });
        break;
      }
      case 'h': {
        const m = /^([a-zA-Z]+)\.(\d+)$/.exec(rest);
        if (!m || !(FACTS as readonly string[]).includes(m[1]!)) throw new Error(`règle entendue illisible : ${t}`);
        out.push({ kind: 'hear', fact: m[1] as FactId, by: Number(m[2]) });
        break;
      }
      default:
        throw new Error(`geste inconnu : ${t}`);
    }
  }
  return out;
}

/** Une vie, sous la forme gardée : les gestes en jetons. */
export interface PackedTrace {
  engine: number;
  walk: number;
  settings: LifeTrace['settings'];
  inputs: string;
}

export function pack(trace: LifeTrace): PackedTrace {
  return { engine: trace.engine, walk: trace.walk, settings: trace.settings, inputs: encodeInputs(trace.inputs) };
}

export function unpack(p: PackedTrace): LifeTrace {
  if (typeof p !== 'object' || p === null || typeof p.engine !== 'number' || typeof p.walk !== 'number' || typeof p.inputs !== 'string' || typeof p.settings !== 'object')
    throw new Error('vie illisible');
  return { engine: p.engine, walk: p.walk, settings: p.settings, inputs: decodeInputs(p.inputs) };
}

const toBase64Url = (bytes: Uint8Array) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text: string) => {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/**
 * Le code d'une vie, à mettre dans un lien : `z` puis le texte compressé (deflate), ou `p` puis le texte tel quel si le
 * navigateur ne sait pas compresser. Lettres, chiffres, `-` et `_` seulement.
 */
export async function lifeCode(trace: LifeTrace): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(pack(trace)));
  if (typeof CompressionStream === 'function') return `z${toBase64Url(await through(bytes, new CompressionStream('deflate-raw')))}`;
  return `p${toBase64Url(bytes)}`;
}

/** La vie d'un code. Lève une erreur si le code est abîmé. */
export async function readLifeCode(code: string): Promise<LifeTrace> {
  const text = code.trim();
  const body = fromBase64Url(text.slice(1));
  let bytes: Uint8Array;
  if (text[0] === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('ce navigateur ne sait pas lire ce code');
    bytes = await through(body, new DecompressionStream('deflate-raw'));
  } else if (text[0] === 'p') bytes = body;
  else throw new Error('code illisible');
  return unpack(JSON.parse(new TextDecoder().decode(bytes)) as PackedTrace);
}
