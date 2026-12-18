/**
 * Le plan du village de pêcheurs (fiche 0031, « La carte »), pour la vie à pied comme pour l'observateur.
 *
 * Un lac à la rive légèrement irrégulière. Les maisons font un arc le long de la rive, au sud, dans l'ordre du moteur
 * (`Villager.home`, un entier, négatif pour les maisons ajoutées au bout gauche) : deux maisons voisines à l'écran sont
 * voisines dans le moteur. L'arc couvre environ la moitié du tour au départ et grandit par ses deux bouts. Un déversoir,
 * au nord, sépare les deux bouts : l'arc ne se referme jamais, comme les deux bouts de la rive ne sont pas voisins.
 * Chaque maison a sa cabane de pêche sur l'eau et sa barque. Le grenier est sur un îlot, face au milieu de l'arc.
 * Le cimetière est derrière les maisons, au sud-ouest, dans la clairière (fiche 0041) : une tombe par mort, rangée par rangée.
 * Une clôture le ferme du côté du village, avec une seule entrée, et sur ses côtés ; il reste ouvert vers la forêt, où
 * les rangées s'ajoutent quand la place manque (fiche 0044). On ne passe pas à travers la clôture.
 *
 * L'eau n'est pas un obstacle : on la traverse en barque (en hiver, sur la glace), à la même vitesse qu'à pied.
 * La cabane, la barque, la glace, l'îlot et le déversoir sont du décor : ils ne changent aucune règle.
 *
 * Les irrégularités (la rive, les arbres) viennent de constantes et de l'identifiant, jamais du hasard du moteur.
 * Pas de Phaser ni de DOM ici : la géométrie, les obstacles et les lieux sont testés sans navigateur.
 */
import { hash01 } from './visualHash';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface Tree extends Point {
  /** 0 à 1 : taille et teinte, tirées de la position. */
  size: number;
}

export interface VillageMap {
  width: number;
  height: number;
  /** Centre du lac. */
  center: Point;
  /** Rayon moyen de la rive ; la vraie rive varie autour (voir `shoreRadius`). */
  lakeRadius: number;
  /** La rive, en polygone fermé (pour le dessin). */
  shore: Point[];
  /** Rayon du cercle où sont posées les maisons. */
  houseRadius: number;
  /** Écart d'angle entre deux emplacements de maison. */
  plotAngle: number;
  /** Emplacement placé au milieu de l'arc (au sud). */
  midHome: number;
  /** Plus petit et plus grand emplacement de maison. */
  minHome: number;
  maxHome: number;
  /** L'îlot du grenier, et le grenier qui est dessus. */
  islet: Ellipse;
  granary: Rect;
  /** Le déversoir : l'eau sort du lac au nord, entre les deux bouts de l'arc. */
  spillway: { angle: number; halfAngle: number; channel: Rect };
  /** Le cimetière, derrière les maisons (fiche 0041) : sa partie close. Les rangées continuent au-delà, vers la forêt. */
  cemetery: Rect;
  trees: Tree[];
}

/** Écart entre deux emplacements de maison, en pixels du monde, le long de l'arc. */
const PLOT = 74;
/** L'arc couvre environ la moitié du tour au départ. */
const START_ARC = Math.PI;
/** Demi-angle laissé libre autour du déversoir : les deux bouts de l'arc ne s'y rejoignent jamais. */
const SPILLWAY_HALF = 0.22;
const SOUTH = Math.PI / 2;
const NORTH = -Math.PI / 2;
/** Des maisons à la rive : la plage, où sont les portes. */
const BEACH = 96;
export const HOUSE_SIZE = { width: 38, height: 30 } as const;
export const CABIN_SIZE = { width: 20, height: 16 } as const;
const GRANARY_SIZE = { width: 74, height: 62 } as const;
const MARGIN = 260;
const MIN_HOUSE_RADIUS = 360;
/** Le cimetière : sa taille, et où il est, derrière les maisons (angle depuis le sud, vers l'ouest, et distance aux maisons). */
const CEMETERY_SIZE = { width: 156, height: 104 } as const;
const CEMETERY_ANGLE = 0.34;
const CEMETERY_BEHIND = 150;
/** Tombes par rangée, et rangées dans la partie close ; au-delà, les rangées continuent vers la forêt (fiche 0044). */
export const GRAVE_COLUMNS = 8;
export const GRAVE_ROWS = 5;
/** Écart entre deux rangées de tombes, en pixels du monde. */
const GRAVE_ROW_STEP = (CEMETERY_SIZE.height - 34) / (GRAVE_ROWS - 1);
/** Demi-largeur de l'entrée du cimetière, du côté du village : de quoi y passer, au pas d'une case du chemin. */
export const CEMETERY_GATE = 20;
/** Rayon d'un personnage, pour les collisions. */
export const BODY_RADIUS = 6;

