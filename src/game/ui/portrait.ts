/**
 * Le portrait d'un villageois (fiches 0038 et 0048) : un visage dessiné par le code, en 96 pixels, aux teintes qu'il a
 * sur la carte (`villagerLook`). Trois couches indépendantes viennent de son état dans le moteur : l'âge (enfant,
 * adulte, ancien), la faim (trois degrés, jusqu'à la dernière saison avant la mort) et l'émotion (le deuil, la colère
 * d'une amende). La coiffure et la couleur des yeux viennent de `hash01`, jamais du hasard du moteur.
 *
 * Les courbes sont tracées sans lissage : chaque case est pleine ou vide.
 */
import { villagerLook } from '../core/look';
import type { Face } from '../core/speech';
import { hash01 } from '../core/visualHash';

/** Côté du portrait, en pixels du dessin : la taille même de la boîte de dialogue. */
export const PORTRAIT_SIZE = 96;

const N = PORTRAIT_SIZE;
const INK = 0x2b2420;
const WHITE = 0xf6f1e8;
/** Le bandeau du chef, de la couleur de la bannière du grenier. */
const BAND = 0xd8a23a;
const TEAR = 0x9fd4f2;

const ch = (c: number, s: number) => (c >> s) & 255;
/** Mélange deux couleurs : t = 0 donne a, t = 1 donne b. */
const mix = (a: number, b: number, t: number) => [16, 8, 0].reduce((r, s) => r | (Math.round(ch(a, s) * (1 - t) + ch(b, s) * t) << s), 0);
/** Assombrit (f < 1) ou éclaircit (f > 1) une couleur. */
const shade = (c: number, f: number) => [16, 8, 0].reduce((r, s) => r | (Math.min(255, Math.round(ch(c, s) * f)) << s), 0);
const luma = (c: number) => 0.3 * ch(c, 16) + 0.59 * ch(c, 8) + 0.11 * ch(c, 0);

