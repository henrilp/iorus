/**
 * Le portrait d'un villageois dans la boîte de dialogue (fiche 0038) : un visage en pixels dessiné par le code, aux
 * teintes qu'il a sur la carte (`villagerLook`). L'âge (enfant, adulte, cheveux gris) et l'expression (faim, amende,
 * sinon neutre) viennent de son état dans le moteur ; la coiffure, de `hash01`, jamais du hasard du moteur.
 */
import { villagerLook } from '../core/look';
import type { Face } from '../core/speech';
import { hash01 } from '../core/visualHash';

/** Côté du portrait, en pixels du dessin ; la page l'agrandit sans le lisser. */
export const PORTRAIT_SIZE = 24;

const OUTLINE = 0x2b2420;
const EYE = 0x2b2420;
/** Le bandeau du chef, de la couleur de la bannière du grenier. */
const CHIEF_BAND = 0xd8a23a;
const GREY = 0xc9c4bb;

/** Assombrit (f < 1) ou éclaircit (f > 1) une couleur. */
function shade(c: number, f: number): number {
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 0xff) * f)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Mélange deux couleurs : t = 0 donne a, t = 1 donne b. */
function mix(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 0xff) * (1 - t) + ((b >> s) & 0xff) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

type Grid = (number | null)[][];

