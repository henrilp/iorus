/**
 * La journée d'un villageois (fiche 0031) : où il se trouve à chaque instant de la saison.
 *
 * Un adulte sort de chez lui, pêche depuis sa cabane, prend sa barque jusqu'à l'îlot du grenier, à son tour dans
 * l'ordre de la rive, puis rentre. Le chef passe au grenier au moment des repas ; quand le grenier ne le nourrit pas, il
 * va d'abord pêcher ce qui lui manque (fiche 0042). Les enfants jouent
 * devant chez eux. La position ne dépend que du plan, de la maison, de l'identifiant et de l'instant : aucun tirage dans
 * le hasard du moteur. Sur l'eau, la scène montre une barque (ou la glace en hiver) : voir `onWater`.
 */
import { PHASES } from './choreography';
import { cabinPoint, doorPoint, onWater, shoreRank, type Point, type VillageMap } from './villageMap';
import { hash01 } from './visualHash';

export type Role = 'adult' | 'chief' | 'chiefFishing' | 'child';

interface Leg {
  t0: number;
  t1: number;
  path: Point[];
}

/** Chacun part un peu plus tôt ou plus tard que les autres. */
function lag(id: number): number {
  return (hash01(id, 9) - 0.5) * 0.02;
}

/** Devant sa porte, un peu décalé pour que la famille ne s'empile pas. */
export function walkHomeSpot(map: VillageMap, home: number, id: number): Point {
  const d = doorPoint(map, home);
  return { x: d.x + (hash01(id, 7) - 0.5) * 22, y: d.y + (hash01(id, 8) - 0.5) * 12 };
}

/** Sur la cabane de sa maison, d'où l'on pêche. Plusieurs adultes d'une même maison s'y serrent. */
export function walkCabinSpot(map: VillageMap, home: number, id: number): Point {
  const c = cabinPoint(map, home);
  return { x: c.x + (hash01(id, 1) - 0.5) * 14, y: c.y + (hash01(id, 2) - 0.5) * 8 };
}

/** Au bord de l'îlot, du côté de sa maison, devant le grenier. */
export function walkGranarySpot(map: VillageMap, home: number, id: number): Point {
  const c = cabinPoint(map, home);
  const i = map.islet;
  const a = Math.atan2(c.y - i.y, c.x - i.x) + (hash01(id, 3) - 0.5) * 0.5;
  const k = 0.72 + 0.14 * hash01(id, 4);
  return { x: i.x + i.rx * k * Math.cos(a), y: i.y + i.ry * k * Math.sin(a) };
}

/**
 * Quand ce villageois arrive au grenier : dans l'ordre de la rive, d'un bout à l'autre, sans décalage individuel
 * (les adultes d'une même maison arrivent ensemble). On voit ce que versent ceux qui passent juste avant et juste
 * après soi : ses voisins. C'est une mise en scène ; la règle reste « on voit ses voisins ».
 */
export function granaryArrival(map: VillageMap, home: number): number {
  return PHASES.granaryFirst + PHASES.granarySpread * shoreRank(map, home) + PHASES.crossing;
}

const cache = new WeakMap<VillageMap, Map<string, Leg[]>>();

function legs(map: VillageMap, home: number, id: number, role: Role): Leg[] {
  let byMap = cache.get(map);
  if (!byMap) cache.set(map, (byMap = new Map()));
  const key = `${home}:${id}:${role}`;
  let out = byMap.get(key);
  if (!out) byMap.set(key, (out = computeLegs(map, home, id, role)));
  return out;
}

function computeLegs(map: VillageMap, home: number, id: number, role: Role): Leg[] {
  const l = lag(id);
  const h = walkHomeSpot(map, home, id);
  const c = walkCabinSpot(map, home, id);
  const g = walkGranarySpot(map, home, id);
  if (role === 'chiefFishing') {
    // Il pêche avec les autres, rentre, puis passe au grenier au moment des repas.
    return [
      { t0: PHASES.cabinLeave + l, t1: PHASES.fishStart + l, path: [h, c] },
      { t0: PHASES.fishEnd + 0.04 + l, t1: PHASES.fishEnd + 0.1 + l, path: [c, h] },
      { t0: PHASES.chiefGranary - PHASES.crossing - 0.04 + l, t1: PHASES.chiefGranary + l, path: [h, c, g] },
      { t0: PHASES.chiefLeave + l, t1: PHASES.homeArrive - 0.02 + l, path: [g, c, h] },
    ];
  }
  if (role === 'chief') {
    return [
      { t0: PHASES.chiefGranary - PHASES.crossing - 0.04 + l, t1: PHASES.chiefGranary + l, path: [h, c, g] },
      { t0: PHASES.chiefLeave + l, t1: PHASES.homeArrive - 0.02 + l, path: [g, c, h] },
    ];
  }
  const arrive = granaryArrival(map, home);
  return [
    { t0: PHASES.cabinLeave + l, t1: PHASES.fishStart + l, path: [h, c] },
    { t0: arrive - PHASES.crossing, t1: arrive, path: [c, g] },
    { t0: arrive + PHASES.atGranary, t1: Math.min(PHASES.homeArrive, arrive + PHASES.atGranary + 0.1), path: [g, c, h] },
  ];
}

