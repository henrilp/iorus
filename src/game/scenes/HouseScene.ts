/**
 * L'intérieur de la maison du joueur (fiche 0041) : un lit, le foyer, et la claie de sa réserve, qui se remplit d'un
 * poisson par quart de saison de repas du foyer, jusqu'à trois saisons. On y entre pour dormir. La scène lit la session
 * et ne décide de rien.
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { PALETTE, makeArt, villagerLook } from './art';

/** Ce que la scène montre : la réserve du foyer et ce qu'il mange en une saison. */
export interface HouseView {
  wealth(): number;
  need(): number;
  playerId(): number;
  /** Vrai le soir : les fenêtres sont sombres et le feu éclaire. */
  evening(): boolean;
}

const W = 320;
const H = 220;
/** Poissons sur la claie : un par quart de saison de repas du foyer, jusqu'à trois saisons. */
const RACK = 12;
const TEXT = { fontFamily: 'system-ui, sans-serif', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 } as const;

export class HouseScene extends Phaser.Scene {
  private readonly view: HouseView;
  private fish: Phaser.GameObjects.Image[] = [];
  private fire!: Phaser.GameObjects.Graphics;
  private windowGfx!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private shown = { fish: -1, evening: false };

  constructor(view: HouseView) {
    super('house');
    this.view = view;
  }

  create(): void {
    // La scène se relance à chaque visite : ce qui était dessiné à la précédente ne l'est plus.
    this.shown = { fish: -1, evening: false };
    this.fish = [];
    makeArt(this);
    const g = this.add.graphics();
    // Les murs en torchis et colombages, le sol de terre battue.
    g.fillStyle(0xe0bf92, 1).fillRect(0, 0, W, 150);
    g.fillStyle(0x6b4a30, 1).fillRect(0, 0, W, 8).fillRect(0, 142, W, 8).fillRect(0, 0, 8, 150).fillRect(W - 8, 0, 8, 150);
    for (const x of [80, 160, 240]) g.fillStyle(0x6b4a30, 1).fillRect(x, 8, 6, 134);
    g.fillStyle(0x8a6a48, 1).fillRect(0, 150, W, H - 150);
    g.fillStyle(0x7a5c3c, 1).fillRect(0, 150, W, 3);
    this.windowGfx = this.add.graphics();

    // Le lit, à gauche.
    g.fillStyle(0x5e4129, 1).fillRect(22, 128, 84, 34);
    g.fillStyle(0xe8e4dc, 1).fillRect(26, 122, 20, 12);
    g.fillStyle(0x8f4a37, 1).fillRect(44, 122, 60, 30);
    g.fillStyle(0x6e3326, 1).fillRect(44, 146, 60, 6);

    // Le foyer, au fond à droite, et son feu.
    g.fillStyle(0x6c6962, 1).fillRect(246, 96, 52, 54);
    g.fillStyle(0x3e2a1a, 1).fillRect(256, 116, 32, 30);
    this.fire = this.add.graphics();

    // La claie de la réserve, au mur du milieu.
    g.fillStyle(0x3e2a1a, 1).fillRect(104, 40, 120, 4).fillRect(104, 74, 120, 4);
    for (let i = 0; i < RACK; i++) {
      const row = Math.floor(i / 6);
      const x = 114 + (i % 6) * 19;
      const y = 50 + row * 34;
      this.fish.push(this.add.image(x, y, 'fish').setRotation(Math.PI / 2).setScale(1.4).setVisible(false));
    }

    // Le joueur, sur le seuil.
    this.add.image(W / 2, 200, 'shadow');
    this.add.image(W / 2, 200, 'body-0').setOrigin(0.5, 1).setTint(PALETTE.player);
    const look = villagerLook(this.view.playerId());
    this.add.image(W / 2, 200, 'head').setOrigin(0.5, 1).setTint(look.skin);
    this.add.image(W / 2, 200, 'hair').setOrigin(0.5, 1).setTint(look.hair);
    this.title = this.add.text(164, 24, '', { ...TEXT, fontSize: '10px' }).setOrigin(0.5, 0.5);

    this.fit();
    this.scale.on('resize', this.fit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
  }

  /** La maison tient dans la moitié gauche de l'écran (la droite est au panneau), ou en haut sur un écran étroit. */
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

  update(time: number): void {
    // Le feu tremble.
    const f = this.fire;
    f.clear();
    const flick = Math.sin(time / 90) * 2 + Math.sin(time / 47);
    f.fillStyle(0xd8402f, 1).fillTriangle(260, 146, 284, 146, 272 + flick, 124);
    f.fillStyle(0xf0b33a, 1).fillTriangle(264, 146, 280, 146, 272 - flick / 2, 132);

    const wealth = this.view.wealth();
    const need = this.view.need();
    const evening = this.view.evening();
    const n = wealth < 0.5 ? 0 : Math.max(1, Math.min(RACK, Math.round((4 * wealth) / Math.max(1, need))));
    if (n === this.shown.fish && evening === this.shown.evening) return;
    this.shown = { fish: n, evening };
    this.fish.forEach((img, i) => img.setVisible(i < n));
    const w = this.windowGfx;
    w.clear();
    w.fillStyle(0x3e2a1a, 1).fillRect(176, 92, 44, 34);
    w.fillStyle(evening ? 0x2f3b5a : 0x9cc8e8, 1).fillRect(180, 96, 36, 26);
    w.fillStyle(0x3e2a1a, 1).fillRect(197, 96, 2, 26).fillRect(180, 108, 36, 2);
    this.title.setText(tr('life.house.title', { n: Math.round(wealth) }));
  }
}
