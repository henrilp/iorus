/**
 * Le plan du village de pêcheurs (fiche 0031, « La carte »), pour la vie à pied comme pour l'observateur.
 *
 * Un lac à la rive légèrement irrégulière. Les maisons font un arc le long de la rive, au sud, dans l'ordre du moteur
 * (`Villager.home`, un entier, négatif pour les maisons ajoutées au bout gauche) : deux maisons voisines à l'écran sont
 * voisines dans le moteur. L'arc couvre environ la moitié du tour au départ et grandit par ses deux bouts. Un déversoir,
 * au nord, sépare les deux bouts : l'arc ne se referme jamais, comme les deux bouts de la rive ne sont pas voisins.
 * Chaque maison a sa cabane de pêche sur l'eau et sa barque. Le grenier est sur un îlot, face au milieu de l'arc.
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
    trees: [],
  };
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
      // Plus dense loin du village : une clairière derrière les maisons, la forêt au bord du monde.
      const edge = Math.min(p.x, p.y, map.width - p.x, map.height - p.y);
      const density = edge < 150 ? 0.95 : fromCenter < map.houseRadius + 180 ? 0.12 : 0.4;
      if (hash01(i, 33) > density) continue;
      trees.push({ ...p, size: hash01(i, 34) });
    }
  }
  return trees;
}

/**
 * Vrai si un personnage centré en p ne peut pas s'y tenir : le bord du monde, le grenier, les maisons, les arbres.
 * `occupied` : emplacements où une maison est bâtie (sinon tous ceux du plan comptent).
 */
export function blocked(map: VillageMap, p: Point, r = BODY_RADIUS, occupied?: ReadonlySet<number>): boolean {
  if (p.x < r || p.y < r || p.x > map.width - r || p.y > map.height - r) return true;
  if (inRect(p, map.granary, r)) return true;
  const homes = occupied ?? range(map.minHome, map.maxHome);
  for (const h of homes) if (inRect(p, houseRect(map, h), r)) return true;
  for (const t of map.trees) if (dist(p, t) < 9 + r) return true;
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

/** Les lieux où le joueur peut agir : le grenier (sur l'îlot), sa cabane (pêcher), sa porte (dormir). */
export type Place = 'granary' | 'cabin' | 'home' | null;

/** Où se trouve le joueur, pour les gestes. `home` : l'emplacement de sa maison. */
export function placeAt(map: VillageMap, p: Point, home: number): Place {
  if (inEllipse(p, map.islet, 1.35)) return 'granary';
  if (dist(p, cabinPoint(map, home)) < 40) return 'cabin';
  if (dist(p, doorPoint(map, home)) < 34) return 'home';
  return null;
}
