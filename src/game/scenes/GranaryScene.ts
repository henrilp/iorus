/**
 * L'intérieur du grenier (fiche 0041) : on y entre par la porte, sur l'îlot. Les claies de poisson séché, sur trois
 * étagères, se remplissent avec le stock ; une toise peinte au mur dit s'il est vide, bas, moyen ou haut, en saisons de
 * repas de tout le village. La scène lit la session et ne décide de rien.
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { GRANARY_HIGH, granaryLevel, granarySlots } from '../core/mapState';
import { PALETTE, makeArt, villagerLook } from './art';

/** Ce que la scène montre : le stock et ce que mange le village en une saison. */
export interface GranaryView {
  fish(): number;
  villageNeed(): number;
  playerId(): number;
}

const W = 320;
const H = 220;
const SHELVES = 3;
const PER_SHELF = 8;
const SLOTS = SHELVES * PER_SHELF;
const TEXT = { fontFamily: 'system-ui, sans-serif', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 } as const;

export class GranaryScene extends Phaser.Scene {
  private readonly view: GranaryView;
  private hung: Phaser.GameObjects.Image[] = [];
  private marker!: Phaser.GameObjects.Triangle;
  private title!: Phaser.GameObjects.Text;
  private shown = { fish: -1, need: -1 };

  constructor(view: GranaryView) {
    super('granary');
    this.view = view;
  }

  create(): void {
    // La scène se relance à chaque visite : ce qui était dessiné à la précédente ne l'est plus.
    this.shown = { fish: -1, need: -1 };
    this.hung = [];
    makeArt(this);
    const g = this.add.graphics();
    // Le mur du fond, en planches, et le sol de terre battue.
    g.fillStyle(0x5e4129, 1).fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 16) {
      g.fillStyle(x % 32 === 0 ? 0x6b4a30 : 0x634529, 1).fillRect(x, 0, 15, 150);
      g.fillStyle(0x4a3220, 1).fillRect(x + 15, 0, 1, 150);
    }
    g.fillStyle(0x8a6a48, 1).fillRect(0, 150, W, H - 150);
    g.fillStyle(0x7a5c3c, 1).fillRect(0, 150, W, 3);
    // Les poutres.
    g.fillStyle(0x3e2a1a, 1).fillRect(0, 0, W, 8).fillRect(0, 0, 8, 150).fillRect(W - 8, 0, 8, 150);
    // La lumière de la porte ouverte, au bas de l'image.
    g.fillStyle(0xf6d77a, 0.18).fillTriangle(W / 2 - 30, H, W / 2 + 30, H, W / 2, 150);

    // Trois étagères de claies.
    for (let r = 0; r < SHELVES; r++) {
      const y = 34 + r * 38;
      g.fillStyle(0x3e2a1a, 1).fillRect(20, y + 16, 220, 4);
      g.fillStyle(0x8a6440, 1).fillRect(20, y + 15, 220, 2);
      for (let c = 0; c <= PER_SHELF; c++) g.fillStyle(0x3e2a1a, 1).fillRect(20 + c * 27.5, y - 4, 2, 22);
    }
    for (let i = 0; i < SLOTS; i++) {
      const r = Math.floor(i / PER_SHELF);
      const c = i % PER_SHELF;
      const x = 34 + c * 27.5;
      const y = 34 + r * 38;
      const fish = [-6, 0, 6].map((dx, k) => this.add.image(x + dx, y + 4 + (k % 2) * 3, 'fish').setRotation(Math.PI / 2).setScale(1.3).setVisible(false));
      this.hung.push(...fish);
    }

    // La toise, au mur de droite : vide, bas, moyen, haut.
    const gx = 262;
    const top = 24;
    const bottom = 140;
    g.fillStyle(0xe0bf92, 1).fillRect(gx, top, 14, bottom - top);
    g.lineStyle(1, 0x2b2420, 1).strokeRect(gx, top, 14, bottom - top);
    const level = (seasons: number) => bottom - ((bottom - top) * Math.min(seasons, GRANARY_HIGH + 1)) / (GRANARY_HIGH + 1);
    // « Vide » sous la toise, les autres au milieu de leur bande.
    const marks: [number, string][] = [
      [-0.35, tr('life.inside.level.empty')],
      [0.55, tr('life.inside.level.low')],
      [2, tr('life.inside.level.medium')],
      [GRANARY_HIGH + 0.5, tr('life.inside.level.high')],
    ];
    for (const y of [level(1), level(GRANARY_HIGH)]) g.lineStyle(2, 0x2b2420, 1).lineBetween(gx - 3, y, gx + 17, y);
    for (const [seasons, label] of marks) this.add.text(gx + 20, level(seasons), label, { ...TEXT, fontSize: '8px' }).setOrigin(0, 0.5);
    this.marker = this.add.triangle(gx - 6, bottom, 0, 0, 0, 10, 8, 5, PALETTE.path).setOrigin(0.5);

    // Le joueur, sur le seuil.
    this.add.image(W / 2, 200, 'shadow');
    this.add.image(W / 2, 200, 'body-0').setOrigin(0.5, 1).setTint(PALETTE.player);
    const look = villagerLook(this.view.playerId());
    this.add.image(W / 2, 200, 'head').setOrigin(0.5, 1).setTint(look.skin);
    this.add.image(W / 2, 200, 'hair').setOrigin(0.5, 1).setTint(look.hair);
    this.title = this.add.text(130, 14, '', { ...TEXT, fontSize: '10px' }).setOrigin(0.5, 0.5);

    this.fit();
    this.scale.on('resize', this.fit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
  }

  /** Le grenier tient dans la moitié gauche de l'écran (la droite est au panneau), ou en haut sur un écran étroit. */
  private fit(): void {
    const cam = this.cameras.main;
    const w = this.scale.width;
    const h = this.scale.height;
    const narrow = w <= 600; // comme le CSS (max-width: 600px)
    const areaW = narrow ? w : w * 0.55;
    const areaH = narrow ? h * 0.45 : h;
    const zoom = Math.max(1, Math.floor(Math.min(areaW / W, (areaH - 60) / H) * 2) / 2);
    cam.setViewport(0, 0, w, h);
    cam.setBackgroundColor('rgba(20,14,10,0.97)');
    cam.setZoom(zoom);
    // Sur un écran étroit, la pièce en haut, au-dessus du panneau ; sinon à gauche, à côté.
    cam.centerOn(W / 2 + (narrow ? 0 : (w * 0.45) / 2 / zoom), H / 2 + (narrow ? (h - areaH) / 2 / zoom - 20 / zoom : 0));
  }

  update(): void {
    const fish = Math.round(this.view.fish());
    const need = this.view.villageNeed();
    if (fish === this.shown.fish && need === this.shown.need) return;
    this.shown = { fish, need };
    const filled = granarySlots(fish, need, SLOTS);
    // Chaque claie porte trois poissons ; une claie à moitié pleine pour les petits stocks.
    this.hung.forEach((img, i) => img.setVisible(Math.floor(i / 3) < filled));
    const seasons = need > 0 ? fish / need : 0;
    const top = 24;
    const bottom = 140;
    this.marker.setY(bottom - ((bottom - top) * Math.min(seasons, GRANARY_HIGH + 1)) / (GRANARY_HIGH + 1));
    this.title.setText(tr('life.inside.title', { n: fish, level: tr(`life.inside.level.${granaryLevel(fish, need)}`) }));
  }
}
