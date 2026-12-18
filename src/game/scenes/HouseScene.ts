/**
 * L'intérieur d'une maison (fiches 0041 et 0044) : la sienne ou celle d'un autre. Un lit, le foyer, la claie de la
 * réserve du foyer (un poisson par quart de saison de repas, jusqu'à trois saisons), une fenêtre de la couleur du ciel,
 * et ceux qui sont chez eux à cette heure-là. Chez soi, un clic sur le lit propose de dormir. La scène lit la session
 * et ne décide de rien.
 */
import type * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { villagerName } from '../../vie/names';
import { households } from '../core/mapState';
import { walkInside } from '../core/walkChoreo';
import { RoomScene, type RoomPerson, type RoomWorld } from './RoomScene';

/** Poissons sur la claie : un par quart de saison de repas du foyer, jusqu'à trois saisons. */
const RACK = 12;

export class HouseScene extends RoomScene {
  /** La maison où l'on est entré (son emplacement). */
  private home = 0;
  private fish: Phaser.GameObjects.Image[] = [];
  private fire!: Phaser.GameObjects.Graphics;
  private windowGfx!: Phaser.GameObjects.Graphics;
  private shown = { fish: -1, sky: -1, title: '' };

  constructor(world: RoomWorld) {
    super('house', world);
  }

  init(data: { home?: number }): void {
    this.home = data.home ?? this.world.session.homeOf(this.world.session.playerId);
  }

  private get own(): boolean {
    const s = this.world.session;
    return this.home === s.homeOf(s.playerId);
  }

  protected drawRoom(): void {
    this.fish = [];
    this.shown = { fish: -1, sky: -1, title: '' };
    const g = this.add.graphics();
    this.walls(g, 'plaster');
    this.windowGfx = this.add.graphics();

    // Le lit, à gauche.
    g.fillStyle(0x5e4129, 1).fillRect(22, 128, 84, 34);
    g.fillStyle(0xe8e4dc, 1).fillRect(26, 122, 20, 12);
    g.fillStyle(0x8f4a37, 1).fillRect(44, 122, 60, 30);
    g.fillStyle(0x6e3326, 1).fillRect(44, 146, 60, 6);
    if (this.own) this.spot('bed', 20, 118, 88, 46, tr('room.bed'), { x: 70, y: 180 });

    // Le foyer, au fond à droite, et son feu.
    g.fillStyle(0x6c6962, 1).fillRect(226, 96, 52, 54);
    g.fillStyle(0x3e2a1a, 1).fillRect(236, 116, 32, 30);
    this.fire = this.add.graphics();

    // La claie de la réserve, au mur du milieu.
    g.fillStyle(0x3e2a1a, 1).fillRect(104, 40, 120, 4).fillRect(104, 74, 120, 4);
    for (let i = 0; i < RACK; i++) {
      const row = Math.floor(i / 6);
      const x = 114 + (i % 6) * 19;
      const y = 50 + row * 34;
      this.fish.push(this.add.image(x, y, 'fish').setRotation(Math.PI / 2).setScale(1.4).setVisible(false));
    }
  }

  /** Ceux de la maison qui sont chez eux à cette heure : rangés devant la claie et le foyer. */
  protected peopleNow(): RoomPerson[] {
    const s = this.world.session;
    if (!s.walking) return [];
    const t = s.progress;
    const here = s.sim.state.villagers.filter((v) => v.id !== s.playerId && v.home === this.home && walkInside(s.map, v.home, v.id, s.roleOf(v), t));
    return here.map((v, i) => ({ id: v.id, x: 130 + ((i * 37) % 150), y: 182 + (i % 2) * 12, child: s.roleOf(v) === 'child' }));
  }

  protected refresh(time: number): void {
    const s = this.world.session;
    const hh = households(s.sim).get(this.home);
    // Le feu tremble ; dans une maison vide, le foyer est froid.
    const f = this.fire;
    f.clear();
    if (hh) {
      const flick = Math.sin(time / 90) * 2 + Math.sin(time / 47);
      f.fillStyle(0xd8402f, 1).fillTriangle(240, 146, 264, 146, 252 + flick, 124);
      f.fillStyle(0xf0b33a, 1).fillTriangle(244, 146, 260, 146, 252 - flick / 2, 132);
    }

    const wealth = hh?.wealth ?? 0;
    const need = hh?.need ?? 1;
    const n = wealth < 0.5 ? 0 : Math.max(1, Math.min(RACK, Math.round((4 * wealth) / Math.max(1, need))));
    const sky = this.skyColor();
    const head = s.sim.state.villagers.find((v) => v.home === this.home && s.roleOf(v) !== 'child') ?? s.sim.state.villagers.find((v) => v.home === this.home);
    const title = !hh
      ? tr('room.house.empty')
      : this.own
        ? tr('life.house.title', { n: Math.round(wealth) })
        : tr('room.house.other', { name: head ? villagerName(head.id) : '—', n: Math.round(wealth) });
    if (n === this.shown.fish && sky === this.shown.sky && title === this.shown.title) return;
    this.shown = { fish: n, sky, title };
    this.fish.forEach((img, i) => img.setVisible(i < n));
    const w = this.windowGfx;
    w.clear();
    w.fillStyle(0x3e2a1a, 1).fillRect(176, 92, 44, 34);
    w.fillStyle(sky, 1).fillRect(180, 96, 36, 26);
    w.fillStyle(0x3e2a1a, 1).fillRect(197, 96, 2, 26).fillRect(180, 108, 36, 2);
    this.title.setText(title);
  }
}
