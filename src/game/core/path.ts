/**
 * Le chemin rouge (fiche 0041) : par où aller du joueur à son but, en contournant les maisons, le grenier et les arbres.
 * L'eau ne bloque pas : on la traverse en barque, ou sur la glace l'hiver.
 *
 * Une recherche A* sur une grille de `CELL` pixels, avec les obstacles mêmes de la marche (`blocked`), puis un lissage :
 * on garde un point seulement quand on ne voit plus le suivant en ligne droite. Pas de Phaser ni de DOM ici.
 */
import { blocked, cabinPoint, cemeteryCenter, doorPoint, type Point, type VillageMap } from './villageMap';
import type { GoalPlace } from './walk';

/** Côté d'une case de la grille, en pixels du monde. */
export const CELL = 16;

interface Grid {
  cols: number;
  rows: number;
  /** 1 : on ne peut pas s'y tenir. */
  wall: Uint8Array;
}

const grids = new WeakMap<VillageMap, Map<string, Grid>>();

function gridFor(map: VillageMap, occupied?: ReadonlySet<number>): Grid {
  let byMap = grids.get(map);
  if (!byMap) grids.set(map, (byMap = new Map()));
  const key = occupied ? [...occupied].sort((a, b) => a - b).join(',') : '*';
  let g = byMap.get(key);
  if (g) return g;
  const cols = Math.ceil(map.width / CELL);
  const rows = Math.ceil(map.height / CELL);
  const wall = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) wall[r * cols + c] = blocked(map, centerOf(c, r), 6, occupied) ? 1 : 0;
  }
  g = { cols, rows, wall };
  byMap.set(key, g);
  return g;
}

const centerOf = (c: number, r: number): Point => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });

function cellOf(g: Grid, p: Point): [number, number] {
  return [Math.max(0, Math.min(g.cols - 1, Math.floor(p.x / CELL))), Math.max(0, Math.min(g.rows - 1, Math.floor(p.y / CELL)))];
}

/** La case libre la plus proche, en cercles de plus en plus grands. */
function nearestFree(g: Grid, c: number, r: number): [number, number] {
  if (!g.wall[r * g.cols + c]) return [c, r];
  for (let d = 1; d < 12; d++) {
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= g.cols || rr >= g.rows) continue;
        if (!g.wall[rr * g.cols + cc]) return [cc, rr];
      }
    }
  }
  return [c, r];
}

/** Vrai si l'on peut aller en ligne droite de a à b sans heurter d'obstacle. */
export function clearLine(map: VillageMap, a: Point, b: Point, occupied?: ReadonlySet<number>): boolean {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(d / 5));
  for (let i = 1; i < n; i++) {
    const k = i / n;
    if (blocked(map, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, 6, occupied)) return false;
  }
  return true;
}

/**
 * Le chemin du point `from` au point `to` : une suite de points, `from` exclu, `to` (ou le point libre le plus proche)
 * compris. Vide si l'on y est déjà ; en ligne droite si aucun chemin n'est trouvé.
 */
export function findPath(map: VillageMap, from: Point, to: Point, occupied?: ReadonlySet<number>): Point[] {
  if (Math.hypot(to.x - from.x, to.y - from.y) < CELL) return [];
  if (clearLine(map, from, to, occupied)) return [to];
  const g = gridFor(map, occupied);
  const [sc, sr] = nearestFree(g, ...cellOf(g, from));
  const [tc, tr] = nearestFree(g, ...cellOf(g, to));
  const start = sr * g.cols + sc;
  const goal = tr * g.cols + tc;
  const n = g.cols * g.rows;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const h = (i: number) => Math.hypot((i % g.cols) - tc, Math.floor(i / g.cols) - tr);
  // Un tas binaire sur (estimation, case).
  const heap: [number, number][] = [];
  const push = (f: number, i: number) => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p]![0] <= heap[k]![0]) break;
      [heap[p], heap[k]] = [heap[k]!, heap[p]!];
      k = p;
    }
  };
  const pop = (): number => {
    const top = heap[0]![1];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k]!, heap[m]!];
        k = m;
      }
    }
    return top;
  };
  cost[start] = 0;
  push(h(start), start);
  const steps: [number, number, number][] = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  while (heap.length > 0) {
    const i = pop();
    if (closed[i]) continue;
    closed[i] = 1;
    if (i === goal) break;
    const c = i % g.cols;
    const r = Math.floor(i / g.cols);
    for (const [dc, dr, w] of steps) {
      const cc = c + dc;
      const rr = r + dr;
      if (cc < 0 || rr < 0 || cc >= g.cols || rr >= g.rows) continue;
      const j = rr * g.cols + cc;
      if (g.wall[j] || closed[j]) continue;
      // En diagonale, on ne rase pas le coin d'un obstacle.
      if (dc !== 0 && dr !== 0 && (g.wall[r * g.cols + cc] || g.wall[rr * g.cols + c])) continue;
      const k = cost[i]! + w;
      if (k < cost[j]!) {
        cost[j] = k;
        prev[j] = i;
        push(k + h(j), j);
      }
    }
  }
  if (prev[goal] === -1 && goal !== start) return [to];
  const cells: Point[] = [];
  for (let i = goal; i !== -1 && i !== start; i = prev[i]!) cells.push(centerOf(i % g.cols, Math.floor(i / g.cols)));
  cells.reverse();
  const end = blocked(map, to, 6, occupied) ? cells.at(-1) ?? to : to;
  const raw = [...cells.slice(0, -1), end];
  // Lissage : de chaque point gardé, on va au plus loin qu'on voit en ligne droite.
  const out: Point[] = [];
  let at = from;
  let k = 0;
  while (k < raw.length) {
    let far = k;
    for (let j = raw.length - 1; j > k; j--) {
      if (clearLine(map, at, raw[j]!, occupied)) {
        far = j;
        break;
      }
    }
    at = raw[far]!;
    out.push(at);
    k = far + 1;
  }
  return out;
}

/** Longueur d'un chemin depuis `from`. */
export function pathLength(from: Point, path: readonly Point[]): number {
  let total = 0;
  let at = from;
  for (const p of path) {
    total += Math.hypot(p.x - at.x, p.y - at.y);
    at = p;
  }
  return total;
}

/** Le point où mène un but : le milieu du cimetière, devant le grenier, la cabane ou la porte de la maison du joueur. */
export function goalPoint(map: VillageMap, place: GoalPlace, home: number): Point {
  switch (place) {
    case 'cemetery':
      return cemeteryCenter(map);
    case 'granary':
      return { x: map.granary.x + map.granary.width / 2, y: map.granary.y + map.granary.height + 12 };
    case 'cabin':
      return cabinPoint(map, home);
    case 'home':
      return freeToward(map, doorPoint(map, home), map.center);
  }
}

/** Le point libre le plus proche de p en allant vers `toward` (la porte des maisons des bouts touche presque leur mur). */
export function freeToward(map: VillageMap, p: Point, toward: Point): Point {
  const d = Math.hypot(toward.x - p.x, toward.y - p.y) || 1;
  for (let k = 0; k <= 40; k += 2) {
    const q = { x: p.x + ((toward.x - p.x) * k) / d, y: p.y + ((toward.y - p.y) * k) / d };
    if (!blocked(map, q)) return q;
  }
  return p;
}
