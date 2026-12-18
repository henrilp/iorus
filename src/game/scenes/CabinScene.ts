/**
 * L'intérieur d'une cabane de pêche (fiche 0044), la sienne ou celle d'une autre maison : le matériel (le filet, les
 * cannes, le panier), une grande ouverture sur le lac (son niveau, la glace l'hiver, le ciel selon l'heure) et le
 * pêcheur s'il y est. Chez soi, on y pêche (le panneau de la cabane). La scène lit la session et ne décide de rien.
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { villagerName } from '../../vie/names';
import { cabinPoint } from '../core/villageMap';
import { walkPose } from '../core/walkChoreo';
import { PALETTE } from './art';
import { RoomScene, type RoomPerson, type RoomWorld } from './RoomScene';

/** L'ouverture sur le lac, au mur du fond. */
const VIEW = { x: 64, y: 26, w: 180, h: 86, horizon: 50 } as const;

export class CabinScene extends RoomScene {
  private home = 0;
  private lakeGfx!: Phaser.GameObjects.Graphics;
  private basket: Phaser.GameObjects.Image[] = [];
  private castUntil = 0;
  private shown = { key: '' };

  constructor(world: RoomWorld) {
    super('cabin', world);
  }

  init(data: { home?: number }): void {
    this.home = data.home ?? this.world.session.homeOf(this.world.session.playerId);
  }

  protected drawRoom(): void {
    this.basket = [];
    this.castUntil = 0;
    this.shown = { key: '' };
    const g = this.add.graphics();
    this.walls(g, 'planks');
    this.lakeGfx = this.add.graphics();
    // Le cadre de l'ouverture.
    g.fillStyle(0x3e2a1a, 1).fillRect(VIEW.x - 4, VIEW.y - 4, VIEW.w + 8, 4).fillRect(VIEW.x - 4, VIEW.y + VIEW.h, VIEW.w + 8, 6);
    g.fillStyle(0x3e2a1a, 1).fillRect(VIEW.x - 4, VIEW.y, 4, VIEW.h).fillRect(VIEW.x + VIEW.w, VIEW.y, 4, VIEW.h);

    // Le filet pendu au mur de gauche.
    g.lineStyle(1, 0xd8c8a0, 0.9);
    for (let i = 0; i <= 6; i++) {
      g.lineBetween(14 + i * 6, 30, 10 + i * 7, 96);
      g.lineBetween(12, 34 + i * 10, 52, 34 + i * 10);
    }
    g.fillStyle(0x3e2a1a, 1).fillRect(10, 26, 46, 4);
    // Les cannes appuyées à droite, près de la porte.
    g.lineStyle(2, PALETTE.woodDark, 1).lineBetween(262, 150, 276, 34).lineBetween(270, 150, 286, 44);
    // Le panier, au sol.
    g.fillStyle(PALETTE.outline, 1).fillRect(30, 160, 36, 20);
    g.fillStyle(PALETTE.basket, 1).fillRect(32, 162, 32, 16);
    g.fillStyle(PALETTE.basketDark, 1).fillRect(32, 168, 32, 2);
    for (let i = 0; i < 6; i++) this.basket.push(this.add.image(38 + (i % 3) * 10, 160 - Math.floor(i / 3) * 4, 'fish').setVisible(false).setDepth(170));
  }

  /** Les pêcheurs de cette cabane qui y sont en ce moment, assis face à l'ouverture. */
  protected peopleNow(): RoomPerson[] {
    const s = this.world.session;
    if (!s.walking) return [];
    const t = s.progress;
    const c = cabinPoint(s.map, this.home);
    const out: RoomPerson[] = [];
    for (const v of s.sim.state.villagers) {
      if (v.id === s.playerId || v.home !== this.home) continue;
      const role = s.roleOf(v);
      if (role === 'child' || role === 'chief') continue;
      const pose = walkPose(s.map, v.home, v.id, role, t);
      if (Math.hypot(pose.x - c.x, pose.y - c.y) > 16) continue;
      out.push({ id: v.id, x: 120 + out.length * 40, y: 176, child: false, fishing: pose.fishing });
    }
    return out;
  }

