/**
 * Le chemin rouge dessiné (fiche 0041) : des tirets rouges du joueur à son but, des chevrons qui avancent vers lui, un
 * anneau qui pulse au but, et une flèche au bord de l'écran quand le but est hors champ. Le chemin vient de `findPath`,
 * recalculé quand le but change ou que le joueur s'en écarte. Rien ici ne touche la partie.
 */
import * as Phaser from 'phaser';
import { findPath } from '../core/path';
import type { Point, VillageMap } from '../core/villageMap';
import { PALETTE } from './art';

/** Le joueur s'écarte du chemin de plus que cela : on le recalcule. */
const STRAY = 40;
const DASH = 9;
const GAP = 7;
const CHEVRON_EVERY = 34;

export class GuideView {
  private readonly scene: Phaser.Scene;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly edge: Phaser.GameObjects.Graphics;
  private readonly ring: Phaser.GameObjects.Image;
  private path: Point[] = [];
  private goal: Point | null = null;
  private map: VillageMap | null = null;
  private lastFrom: Point | null = null;
  private computedAt = 0;

  /** `onRing` : clic sur le cercle du but (aller jusqu'au but et y agir). */
  constructor(scene: Phaser.Scene, onRing: () => void) {
    this.scene = scene;
    this.gfx = scene.add.graphics().setDepth(8_800);
    this.edge = scene.add.graphics().setDepth(9_700);
    this.ring = scene.add.image(0, 0, 'goal-ring').setDepth(8_801).setVisible(false);
    this.ring.setInteractive({ useHandCursor: true });
    this.ring.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      onRing();
    });
  }

  /** Les objets à cacher de la petite carte. */
  get objects(): Phaser.GameObjects.GameObject[] {
    return [this.edge];
  }

  /** Le chemin en cours, du joueur au but (le joueur exclu). */
  get route(): readonly Point[] {
    return this.path;
  }

  /** Efface le chemin. */
  hide(): void {
    this.gfx.clear();
    this.edge.clear();
    this.ring.setVisible(false);
    this.goal = null;
    this.path = [];
  }

  /** Dessine le chemin du joueur au but ; `moving` : le but bouge (un villageois), on recalcule plus souvent. */
  draw(map: VillageMap, from: Point, goal: Point, time: number, moving = false): void {
    const changed = !this.goal || this.map !== map || Math.hypot(goal.x - this.goal.x, goal.y - this.goal.y) > (moving ? 12 : 1);
    const strayed = this.lastFrom && this.distanceToPath(from) > STRAY;
    if (changed || strayed || (moving && time - this.computedAt > 400)) {
      this.map = map;
      this.goal = { ...goal };
      this.path = findPath(map, from, goal);
      this.computedAt = time;
    }
    this.lastFrom = { ...from };
    // On efface ce qui est déjà derrière le joueur.
    while (this.path.length > 1 && Math.hypot(this.path[0]!.x - from.x, this.path[0]!.y - from.y) < 14) this.path.shift();

    const g = this.gfx;
    g.clear();
    const pts = [from, ...this.path];
    // Les tirets et les chevrons avancent vers le but : leur place sur le chemin glisse avec le temps.
    const period = DASH + GAP;
    const shift = (time / 40) % period;
    const chevronShift = (time / 40) % CHEVRON_EVERY;
    let cum = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.01) continue;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const at = (d: number) => ({ x: a.x + ux * (d - cum), y: a.y + uy * (d - cum) });
      for (let gpos = shift + Math.floor((cum - shift) / period) * period; gpos < cum + len; gpos += period) {
        const d0 = Math.max(gpos, cum);
        const d1 = Math.min(gpos + DASH, cum + len);
        if (d1 <= d0) continue;
        const p0 = at(d0);
        const p1 = at(d1);
        g.lineStyle(4, 0x5a1a12, 0.35).lineBetween(p0.x, p0.y + 1, p1.x, p1.y + 1);
        g.lineStyle(3, PALETTE.path, 0.95).lineBetween(p0.x, p0.y, p1.x, p1.y);
      }
      for (let gpos = chevronShift + Math.ceil((cum - chevronShift) / CHEVRON_EVERY) * CHEVRON_EVERY; gpos < cum + len - 4; gpos += CHEVRON_EVERY) {
        if (gpos < 12) continue;
        const c = at(gpos);
        const sz = 5;
        g.lineStyle(2.5, 0xffffff, 0.95);
        g.lineBetween(c.x - ux * sz - uy * sz, c.y - uy * sz + ux * sz, c.x, c.y);
        g.lineBetween(c.x - ux * sz + uy * sz, c.y - uy * sz - ux * sz, c.x, c.y);
      }
      cum += len;
    }
    const end = pts[pts.length - 1]!;
    const pulse = 1 + 0.15 * Math.sin(time / 180);
    this.ring.setPosition(end.x, end.y).setScale(pulse).setVisible(true);
    this.drawEdgeArrow(end, time);
  }

  /** Quand le but est hors champ, une flèche au bord de l'écran, dans sa direction. */
  private drawEdgeArrow(goal: Point, time: number): void {
    const e = this.edge;
    e.clear();
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const margin = 26 / cam.zoom;
    if (view.contains(goal.x, goal.y)) return;
    const cx = view.centerX;
    const cy = view.centerY;
    const dx = goal.x - cx;
    const dy = goal.y - cy;
    const k = Math.min((view.width / 2 - margin) / Math.max(1e-6, Math.abs(dx)), (view.height / 2 - margin) / Math.max(1e-6, Math.abs(dy)));
    const x = cx + dx * k;
    const y = cy + dy * k;
    const a = Math.atan2(dy, dx);
    const s = (13 + 2 * Math.sin(time / 160)) / cam.zoom;
    const tip = { x: x + Math.cos(a) * s, y: y + Math.sin(a) * s };
    const l = { x: x + Math.cos(a + 2.5) * s, y: y + Math.sin(a + 2.5) * s };
    const r = { x: x + Math.cos(a - 2.5) * s, y: y + Math.sin(a - 2.5) * s };
    e.fillStyle(0xffffff, 0.95).fillCircle(x, y, s * 0.95);
    e.fillStyle(PALETTE.path, 1).fillTriangle(tip.x, tip.y, l.x, l.y, r.x, r.y);
  }

  private distanceToPath(p: Point): number {
    const pts = [this.lastFrom ?? p, ...this.path];
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) best = Math.min(best, segmentDistance(p, pts[i - 1]!, pts[i]!));
    return pts.length > 1 ? best : 0;
  }
}

function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