const smooth = (u: number) => u * u * (3 - 2 * u);

function along(path: Point[], u: number): Point {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
    lengths.push(d);
    total += d;
  }
  let target = u * total;
  for (let i = 1; i < path.length; i++) {
    const d = lengths[i - 1]!;
    if (target <= d || i === path.length - 1) {
      const k = d > 0 ? Math.min(1, target / d) : 1;
      const a = path[i - 1]!;
      const b = path[i]!;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    target -= d;
  }
  return path[path.length - 1]!;
}

export interface Pose extends Point {
  /** Vrai s'il se déplace à cet instant (pour l'animation). */
  moving: boolean;
  /** Vrai s'il pêche depuis sa cabane. */
  fishing: boolean;
  /** Vrai sur l'eau : en barque, ou sur la glace en hiver (une image seulement). */
  afloat: boolean;
}

/**
 * Où se trouve un villageois à l'instant t (0 à 1) de la saison. `home` : l'emplacement de sa maison.
 * `role` : un adulte pêche et dépose, le chef passe seulement au grenier, un enfant joue devant chez lui.
 */
export function walkPose(map: VillageMap, home: number, id: number, role: Role, t: number): Pose {
  const h = walkHomeSpot(map, home, id);
  if (role === 'child') {
    if (t > PHASES.homeArrive) return { ...h, moving: false, fishing: false, afloat: false };
    const phase = 2 * Math.PI * (t * 3 + hash01(id, 10));
    return { x: h.x + 16 * Math.cos(phase), y: h.y - 14 - 8 * Math.sin(phase), moving: true, fishing: false, afloat: false };
  }
  const all = legs(map, home, id, role);
  let last: Point = h;
  let fishing = false;
  for (const [i, leg] of all.entries()) {
    if (t < leg.t0) {
      // Entre l'arrivée à la cabane et le départ en barque, l'adulte pêche.
      fishing = (role === 'adult' || role === 'chiefFishing') && i === 1 && t >= PHASES.fishStart && t <= PHASES.fishEnd + 0.04;
      return { ...last, moving: false, fishing, afloat: onWater(map, last) };
    }
    if (t <= leg.t1) {
      const p = along(leg.path, smooth((t - leg.t0) / (leg.t1 - leg.t0)));
      return { ...p, moving: true, fishing: false, afloat: onWater(map, p) };
    }
    last = leg.path[leg.path.length - 1]!;
  }
  return { ...last, moving: false, fishing: false, afloat: onWater(map, last) };
}

/** Vrai quand le villageois a fini de pêcher cette saison. */
export function hasFished(id: number, t: number): boolean {
  return t >= PHASES.fishEnd + lag(id);
}

/** Vrai quand les adultes de cette maison ont déjà déposé leur part au grenier cette saison. */
export function hasGiven(map: VillageMap, home: number, t: number): boolean {
  return t >= granaryArrival(map, home);
}

/** Vrai pendant que les adultes de cette maison se tiennent au grenier pour déposer. */
export function atGranary(map: VillageMap, home: number, t: number): boolean {
  const a = granaryArrival(map, home);
  return t >= a && t < a + PHASES.atGranary;
}

/**
 * Vrai quand le villageois est chez lui, à l'intérieur : un adulte avant de partir pêcher et une fois rentré le soir ;
 * un enfant, le soir seulement (le jour, il joue devant la porte). Sa fenêtre est alors allumée, et on le trouve en
 * entrant chez lui.
 */
export function walkInside(map: VillageMap, home: number, id: number, role: Role, t: number): boolean {
  if (role === 'child') return t >= PHASES.homeArrive;
  const all = legs(map, home, id, role);
  const last = all[all.length - 1];
  if (!last) return false;
  // Le chef attend devant sa porte le moment des repas : on peut lui parler dans la journée.
  return t < PHASES.cabinLeave + lag(id) || t > last.t1 + 0.01;
}