/**
 * Construit le plan pour les emplacements de `minHome` à `maxHome`. `startCount` est le nombre de maisons au départ
 * (la taille du village) : il fixe la taille du lac, qui ne change plus tant que l'arc tient sans toucher au déversoir.
 */
export function buildVillageMap(minHome: number, maxHome: number, startCount = maxHome - minHome + 1): VillageMap {
  const lo = Math.min(minHome, maxHome);
  const hi = Math.max(minHome, maxHome);
  let houseRadius = Math.max(MIN_HOUSE_RADIUS, (Math.max(1, startCount) * PLOT) / START_ARC);
  let plotAngle = PLOT / houseRadius;
  let midHome = (Math.max(1, startCount) - 1) / 2;
  // L'arc a grandi jusqu'au déversoir : on le recentre et on agrandit le lac.
  const room = Math.PI - SPILLWAY_HALF - plotAngle / 2;
  if ((hi - midHome) * plotAngle > room || (midHome - lo) * plotAngle > room) {
    midHome = (lo + hi) / 2;
    plotAngle = (2 * (Math.PI - SPILLWAY_HALF)) / (hi - lo + 1);
    houseRadius = Math.max(houseRadius, PLOT / plotAngle);
  }
  const lakeRadius = houseRadius - BEACH - 14;
  const size = 2 * (houseRadius + MARGIN);
  const center = { x: size / 2, y: size / 2 };

  // L'îlot, face au milieu de l'arc et un peu décentré.
  const islet: Ellipse = { x: center.x + 0.1 * lakeRadius, y: center.y + 0.22 * lakeRadius, rx: 96, ry: 74 };
  const granary: Rect = {
    x: islet.x - GRANARY_SIZE.width / 2,
    y: islet.y - GRANARY_SIZE.height / 2 - 14,
    ...GRANARY_SIZE,
  };

  const map: VillageMap = {
    width: size,
    height: size,
    center,
    lakeRadius,
    shore: [],
    houseRadius,
    plotAngle,
    midHome,
    minHome: lo,
    maxHome: hi,
    islet,
    granary,
    spillway: { angle: NORTH, halfAngle: SPILLWAY_HALF, channel: { x: 0, y: 0, width: 0, height: 0 } },
    cemetery: { x: 0, y: 0, ...CEMETERY_SIZE },
    trees: [],
  };
  const yard = polar(map, SOUTH + CEMETERY_ANGLE, houseRadius + CEMETERY_BEHIND);
  map.cemetery = { x: yard.x - CEMETERY_SIZE.width / 2, y: yard.y - CEMETERY_SIZE.height / 2, ...CEMETERY_SIZE };
  const top = center.y - shoreRadius(map, NORTH);
  map.spillway.channel = { x: center.x - 22, y: 0, width: 44, height: top + 8 };
  map.shore = Array.from({ length: 180 }, (_, i) => {
    const a = (2 * Math.PI * i) / 180;
    return polar(map, a, shoreRadius(map, a));
  });
  map.trees = plantTrees(map);
  return map;
}

