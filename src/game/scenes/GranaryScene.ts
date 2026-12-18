/**
 * L'intérieur du grenier (fiches 0041 et 0044) : on y entre par la porte, sur l'îlot. Les claies de poisson séché, sur
 * trois étagères, se remplissent avec le stock ; une toise peinte au mur dit s'il est vide, bas, moyen ou haut, en
 * saisons de repas de tout le village. Au comptoir, les pêcheurs viennent déposer, chacun à son tour dans l'ordre de la
 * rive : ce qu'ils posent s'affiche au-dessus d'eux. La scène lit la session et ne décide de rien.
 */
import type * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { villagerName } from '../../vie/names';
import { GRANARY_HIGH, granaryLevel, granarySlots, villageNeed } from '../core/mapState';
import { PALETTE } from './art';
import { RoomScene, type RoomPerson, type RoomWorld } from './RoomScene';

const SHELVES = 3;
const PER_SHELF = 6;
const SLOTS = SHELVES * PER_SHELF;
const TEXT = { fontFamily: 'system-ui, sans-serif', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 } as const;
/** La toise : son bord gauche, et le haut et le bas de sa règle. */
const GAUGE = { x: 186, top: 24, bottom: 140 } as const;

export class GranaryScene extends RoomScene {
  private hung: Phaser.GameObjects.Image[] = [];
  private pile: Phaser.GameObjects.Image[] = [];
  private marker!: Phaser.GameObjects.Triangle;
  private shown = { fish: -1, need: -1 };
  /** Ceux dont le dépôt s'est déjà affiché pendant cette visite. */
  private floated = new Set<number>();

  constructor(world: RoomWorld) {
    super('granary', world);
  }

  protected drawRoom(): void {
    this.hung = [];
    this.pile = [];
    this.floated = new Set();
    this.shown = { fish: -1, need: -1 };
    const g = this.add.graphics();
    this.walls(g, 'planks');

    // Trois étagères de claies.
    for (let r = 0; r < SHELVES; r++) {
      const y = 34 + r * 38;
      g.fillStyle(0x3e2a1a, 1).fillRect(16, y + 16, 162, 4);
      g.fillStyle(0x8a6440, 1).fillRect(16, y + 15, 162, 2);
      for (let c = 0; c <= PER_SHELF; c++) g.fillStyle(0x3e2a1a, 1).fillRect(16 + c * 26.8, y - 4, 2, 22);
    }
    for (let i = 0; i < SLOTS; i++) {
      const r = Math.floor(i / PER_SHELF);
      const c = i % PER_SHELF;
      const x = 30 + c * 26.8;
      const y = 34 + r * 38;
      this.hung.push(...[-6, 0, 6].map((dx, k) => this.add.image(x + dx, y + 4 + (k % 2) * 3, 'fish').setRotation(Math.PI / 2).setScale(1.3).setVisible(false)));
    }

    // La toise : vide, bas, moyen, haut.
    const { x: gx, top, bottom } = GAUGE;
    g.fillStyle(0xe0bf92, 1).fillRect(gx, top, 12, bottom - top);
    g.lineStyle(1, 0x2b2420, 1).strokeRect(gx, top, 12, bottom - top);
    const level = (seasons: number) => bottom - ((bottom - top) * Math.min(seasons, GRANARY_HIGH + 1)) / (GRANARY_HIGH + 1);
    const marks: [number, string][] = [
      [-0.35, tr('life.inside.level.empty')],
      [0.55, tr('life.inside.level.low')],
      [2, tr('life.inside.level.medium')],
      [GRANARY_HIGH + 0.5, tr('life.inside.level.high')],
    ];
    for (const y of [level(1), level(GRANARY_HIGH)]) g.lineStyle(2, 0x2b2420, 1).lineBetween(gx - 3, y, gx + 15, y);
    for (const [seasons, label] of marks) this.add.text(gx + 16, level(seasons), label, { ...TEXT, fontSize: '7px' }).setOrigin(0, 0.5);
    this.marker = this.add.triangle(gx - 6, bottom, 0, 0, 0, 10, 8, 5, PALETTE.path).setOrigin(0.5);

    // Le comptoir, où l'on pose le poisson apporté.
    g.fillStyle(0x2b2420, 1).fillRect(220, 122, 70, 38);
    g.fillStyle(0xc9a26e, 1).fillRect(222, 124, 66, 7);
    g.fillStyle(0xa07a4c, 1).fillRect(224, 131, 62, 27);
    for (let x = 230; x < 284; x += 10) g.fillStyle(0x8a6440, 1).fillRect(x, 131, 1, 27);
    for (let i = 0; i < 8; i++) this.pile.push(this.add.image(232 + (i % 4) * 14, 120 - Math.floor(i / 4) * 4, 'fish').setVisible(false).setDepth(130));
    this.add.text(255, 104, tr('room.granary.counter'), { ...TEXT, fontSize: '7px' }).setOrigin(0.5, 1);
  }

  /** Les pêcheurs au comptoir en ce moment, en file devant lui. */
  protected peopleNow(): RoomPerson[] {
    const s = this.world.session;
    return s.granaryVisitors(s.progress).map((v, i) => ({ id: v.id, x: 236 + ((i * 18) % 54), y: 178 + (i % 2) * 10, child: false }));
  }

  protected refresh(): void {
    const s = this.world.session;
    const t = s.progress;
    // Un dépôt s'affiche une fois, quand le pêcheur arrive au comptoir.
    for (const v of s.granaryVisitors(t)) {
      if (this.floated.has(v.id)) continue;
      this.floated.add(v.id);
      const i = this.floated.size - 1;
      const text = v.deposited >= 0.5 ? tr('room.granary.gives', { name: villagerName(v.id), n: Math.round(v.deposited) }) : tr('room.granary.nothing', { name: villagerName(v.id) });
      const x = 236 + ((i * 18) % 54);
      const label = this.add.text(x, 150 - (i % 3) * 10, text, { ...TEXT, fontSize: '7px', color: v.deposited >= 0.5 ? '#f6d77a' : '#fffaf0' }).setOrigin(0.5, 1).setDepth(6_000);
      this.tweens.add({ targets: label, y: 120, alpha: 0, delay: 1600, duration: 2400, ease: 'Sine.easeOut', onComplete: () => label.destroy() });
    }
    const here = s.granaryVisitors(t).reduce((a, v) => a + v.deposited, 0);
    this.pile.forEach((img, i) => img.setVisible(i < Math.min(8, Math.round(here))));

    const fish = Math.round(s.granaryShown(t));
    const need = villageNeed(s.sim);
    if (fish === this.shown.fish && need === this.shown.need) return;
    this.shown = { fish, need };
    const filled = granarySlots(fish, need, SLOTS);
    // Chaque claie porte trois poissons ; une claie à moitié pleine pour les petits stocks.
    this.hung.forEach((img, i) => img.setVisible(Math.floor(i / 3) < filled));
    const seasons = need > 0 ? fish / need : 0;
    const { top, bottom } = GAUGE;
    this.marker.setY(bottom - ((bottom - top) * Math.min(seasons, GRANARY_HIGH + 1)) / (GRANARY_HIGH + 1));
    this.title.setText(tr('life.inside.title', { n: fish, level: tr(`life.inside.level.${granaryLevel(fish, need)}`) }));
  }
}