/** Le dessin d'un visage, case par case (null : transparent). Exporté pour les tests. */
export function portraitGrid(face: Face, mouthOpen = false): Grid {
  const N = PORTRAIT_SIZE;
  const g: Grid = Array.from({ length: N }, () => Array<number | null>(N).fill(null));
  const set = (x: number, y: number, c: number) => {
    if (x >= 0 && x < N && y >= 0 && y < N) g[y]![x] = c;
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, c: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  /** Un rectangle aux coins arrondis de `r` cases. */
  const round = (x0: number, y0: number, x1: number, y1: number, r: number, c: number) => {
    for (let y = y0; y <= y1; y++) {
      const d = Math.max(0, r - (y - y0), r - (y1 - y));
      rect(x0 + d, y, x1 - d, y, c);
    }
  };

  const look = villagerLook(face.id);
  const child = face.stage === 'child';
  const elder = face.stage === 'elder';
  // Le visage d'un affamé pâlit.
  const skin = face.mood === 'hungry' ? mix(look.skin, 0xb8b4a8, 0.3) : look.skin;
  const skinDark = shade(skin, 0.86);
  const hair = elder ? (look.hair === GREY || look.hair === 0xd8d0c0 ? 0xefebe4 : GREY) : look.hair;

  // La tête : plus petite et plus bas chez l'enfant.
  const [x0, x1, y0, y1] = child ? [7, 16, 8, 18] : [6, 17, 4, 16];
  const cx = (x0 + x1) / 2;
  const ey = y0 + Math.round((y1 - y0) / 2);
  const eyeL = x0 + 3;
  const eyeR = x1 - 3;

  // Les épaules et la tunique, puis le cou.
  round(child ? 5 : 3, y1 + 3, child ? 18 : 20, N - 1 + 2, 2, look.tunic);
  rect(Math.floor(cx) - 1, y1 + 1, Math.ceil(cx) + 1, y1 + 3, skinDark);
  set(Math.floor(cx), y1 + 4, skinDark);
  set(Math.ceil(cx), y1 + 4, skinDark);

  // La tête, ombrée du côté droit, et les oreilles.
  round(x0, y0, x1, y1, 2, skin);
  rect(x1 - 1, y0 + 2, x1, y1 - 2, skinDark);
  rect(x0 - 1, ey - 1, x0 - 1, ey + 1, skin);
  rect(x1 + 1, ey - 1, x1 + 1, ey + 1, skinDark);

  // Les cheveux : courts, longs ou en chignon, selon l'identifiant ; dégarnis sur le front chez l'ancien.
  const style = Math.floor(hash01(face.id, 44) * 3);
  round(x0, y0 - 1, x1, y0 + (elder ? 1 : 2), 2, hair);
  rect(x0, y0 + 1, x0, ey - 1, hair);
  rect(x1, y0 + 1, x1, ey - 1, hair);
  if (style === 1 && !elder) {
    rect(x0 - 1, y0 + 1, x0, y1 + 2, hair);
    rect(x1, y0 + 1, x1 + 1, y1 + 2, hair);
  } else if (style === 2) round(Math.floor(cx) - 1, y0 - 4, Math.ceil(cx) + 1, y0 - 1, 1, hair);
  if (face.chief) rect(x0, y0 + 1, x1, y0 + 1, CHIEF_BAND);

  // Le contour, tout autour de la silhouette.
  const filled = (x: number, y: number) => x >= 0 && x < N && y >= 0 && y < N && g[y]![x] !== null && g[y]![x] !== OUTLINE;
  const edge: [number, number][] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) if (g[y]![x] === null && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) edge.push([x, y]);
  for (const [x, y] of edge) set(x, y, OUTLINE);

  // Les yeux, les sourcils, le nez et la bouche.
  const brow = elder ? shade(hair, 0.8) : shade(hair, 0.85);
  rect(eyeL, ey, eyeL, ey + 1, EYE);
  rect(eyeR, ey, eyeR, ey + 1, EYE);
  if (child) {
    set(eyeL - 1, ey, EYE);
    set(eyeR + 1, ey, EYE);
  }
  const by = ey - 2;
  if (face.mood === 'fined') {
    // Les sourcils froncés, plus bas vers le nez.
    for (const [x, y] of [[eyeL - 1, by - 1], [eyeL, by - 1], [eyeL + 1, by], [eyeR - 1, by], [eyeR, by - 1], [eyeR + 1, by - 1]] as const) set(x, y, brow);
  } else if (face.mood === 'hungry') {
    // Les sourcils inquiets, relevés vers le nez, et les cernes.
    for (const [x, y] of [[eyeL - 1, by], [eyeL, by], [eyeL + 1, by - 1], [eyeR - 1, by - 1], [eyeR, by], [eyeR + 1, by]] as const) set(x, y, brow);
    rect(eyeL - 1, ey + 2, eyeL, ey + 2, shade(skin, 0.78));
    rect(eyeR, ey + 2, eyeR + 1, ey + 2, shade(skin, 0.78));
  } else {
    rect(eyeL - 1, by, eyeL + 1, by, brow);
    rect(eyeR - 1, by, eyeR + 1, by, brow);
  }
  if (elder) {
    set(x0 + 1, ey + 1, shade(skin, 0.8));
    set(x1 - 1, ey + 1, shade(skin, 0.7));
  }
  set(Math.ceil(cx), ey + 2, shade(skin, 0.75));

  const my = ey + 4;
  const mouth = shade(skin, 0.5);
  const mx0 = Math.floor(cx) - (child ? 0 : 1);
  const mx1 = Math.ceil(cx) + (child ? 0 : 1);
  if (mouthOpen) {
    rect(mx0, my, mx1, my + 1, mouth);
    rect(mx0 + 1, my + 1, mx1 - 1, my + 1, 0x9a4040);
  } else if (face.mood === 'fined') {
    rect(mx0 + 1, my, mx1 - 1, my, mouth);
    set(mx0, my + 1, mouth);
    set(mx1, my + 1, mouth);
  } else if (face.mood === 'hungry') {
    rect(mx0 + 1, my, mx1 - 1, my + 1, mouth);
  } else {
    rect(mx0, my, mx1, my, mouth);
  }
  return g;
}

/** Dessine le portrait dans un canevas de `PORTRAIT_SIZE` de côté. */
export function drawPortrait(canvas: HTMLCanvasElement, face: Face, mouthOpen = false): void {
  canvas.width = PORTRAIT_SIZE;
  canvas.height = PORTRAIT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
  const g = portraitGrid(face, mouthOpen);
  for (let y = 0; y < PORTRAIT_SIZE; y++)
    for (let x = 0; x < PORTRAIT_SIZE; x++) {
      const c = g[y]![x];
      if (c === null || c === undefined) continue;
      ctx.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
      ctx.fillRect(x, y, 1, 1);
    }
}