/** Le rayon de la rive dans une direction : légèrement irrégulier, toujours le même pour un même lac. */
export function shoreRadius(map: VillageMap, angle: number): number {
  // En pixels, et pas en part du rayon : la plage entre les portes et les cabanes garde sa largeur sur un grand lac.
  const wobble = 16 * Math.sin(3 * angle + 0.7) + 10 * Math.sin(7 * angle + 2.1) + 5 * Math.sin(13 * angle + 4.4);
  return map.lakeRadius + wobble;
}

export function polar(map: VillageMap, angle: number, radius: number): Point {
  return { x: map.center.x + radius * Math.cos(angle), y: map.center.y + radius * Math.sin(angle) };
}

function angleOf(map: VillageMap, p: Point): number {
  return Math.atan2(p.y - map.center.y, p.x - map.center.x);
}

/** Angle d'un emplacement de maison : le milieu de l'arc au sud, les `home` croissants vers l'est. */
export function homeAngle(map: VillageMap, home: number): number {
  return SOUTH - (home - map.midHome) * map.plotAngle;
}

/** Rang d'un emplacement le long de la rive, de 0 (bout ouest) à 1 (bout est). */
export function shoreRank(map: VillageMap, home: number): number {
  const span = map.maxHome - map.minHome;
  return span > 0 ? Math.min(1, Math.max(0, (home - map.minHome) / span)) : 0.5;
}

/** Centre de la maison d'un emplacement. */
export function housePoint(map: VillageMap, home: number): Point {
  return polar(map, homeAngle(map, home), map.houseRadius);
}

export function houseRect(map: VillageMap, home: number): Rect {
  const p = housePoint(map, home);
  return { x: p.x - HOUSE_SIZE.width / 2, y: p.y - HOUSE_SIZE.height / 2, width: HOUSE_SIZE.width, height: HOUSE_SIZE.height };
}

/** Le pas de la porte : les maisons regardent le lac. */
export function doorPoint(map: VillageMap, home: number): Point {
  return polar(map, homeAngle(map, home), map.houseRadius - HOUSE_SIZE.height / 2 - 12);
}

/** La cabane de pêche de la maison, sur l'eau, juste devant la rive. C'est là qu'on lance sa ligne. */
export function cabinPoint(map: VillageMap, home: number): Point {
  const a = homeAngle(map, home);
  return polar(map, a, shoreRadius(map, a) - 26);
}

/** Où la barque de la maison est amarrée, à côté de la cabane. */
export function boatPoint(map: VillageMap, home: number): Point {
  const a = homeAngle(map, home);
  const c = cabinPoint(map, home);
  return { x: c.x - 20 * Math.sin(a), y: c.y + 20 * Math.cos(a) };
}

/** Le bout de la ligne de pêche, au large de la cabane. */
export function lineEndPoint(map: VillageMap, home: number): Point {
  const a = homeAngle(map, home);
  return polar(map, a, shoreRadius(map, a) - 26 - 70);
}

const inRect = (p: Point, r: Rect, m = 0) => p.x >= r.x - m && p.x <= r.x + r.width + m && p.y >= r.y - m && p.y <= r.y + r.height + m;
const inEllipse = (p: Point, e: Ellipse, k = 1) => ((p.x - e.x) / (e.rx * k)) ** 2 + ((p.y - e.y) / (e.ry * k)) ** 2 <= 1;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Vrai sur l'îlot du grenier. */
export function onIslet(map: VillageMap, p: Point): boolean {
  return inEllipse(p, map.islet);
}

/**
 * Vrai sur l'eau (le lac ou le déversoir), hors de l'îlot : on y est en barque, ou sur la glace en hiver.
 * Une image seulement : l'eau ne ralentit pas et n'arrête personne.
 */
export function onWater(map: VillageMap, p: Point): boolean {
  if (onIslet(map, p)) return false;
  if (inRect(p, map.spillway.channel)) return true;
  return dist(p, map.center) < shoreRadius(map, angleOf(map, p));
}