type P = [number, number];
type Grid = (number | null)[][];
const NEXT_TO: readonly P[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Le dessin d'un visage, case par case (null : transparent). Exporté pour les tests. */
export function portraitGrid(f: Face, mouthOpen = false): Grid {
  const g: Grid = Array.from({ length: N }, () => Array<number | null>(N).fill(null));
  const inside = (x: number, y: number) => x >= 0 && x < N && y >= 0 && y < N;
  const paint = (test: (x: number, y: number) => boolean, c: number | ((old: number) => number), over = false) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (over && g[y]![x] === null) continue;
      if (test(x, y)) g[y]![x] = typeof c === 'number' ? c : c(g[y]![x] ?? 0);
    }
  };
  /** Un trait courbe (Bézier quadratique), d'épaisseur w0 au début, w1 à la fin. */
  const stroke = (a: P, b: P, c: P, w0: number, w1: number, col: number, clip?: (x: number, y: number) => boolean) => {
    for (let i = 0; i <= 80; i++) {
      const t = i / 80, u = 1 - t, r = (w0 * u + w1 * t) / 2;
      const px = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], py = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
      for (let y = Math.floor(py - r); y <= py + r + 1; y++) for (let x = Math.floor(px - r); x <= px + r + 1; x++)
        if (inside(x, y) && Math.hypot(x - px, y - py) <= Math.max(0.55, r) && (!clip || clip(x, y))) g[y]![x] = col;
    }
  };
  const ell = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

  const child = f.stage === 'child', elder = f.stage === 'elder', h = f.hunger;
  const sad = f.emotion === 'sad', angry = f.emotion === 'angry';
  const look = villagerLook(f.id);
  let skin = h ? mix(look.skin, 0xa39f92, [0, 0.05, 0.13, 0.24][h]!) : look.skin;
  if (angry) skin = mix(skin, 0xc8402c, 0.1);
  const darkSkin = luma(look.skin) < 100;
  const s1 = mix(shade(skin, 0.86), 0x7a2f3a, 0.1), s2 = mix(shade(skin, 0.68), 0x5a2030, 0.14), line = mix(shade(skin, 0.46), 0x3a1820, 0.25);
  const light = mix(skin, 0xfff0d8, darkSkin ? 0.12 : 0.28);
  const hair = elder ? (luma(look.hair) > 120 ? 0xf0ece4 : 0xc2beb6) : look.hair;
  const hairD = shade(hair, 0.76), hairL = mix(hair, 0xfff0d0, luma(hair) < 60 ? 0.16 : 0.28);

  // Le profil de la tête : demi-largeurs en quelques hauteurs, reliées en douceur.
  const cx = 47.5, top = child ? 29 : 17, chin = child ? 74 : 71;
  const pts: P[] = child
    ? [[0, 4], [0.05, 12], [0.15, 18], [0.3, 22], [0.5, 23.5], [0.68, 22.5], [0.82, 18], [0.93, 11], [1, 4]]
    : elder
      ? [[0, 4], [0.04, 10], [0.13, 16], [0.27, 20], [0.45, 21], [0.62, 20], [0.78, 18.5], [0.9, 13.5], [0.97, 8], [1, 4]]
      : [[0, 4], [0.04, 10], [0.13, 16], [0.27, 20], [0.45, 21.5], [0.62, 20.5], [0.77, 17.5], [0.89, 12], [0.97, 7], [1, 4]];
  const half = (y: number) => {
    const t = (y - top) / (chin - top);
    if (t < 0 || t > 1) return -1;
    const i = Math.max(1, pts.findIndex((p) => p[0] >= t));
    const [t0, a] = pts[i - 1]!, [t1, b] = pts[i]!;
    let w = a + (b - a) * ((t - t0) / (t1 - t0));
    // La faim creuse entre la pommette et la mâchoire.
    if (h >= 2) w -= (h === 3 ? 3.2 : 1.6) * Math.exp(-(((t - 0.76) / 0.11) ** 2));
    return w;
  };
  const head = (x: number, y: number) => Math.abs(x - cx) <= half(y);
  const ey = child ? 55 : 45, ed = child ? 11 : 10.5;
  const my = child ? 68 : 62;

  const style = Math.floor(hash01(f.id, 44) * 3);
  const long = style === 1, bun = style === 2;
  // Les cheveux longs, derrière la tête.
  if (long) {
    const end = child ? 80 : 78;
    paint((x, y) => y > top + 8 && y < end + 2 * Math.sin(x * 0.9) && Math.abs(x - cx) <= 24.5 + (y - top) * 0.05 + (child ? 1.5 : 0), hairD);
    for (const x of [-26, -23, 23, 26]) stroke([cx + x, top + 26], [cx + x * 1.04, top + 40], [cx + x * 1.02, end - 3], 1, 1, hair, (a, b) => g[b]![a] === hairD);
  }
  if (bun) {
    paint(ell(cx, top - 6, 8.5, 7.5), hair);
    paint((x, y) => ell(cx, top - 6, 8.5, 7.5)(x, y) && !ell(cx - 2.5, top - 7.5, 8, 7)(x, y), hairD);
    stroke([cx - 5, top - 7], [cx - 2, top - 12], [cx + 3, top - 10], 1.2, 1, hairL);
  }

  // Le cou, puis les épaules. L'affamé a le cou maigre et la clavicule qui ressort.
  const nw = (child ? 6.5 : 9) - (h === 3 ? 1.8 : h === 2 ? 0.8 : 0);
  const sh = child ? 79 : 78;
  paint((x, y) => y >= chin - 9 && y < sh + 9 && Math.abs(x - cx) <= nw + Math.max(0, y - sh + 3) * 0.9, skin);
  paint((x, y) => y >= chin - 9 && y < sh + 9 && Math.abs(x - cx) <= nw + Math.max(0, y - sh + 3) * 0.9 && (y < chin + 5 - Math.abs(x - cx) * 0.2 || x > cx + nw * 0.45), s1);
  const sw = child ? 27 : 38;
  const tunic = (x: number, y: number) => {
    const d = Math.abs(x - cx);
    return d <= sw && y >= sh + (d / sw) ** 3 * 13 - 1 && y >= sh + 9 - (d - nw * 0.1) * 0.95;
  };
  paint(tunic, look.tunic);
  paint((x, y) => tunic(x, y) && (x > cx + sw * 0.62 + (N - y) * 0.2), shade(look.tunic, 0.8));
  const hem = shade(look.tunic, 0.66);
  stroke([cx - nw - 2, sh], [cx - 5, sh + 6], [cx, sh + 10], 2, 2, hem);
  stroke([cx + nw + 2, sh], [cx + 5, sh + 6], [cx, sh + 10], 2, 2, hem);
  if (h === 3) {
    stroke([cx - nw + 1.5, chin + 3], [cx - 3, sh], [cx - 1.5, sh + 5], 1, 1, s2);
    stroke([cx + nw - 1.5, chin + 3], [cx + 3, sh], [cx + 1.5, sh + 5], 1, 1, s2);
  }

  // Les oreilles, puis la tête et ses ombres (la lumière vient de la gauche).
  const er = elder ? 7 : 5.5, ew = half(ey + 3) + 0.5;
  paint(ell(cx - ew, ey + 3, 4, er), skin);
  paint(ell(cx + ew, ey + 3, 4, er), s1);
  stroke([cx - ew - 1.5, ey], [cx - ew - 2.5, ey + 3], [cx - ew - 0.5, ey + 6], 1, 1, s2);
  stroke([cx + ew + 1.5, ey], [cx + ew + 2.5, ey + 3], [cx + ew + 0.5, ey + 6], 1, 1, s2);
  paint(head, skin);
  paint((x, y) => head(x, y) && !head(x + 6 - Math.max(0, y - ey) * 0.03, y - 1) && x > cx - 4, s1);
  paint((x, y) => head(x, y) && ell(cx - 9, child ? 45 : 34, 7, 3.5)(x, y), light);

  // Les joues : roses chez l'enfant repu, rouges de colère, creusées par la faim.
  if (child && !h && !sad) for (const d of [-1, 1]) paint((x, y) => head(x, y) && ell(cx + d * 14.5, ey + 9, 5, 3.2)(x, y), (o) => mix(o, 0xe0605a, 0.32));
  if (angry) for (const d of [-1, 1]) paint((x, y) => head(x, y) && ell(cx + d * 12.5, ey + 9, 6.5, 4)(x, y), (o) => mix(o, 0xc83020, 0.3));
  if (sad) paint((x, y) => head(x, y) && ell(cx, ey + 9, 4, 3)(x, y), (o) => mix(o, 0xd05048, 0.22));
  if (h >= 2) for (const d of [-1, 1]) {
    const c = h === 3 ? s2 : s1;
    // Un creux en biais, de l'oreille vers le coin de la bouche.
    paint((x, y) => {
      const u = (x - cx) * d, v = y - (ey + 11);
      return head(x, y) && u > (h === 3 ? 8.5 : 10.5) && v > (16 - u) * 0.55 - 1 && v < (h === 3 ? 12 : 9) - (17 - u) * 0.5;
    }, d < 0 ? c : h === 3 ? shade(s2, 0.9) : s2);
    if (h === 3) paint((x, y) => head(x, y) && ell(cx + d * 20, ey - 9, 3, 6)(x, y), s1);
    stroke([cx + d * 9, ey + 10], [cx + d * 13, ey + 10], [cx + d * 17, ey + 7], 1.4, 1, d < 0 ? light : skin, head);
  }

  // Les yeux.
  const iris = darkSkin ? 0x4a2a18 : [0x5a3820, 0x4c5c38, 0x466074, 0x6a4a28][Math.floor(hash01(f.id, 46) * 4)]!;
  for (const d of [-1, 1]) {
    const ex = cx + d * ed, rw = 6, hT = child ? 6 : 4, hB = child ? 4.2 : 2.6;
    // Les cernes et l'orbite.
    if (h) {
      // Un croissant sous l'œil, plus large à chaque saison ; à la dernière, l'ombre remonte au coin du nez.
      const ry = hB + (child ? 1 : 1.4) + h * (child ? 0.7 : 0.9);
      paint((x, y) => head(x, y) && y > ey + 1 && ell(ex - d * 0.8, ey + 0.5, rw + 0.3, ry)(x, y), h === 1 ? mix(s1, s2, 0.55) : s2);
      if (h >= 2) paint((x, y) => head(x, y) && y > ey + 1 && ell(ex - d * 0.8, ey + 0.5, rw + 0.3, ry)(x, y) && !ell(ex - d * 0.8, ey - 1, rw + 0.3, ry)(x, y), s1);
      if (h === 3) paint((x, y) => head(x, y) && ell(ex - d * 5, ey - 1.5, 2.6, 4)(x, y), s1);
    }
    const lidY = (x: number) => {
      const u = (x - ex) / rw, inner = -d * u; // inner : +1 côté nez, -1 côté tempe
      let y = ey - hT * Math.sqrt(Math.max(0, 1 - u * u));
      if (angry) y = Math.max(y, ey - 1.6 + inner * 2.4);
      else if (sad) y = Math.max(y, ey - 0.6 - inner * 2);
      else if (elder) y = Math.max(y, ey - 1.6 - inner * 0.7);
      else if (h === 3) y = Math.max(y, ey - 1.8);
      return y;
    };
    const lowY = (x: number) => ey + (hB - (angry ? 0.7 : 0)) * Math.sqrt(Math.max(0, 1 - ((x - ex) / rw) ** 2));
    const eye = (x: number, y: number) => Math.abs(x - ex) <= rw && y >= lidY(x) && y <= lowY(x);
    paint(eye, WHITE);
    const iy = ey + (sad ? 1.2 : 0), ir = child ? 3.8 : 2.9;
    paint((x, y) => eye(x, y) && Math.hypot(x - ex, y - iy) <= ir, iris);
    paint((x, y) => eye(x, y) && Math.hypot(x - ex, y - iy) <= ir - 1.5, 0x1a1412);
    if (h < 3) paint((x, y) => eye(x, y) && x >= ex - 2.2 && x <= ex - (child ? 0 : 0.9) && y >= iy - 2.2 && y <= iy - (child ? 0.2 : 0.9), 0xffffff);
    // La paupière du haut, puis son pli.
    for (let x = Math.ceil(ex - rw - 0.5); x <= ex + rw + 0.5; x++) {
      const y = Math.round(lidY(Math.max(ex - rw, Math.min(ex + rw, x))));
      if (y <= lowY(x) + 1) for (let k = 1; k <= 2; k++) if (inside(x, y - k)) g[y - k]![x] = INK;
      if ((elder || sad) && inside(x, y - 4)) g[y - 4]![x] = s2;
      const lo = Math.round(lowY(x));
      if (Math.abs(x - ex) < rw - 1 && !child) g[lo + 1]![x] = h || elder ? s2 : s1;
    }
    if (elder) {
      const o = ex + d * (rw + 1.5);
      stroke([o, ey - 1], [o + d * 2, ey - 2], [o + d * 4, ey - 4], 1, 1, s2, head);
      stroke([o, ey + 1], [o + d * 2, ey + 1], [o + d * 5, ey + 1], 1, 1, s2, head);
      stroke([o, ey + 3], [o + d * 2, ey + 4], [o + d * 4, ey + 6], 1, 1, s2, head);
      stroke([ex - 5, ey + 7], [ex, ey + 9], [ex + 5, ey + 7], 1, 1, s2, head);
    }
  }

  // Le nez.
  const nb = ey + (child ? 7 : 11), nr = child ? 2.2 : angry ? 4.6 : 3.6;
  if (!child) stroke([cx + 1.5, ey + 1], [cx + 3, ey + 6], [cx + nr, nb - 1], 1.4, 1.8, s1);
  stroke([cx - nr, nb], [cx, nb + (child ? 1 : 2)], [cx + nr, nb], 1.2, 1.2, s2);
  if (!child) { g[nb]![Math.round(cx - 2)] = line; g[nb]![Math.round(cx + 2)] = line; stroke([cx - 1, ey + 5], [cx - 1, ey + 7], [cx - 1, nb - 3], 1, 1.6, light); }

  // Les rides de l'ancien.
  if (elder) {
    if (!sad && !angry) for (const [dy, w] of [[13, 11], [17, 13]] as const) stroke([cx - w, top + dy], [cx, top + dy - 2], [cx + w, top + dy], 1, 1, s2, head);
    stroke([cx - 5, nb], [cx - 10, nb + 3], [cx - 10, my + 3], 1.2, 1, s2);
    stroke([cx + 5, nb], [cx + 10, nb + 3], [cx + 10, my + 3], 1.2, 1, line);
  }

  // La bouche.
  const lip = h >= 2 ? s1 : mix(shade(skin, 0.8), 0xb04048, 0.4);
  const mw = child ? 5 : 7.5;
  if (mouthOpen) {
    paint(ell(cx, my + 0.5, mw - 1, child ? 3 : 4), 0x4a1a1c);
    paint((x, y) => ell(cx, my + 0.5, mw - 1, 4)(x, y) && y < my - 1.2, WHITE);
    paint((x, y) => ell(cx, my + 0.5, mw - 1, child ? 3 : 4)(x, y) && y > my + 1.8, 0xb85050);
  } else if (angry) {
    // Les dents serrées : une bouche tendue, coins tirés vers le bas.
    const m = (x: number, y: number, o: number) => { const u = (x - cx) / (mw + 1 + o); return Math.abs(u) <= 1 && y >= my - 2.4 - o + 2.6 * u * u && y <= my + 2 + o + 1.6 * u * u; };
    paint((x, y) => m(x, y, 1.2), line);
    paint((x, y) => m(x, y, 0), WHITE);
    paint((x, y) => m(x, y, 0) && (Math.round(y - 1.2 * ((x - cx) / mw) ** 2) === my || (Math.round(x - cx + 0.5) % 4 === 0)), mix(line, WHITE, 0.45));
    for (const d of [-1, 1]) stroke([cx + d * 5, nb - 1], [cx + d * 10, nb + 1], [cx + d * 11.5, my + 2], 1.4, 1, s2, head);
  } else if (sad) {
    stroke([cx - mw, my + 3], [cx, my - 4], [cx + mw, my + 3], 1.6, 1.6, line);
    stroke([cx - 3, my + 3], [cx, my + 2], [cx + 3, my + 3], 1.6, 1.6, lip);
    stroke([cx - 3, my + 5.5], [cx, my + 4.5], [cx + 3, my + 5.5], 1, 1, s2);
  } else if (h === 3) {
    stroke([cx - mw + 1, my + 2], [cx, my - 2], [cx + mw - 1, my + 2], 1.6, 1.6, line);
    stroke([cx - 2.5, my + 4], [cx, my + 3.5], [cx + 2.5, my + 4], 1, 1, s2);
  } else if (child && !h) {
    stroke([cx - mw - 0.5, my - 1.5], [cx, my + 4], [cx + mw + 0.5, my - 1.5], 1.4, 1.4, line);
    stroke([cx - 2, my + 3], [cx, my + 3.5], [cx + 2, my + 3], 1, 1, lip);
  } else {
    const c = h ? 0 : 1.6;
    stroke([cx - mw + 2, my + 2.5], [cx, my + 4], [cx + mw - 2, my + 2.5], 2, 2, lip);
    stroke([cx - mw, my - c * 0.4], [cx, my + c], [cx + mw, my - c * 0.4], 1.4, 1.4, line);
  }

  // Les cheveux du devant : tout ce qui est au-dessus de la ligne de naissance, un peu plus large que la tête.
  const side = hash01(f.id, 45) < 0.5 ? -1 : 1;
  const hairline = (x: number) => {
    const u = ((x - cx) / 22) * side;
    if (elder) return top + 7 + (long || bun ? 5 : 2) * u * u;
    if (bun) return top + 9 + 7 * u * u;
    if (long) return top + 8 + 13 * Math.abs(u + 0.15) ** 1.2;
    return top + (child ? 12 : 11) + 4 * u + (Math.floor((x + 400) / 4) % 2 ? 1.6 : 0);
  };
  const sideEnd = elder ? ey - 2 : ey - (child ? 3 : 1);
  const cap = (x: number, y: number) => {
    const y2 = top + (y - (top - 4)) * ((ey - top) / (ey - top + 4)), w = half(Math.max(top, y2));
    if (y < top - 4 || y > sideEnd || Math.abs(x - cx) > w + 2) return false;
    return y < hairline(x) || Math.abs(x - cx) > w - (elder ? 2.5 : 2) - Math.max(0, (ey - 8 - y) * 0.12);
  };
  paint((x, y) => head(x, y) && !cap(x, y) && cap(x, y - 2), s1);
  paint(cap, hair);
  paint((x, y) => cap(x, y) && x > cx + 13 - (y - top) * 0.1, hairD);
  for (let i = -3; i <= 3; i++) {
    const a = cx + i * 5.5;
    stroke([cx + (bun ? 0 : -side * 6), top - 3], [a, top], [cx + i * 7.5, top + 9], 1, 1, i % 2 ? hairD : hairL, cap);
  }
  if (f.chief) {
    paint((x, y) => Math.abs(x - cx) <= half(y) + 2 && y >= top + 8 && y <= top + 13, BAND);
    paint((x, y) => Math.abs(x - cx) <= half(y) + 2 && y >= top + 12 && y <= top + 13, shade(BAND, 0.72));
    paint(ell(cx, top + 10.5, 2.5, 2.5), 0xa03a28);
  }

  // Les sourcils, par-dessus les cheveux : c'est eux qui portent l'émotion.
  const brow = elder ? shade(hair, darkSkin ? 1 : 0.72) : darkSkin ? 0x1c1412 : mix(shade(look.hair, 0.62), INK, 0.25);
  const by = ey - (child ? 10 : 8);
  for (const d of [-1, 1]) {
    const inn = cx + d * (angry ? 3 : 4.5), out = cx + d * (child ? 16 : 17.5);
    if (angry) stroke([inn, by + 5], [cx + d * 9, by + 1], [out, by - 3], 4.6, 2.2, brow);
    else if (sad) stroke([inn, by - 4], [cx + d * 9, by - 1.5], [out, by + 3], elder ? 3 : 2.6, 1.6, brow);
    else stroke([inn, by + (h === 3 ? -1 : 0.5)], [cx + d * 10, by - 2], [out, by + 1.5], child ? 2 : elder ? 3.4 : 2.8, 1.4, brow);
    // Les plis entre les sourcils.
    if (angry) stroke([cx + d * 1.6, by + 4], [cx + d * 1.2, by], [cx + d * 2.4, by - 5], 1.3, 1, line, (x, y) => !cap(x, y));
    if (sad) stroke([cx + d * 1, by - 7], [cx + d * 4, by - 8], [cx + d * 8, by - 6], 1, 1, s2, (x, y) => head(x, y) && !cap(x, y));
  }

  // Les larmes : une traînée et sa goutte.
  if (sad) {
    const t = cx - ed - 1, a = ey + 3, L = child ? 8 : 12;
    stroke([t, a], [t - 1.5, a + L / 2], [t - 1, a + L], 1.6, 2, TEAR, head);
    paint(ell(t - 1, a + L + 1, 2, 2.6), TEAR);
    g[Math.round(a + L)]![Math.round(t - 2)] = 0xffffff;
    stroke([cx + ed + 1, a], [cx + ed + 2, a + 2], [cx + ed + 2, a + 4], 1.4, 1.6, TEAR, head);
  }

  // Le contour.
  for (let k = 0; k < 2; k++) {
    const e: P[] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y]![x] === null && NEXT_TO.some(([a, b]) => inside(x + a, y + b) && g[y + b]![x + a] !== null)) e.push([x, y]);
    for (const [x, y] of e) g[y]![x] = INK;
  }
  return g;
}

/** Les derniers dessins, prêts à poser : la bouche s'ouvre et se ferme plusieurs fois par seconde. */
const drawn = new Map<string, ImageData>();
const DRAWN_MAX = 64;

function imageOf(ctx: CanvasRenderingContext2D, face: Face, mouthOpen: boolean): ImageData {
  const key = [face.id, face.stage, face.hunger, face.emotion, face.chief, mouthOpen].join('|');
  const known = drawn.get(key);
  if (known) return known;
  const img = ctx.createImageData(N, N);
  portraitGrid(face, mouthOpen).forEach((row, y) =>
    row.forEach((c, x) => {
      if (c !== null) img.data.set([ch(c, 16), ch(c, 8), ch(c, 0), 255], (y * N + x) * 4);
    }),
  );
  if (drawn.size >= DRAWN_MAX) drawn.delete(drawn.keys().next().value!);
  drawn.set(key, img);
  return img;
}

/** Dessine le portrait dans un canevas de `PORTRAIT_SIZE` de côté. */
export function drawPortrait(canvas: HTMLCanvasElement, face: Face, mouthOpen = false): void {
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.putImageData(imageOf(ctx, face, mouthOpen), 0, 0);
}