  /** Un lancer depuis sa cabane : le flotteur danse dans l'ouverture, et les poissons rejoignent le panier. */
  cast(fish: number): void {
    this.castUntil = this.time.now + 1100;
    for (let i = 0; i < fish; i++) {
      const f = this.add.image(VIEW.x + VIEW.w / 2, VIEW.y + VIEW.horizon + 16, 'fish').setDepth(6_000).setScale(1.4);
      this.tweens.add({ targets: f, x: 48, y: 156, delay: 300 + i * 110, duration: 420, ease: 'Quad.easeIn', onComplete: () => f.destroy() });
    }
  }

  protected refresh(time: number): void {
    const s = this.world.session;
    const own = this.home === s.homeOf(s.playerId);
    const people = this.peopleNow();
    const fishing = people.some((p) => p.fishing) || time < this.castUntil;
    const level = Math.max(0, Math.min(1, s.lakeShown(s.progress)));
    const sky = this.skyColor();
    const owner = s.sim.state.villagers.find((v) => v.home === this.home && s.roleOf(v) !== 'child');
    const title = own ? tr('room.cabin.own') : tr('room.cabin.other', { name: owner ? villagerName(owner.id) : '—' });
    const key = `${Math.round(level * 50)}|${sky}|${s.winter}|${fishing}|${title}|${Math.floor(time / 120)}`;
    if (key === this.shown.key) return;
    this.shown = { key };
    this.title.setText(title);
    // Le panier montre la prise du joueur, une fois pêché.
    const caught = own && s.casts !== null ? Math.min(6, Math.round(s.expectedCatch / 2)) : 0;
    this.basket.forEach((img, i) => img.setVisible(i < caught));

    const g = this.lakeGfx;
    g.clear();
    const { x, y, w, h, horizon } = VIEW;
    g.fillStyle(sky, 1).fillRect(x, y, w, horizon);
    // L'autre rive, au loin.
    g.fillStyle(0x4f7a46, 1).fillRect(x, y + horizon - 6, w, 6);
    const mix = (a: number, b: number, k: number) => {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(a), Phaser.Display.Color.ValueToColor(b), 100, Math.round(100 * k));
      return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    };
    const water = s.winter ? PALETTE.ice : mix(PALETTE.waterLow, PALETTE.water, level);
    g.fillStyle(water, 1).fillRect(x, y + horizon, w, h - horizon);
    if (s.winter) {
      g.lineStyle(1, PALETTE.iceDark, 1);
      for (let i = 0; i < 6; i++) g.lineBetween(x + 14 + i * 28, y + horizon + 8 + (i % 3) * 8, x + 34 + i * 28, y + horizon + 14 + (i % 2) * 10);
      g.fillStyle(PALETTE.waterDeep, 1).fillEllipse(x + w / 2, y + horizon + 22, 18, 7);
    } else {
      // Des reflets, et les ombres de poissons : plus le lac est plein, plus on en voit.
      for (let i = 0; i < 5; i++) g.fillStyle(PALETTE.waterLight, 0.5).fillRect(x + 12 + i * 34 + Math.sin(time / 600 + i) * 4, y + horizon + 6 + (i % 2) * 14, 12, 1);
      const n = Math.round(level * 6);
      for (let i = 0; i < n; i++) g.fillStyle(PALETTE.fishShadow, 0.5).fillEllipse(x + 20 + ((i * 47 + time / 40) % (w - 40)), y + horizon + 16 + (i % 3) * 7, 8, 3);
    }
    // La ligne et son flotteur, quand on pêche.
    if (fishing) {
      const bob = Math.sin(time / 200) * 1.5;
      g.lineStyle(1, 0xf4f0e0, 0.8).lineBetween(x + w / 2 - 30, y + h, x + w / 2, y + horizon + 20 + bob);
      g.fillStyle(0xffffff, 1).fillCircle(x + w / 2, y + horizon + 20 + bob, 2.5);
      g.fillStyle(PALETTE.mark, 1).fillRect(x + w / 2 - 2.5, y + horizon + 17.5 + bob, 5, 2.5);
    }
  }
}