/** Vrai si l'angle tombe dans l'ouverture du déversoir. */
function nearSpillway(map: VillageMap, angle: number, extra = 0): boolean {
  let d = Math.abs(angle - map.spillway.angle) % (2 * Math.PI);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return d < map.spillway.halfAngle + extra;
}

function plantTrees(map: VillageMap): Tree[] {
  const trees: Tree[] = [];
  const stepPx = 46;
  let i = 0;
  for (let y = 20; y < map.height - 10; y += stepPx) {
    for (let x = 20; x < map.width - 10; x += stepPx) {
      i++;
      const p = { x: x + (hash01(i, 31) - 0.5) * 34, y: y + (hash01(i, 32) - 0.5) * 34 };
      const fromCenter = dist(p, map.center);
      if (fromCenter < map.houseRadius + 60) continue;
      if (inRect(p, map.spillway.channel, 30) || nearSpillway(map, angleOf(map, p), 0.02)) continue;
      if (inRect(p, cemeteryGround(map), 34)) continue;
      // Plus dense loin du village : une clairière derrière les maisons, la forêt au bord du monde.
      const edge = Math.min(p.x, p.y, map.width - p.x, map.height - p.y);
      const density = edge < 150 ? 0.95 : fromCenter < map.houseRadius + 180 ? 0.12 : 0.4;
      if (hash01(i, 33) > density) continue;
      trees.push({ ...p, size: hash01(i, 34) });
    }
  }
  return trees;
}

/** Les clôtures du cimetière, en segments : le côté du village, de part et d'autre de l'entrée, puis les deux côtés. */
export function cemeteryFences(map: VillageMap): [Point, Point][] {
  const c = map.cemetery;
  const gx = c.x + c.width / 2;
  const top = c.y;
  const bottom = c.y + c.height;
  return [
    [{ x: c.x, y: top }, { x: gx - CEMETERY_GATE, y: top }],
    [{ x: gx + CEMETERY_GATE, y: top }, { x: c.x + c.width, y: top }],
    [{ x: c.x, y: top }, { x: c.x, y: bottom }],
    [{ x: c.x + c.width, y: top }, { x: c.x + c.width, y: bottom }],
  ];
}

function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const k = len > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - (a.x + k * dx), p.y - (a.y + k * dy));
}

/**
 * Vrai si un personnage centré en p ne peut pas s'y tenir : le bord du monde, le grenier, les maisons, les arbres, la
 * clôture du cimetière.
 * `occupied` : emplacements où une maison est bâtie (sinon tous ceux du plan comptent).
 */
export function blocked(map: VillageMap, p: Point, r = BODY_RADIUS, occupied?: ReadonlySet<number>): boolean {
  if (p.x < r || p.y < r || p.x > map.width - r || p.y > map.height - r) return true;
  if (inRect(p, map.granary, r)) return true;
  const homes = occupied ?? range(map.minHome, map.maxHome);
  for (const h of homes) if (inRect(p, houseRect(map, h), r)) return true;
  for (const t of map.trees) if (dist(p, t) < 9 + r) return true;
  for (const [a, b] of cemeteryFences(map)) if (segmentDistance(p, a, b) <= r + 2.5) return true;
  return false;
}

function range(lo: number, hi: number): number[] {
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

/** Déplace un personnage de (dx, dy) en glissant le long des obstacles. Renvoie la nouvelle position. */
export function moveBody(map: VillageMap, from: Point, dx: number, dy: number, occupied?: ReadonlySet<number>): Point {
  const full = { x: from.x + dx, y: from.y + dy };
  if (!blocked(map, full, BODY_RADIUS, occupied)) return full;
  const xOnly = { x: from.x + dx, y: from.y };
  if (dx !== 0 && !blocked(map, xOnly, BODY_RADIUS, occupied)) return xOnly;
  const yOnly = { x: from.x, y: from.y + dy };
  if (dy !== 0 && !blocked(map, yOnly, BODY_RADIUS, occupied)) return yOnly;
  return from;
}

/** Les lieux où le joueur peut agir : le grenier (sur l'îlot), sa cabane (pêcher), sa porte (dormir), le cimetière. */
export type Place = 'granary' | 'cabin' | 'home' | 'cemetery' | null;

/** Où se trouve le joueur, pour les gestes. `home` : l'emplacement de sa maison. */
export function placeAt(map: VillageMap, p: Point, home: number): Place {
  if (inEllipse(p, map.islet, 1.35)) return 'granary';
  if (inRect(p, cemeteryGround(map), 14)) return 'cemetery';
  if (dist(p, cabinPoint(map, home)) < 40) return 'cabin';
  if (dist(p, doorPoint(map, home)) < 34) return 'home';
  return null;
}

/** Le milieu du cimetière. */
export function cemeteryCenter(map: VillageMap): Point {
  const c = map.cemetery;
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
}

/**
 * Le terrain du cimetière : sa partie close, et la clairière au-delà, vers la forêt, où les rangées continuent (fiche
 * 0044). Aucun arbre n'y pousse.
 */
export function cemeteryGround(map: VillageMap): Rect {
  const c = map.cemetery;
  return { x: c.x, y: c.y, width: c.width, height: Math.max(c.height, graveSlots(map) / GRAVE_COLUMNS * GRAVE_ROW_STEP + 34) };
}

/** Rangées ajoutées hors de la clôture, vers la forêt, quand la partie close est pleine. */
const GRAVE_ROWS_OUTSIDE = 5;

/**
 * Combien de tombes tiennent : la partie close, puis quelques rangées vers la forêt (sans dépasser le bord du monde) ;
 * au-delà, les plus anciennes rejoignent le tas de pierres commun.
 */
export function graveSlots(map: VillageMap): number {
  const c = map.cemetery;
  const room = Math.floor((map.height - 60 - (c.y + 26)) / GRAVE_ROW_STEP) + 1;
  return GRAVE_COLUMNS * Math.max(GRAVE_ROWS, Math.min(GRAVE_ROWS + GRAVE_ROWS_OUTSIDE, room));
}

/**
 * La place d'une tombe dans le cimetière, par rang d'ancienneté parmi les tombes montrées (0 : la plus ancienne), rangée
 * par rangée depuis l'entrée, puis vers la forêt. Le haut du cimetière garde la place du tas de pierres commun.
 */
export function graveSpot(map: VillageMap, slot: number): Point {
  const c = map.cemetery;
  const i = Math.max(0, Math.min(graveSlots(map) - 1, Math.floor(slot)));
  const col = i % GRAVE_COLUMNS;
  const row = Math.floor(i / GRAVE_COLUMNS);
  const dx = (c.width - 24) / (GRAVE_COLUMNS - 1);
  return { x: c.x + 12 + col * dx, y: c.y + 26 + row * GRAVE_ROW_STEP };
}

/** Le tas de pierres commun, où vont les plus anciennes tombes quand les rangées sont pleines. */
export function cairnPoint(map: VillageMap): Point {
  const c = map.cemetery;
  return { x: c.x + c.width - 16, y: c.y + 10 };
}

/**
 * Où se tiennent les présents d'un enterrement : en demi-cercle devant les tombes, à distance égale, dans l'ordre
 * donné. Ne dépend que du plan et du rang.
 */
export function mournerSpot(map: VillageMap, graves: readonly Point[], rank: number, count: number): Point {
  const fallback = cemeteryCenter(map);
  const cx = graves.length > 0 ? graves.reduce((a, g) => a + g.x, 0) / graves.length : fallback.x;
  const cy = graves.length > 0 ? graves.reduce((a, g) => a + g.y, 0) / graves.length : fallback.y;
  const n = Math.max(1, count);
  const a = Math.PI * (0.12 + (0.76 * (rank + 0.5)) / n);
  const spread = Math.max(0, Math.max(...graves.map((g) => Math.abs(g.x - cx)), 0));
  return { x: cx + (30 + spread) * Math.cos(a), y: cy + 8 + 22 * Math.sin(a) };
}
