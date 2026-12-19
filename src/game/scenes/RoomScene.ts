/**
 * Une pièce où l'on entre (fiche 0044) : une maison, le grenier, une cabane de pêche. Vue de face : le mur du fond, le
 * sol où l'on marche, une porte dans le mur de droite. Le joueur s'y déplace d'un clic sur le sol (ou avec ZQSD et
 * WASD) ; un clic sur un objet (le lit, la porte) y mène puis s'en sert ; un clic sur quelqu'un y mène puis lui parle.
 * Les objets et les gens s'éclairent au survol de la souris.
 *
 * La scène lit la session et ne décide de rien : les gestes passent par l'interface (`RoomHooks`).
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import type { WalkSession } from '../core/walk';
import { PALETTE, makeArt, villagerLook } from './art';

/** La pièce, en pixels du monde : le sol va de `floorTop` à `floorBottom`. */
export const ROOM = { W: 320, H: 220, floorTop: 158, floorBottom: 212 } as const;

/** Quelqu'un dans la pièce, et où il se tient. */
export interface RoomPerson {
  id: number;
  x: number;
  y: number;
  child: boolean;
  /** Il pêche : la canne à la main. */
  fishing?: boolean;
}

/** Ce que la pièce demande à l'interface. */
export interface RoomHooks {
  /** Le joueur passe la porte. */
  leave(): void;
  /** Le joueur rejoint quelqu'un : lui parler. */
  talk(id: number): void;
  /** Le joueur se sert d'un objet de la pièce (le lit). */
  use(what: string): void;
  /** Vrai quand un panneau attend une réponse (une conversation, une question) : on ne bouge pas. */
  locked(): boolean;
  /** Un clic dans la pièce : une conversation ouverte se ferme. Vrai si le joueur peut alors bouger. */
  release(): boolean;
}

export interface RoomWorld {
  session: WalkSession;
  hooks: RoomHooks;
}

interface Spot {
  id: string;
  rect: Phaser.Geom.Rectangle;
  label: string;
  /** Où le joueur se tient pour s'en servir. */
  at: { x: number; y: number };
}

interface Figure {
  root: Phaser.GameObjects.Container;
  rod: Phaser.GameObjects.Graphics;
  ring: Phaser.GameObjects.Image;
}

const TEXT = { fontFamily: 'system-ui, sans-serif', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 } as const;
const SPEED = 90;
/** On parle à quelqu'un d'aussi près. */
const REACH = 18;

export abstract class RoomScene extends Phaser.Scene {
  protected readonly world: RoomWorld;
  private player!: Phaser.GameObjects.Container;
  private pos = { x: 280, y: 196 };
  private target: { x: number; y: number } | null = null;
  /** Ce qu'on fera en arrivant : se servir d'un objet, ou parler à quelqu'un. */
  private intent: { spot: string } | { person: number } | null = null;
  private spots: Spot[] = [];
  private highlight!: Phaser.GameObjects.Graphics;
  private tip!: Phaser.GameObjects.Text;
  private figures = new Map<number, Figure>();
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  protected title!: Phaser.GameObjects.Text;

  constructor(key: string, world: RoomWorld) {
    super(key);
    this.world = world;
  }

  /** Le décor : murs, sol, meubles. Appelé une fois à chaque entrée. */
  protected abstract drawRoom(): void;
  /** Qui est dans la pièce en ce moment, à part le joueur. */
  protected abstract peopleNow(): RoomPerson[];
  /** À chaque image, après les déplacements : ce qui change avec le temps (le feu, la fenêtre, le stock). */
  protected abstract refresh(time: number): void;

  create(): void {
    // La scène se relance à chaque entrée : rien de la visite précédente ne reste.
    this.spots = [];
    this.figures = new Map();
    this.target = null;
    this.intent = null;
    this.pos = { x: 280, y: 196 };
    makeArt(this);
    this.drawRoom();
    this.spot('door', 294, 104, 26, 56, this.doorLabel(), { x: 290, y: 190 });
    this.highlight = this.add.graphics().setDepth(5_000);
    this.tip = this.add.text(0, 0, '', { ...TEXT, fontSize: '8px' }).setOrigin(0.5, 1).setDepth(5_001).setVisible(false);
    this.title = this.add.text(ROOM.W / 2, 12, '', { ...TEXT, fontSize: '10px' }).setOrigin(0.5, 0.5).setDepth(5_002);
    this.player = this.figure(this.world.session.playerId, true).root;

    // Un clic sur le sol : on y va.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length > 0 || !this.world.hooks.release()) return;
      this.goTo({ x: p.worldX, y: p.worldY }, null);
    });
    const kb = this.input.keyboard;
    if (kb) this.keys = kb.addKeys('W,A,S,D,Z,Q', false) as Record<string, Phaser.Input.Keyboard.Key>;

    this.fit();
    this.scale.on('resize', this.fit, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.fit, this));
  }

  protected doorLabel(): string {
    return tr('room.door');
  }

  /** Un objet qu'on peut cliquer : il s'éclaire au survol, et le joueur va s'en servir. */
  protected spot(id: string, x: number, y: number, w: number, h: number, label: string, at: { x: number; y: number }): void {
    const rect = new Phaser.Geom.Rectangle(x, y, w, h);
    const spot = { id, rect, label, at };
    this.spots.push(spot);
    const zone = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => this.hover(spot));
    zone.on('pointerout', () => this.hover(null));
    zone.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      if (!this.world.hooks.release()) return;
      this.goTo(at, { spot: id });
    });
  }

  /** Change ce que dit un objet au survol. */
  protected relabel(id: string, label: string): void {
    const s = this.spots.find((x) => x.id === id);
    if (s) s.label = label;
  }

  private hover(spot: Spot | null): void {
    const g = this.highlight;
    g.clear();
    this.tip.setVisible(false);
    if (!spot) return;
    const r = spot.rect;
    g.lineStyle(2, 0xfff2b0, 0.95).strokeRoundedRect(r.x - 2, r.y - 2, r.width + 4, r.height + 4, 4);
    if (spot.label) this.tip.setText(spot.label).setPosition(r.centerX, r.y - 4).setVisible(true);
  }

  private goTo(p: { x: number; y: number }, intent: RoomScene['intent']): void {
    this.target = { x: Math.max(14, Math.min(ROOM.W - 14, p.x)), y: Math.max(ROOM.floorTop + 14, Math.min(ROOM.floorBottom - 4, p.y)) };
    this.intent = intent;
  }

  /** Un personnage en trois couches teintées, comme au village. */
  private figure(id: number, isPlayer: boolean): Figure {
    const look = villagerLook(id);
    const ring = this.add.image(0, 1, 'hover-ring').setVisible(false);
    const shadow = this.add.image(0, 1, 'shadow');
    const body = this.add.image(0, 1, 'body-0').setOrigin(0.5, 1).setTint(isPlayer ? PALETTE.player : look.tunic);
    const head = this.add.image(0, 1, 'head').setOrigin(0.5, 1).setTint(look.skin);
    const hair = this.add.image(0, 1, 'hair').setOrigin(0.5, 1).setTint(look.hair);
    const rod = this.add.graphics();
    const parts: Phaser.GameObjects.GameObject[] = [ring, shadow, body, head, hair, rod];
    if (isPlayer) parts.push(this.add.image(0, -30, 'player-mark'));
    const root = this.add.container(0, 0, parts);
    root.setSize(16, 24);
    if (!isPlayer) {
      root.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-12, -26, 24, 30), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      root.on('pointerover', () => ring.setVisible(true));
      root.on('pointerout', () => ring.setVisible(false));
      root.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
        e.stopPropagation();
        if (!this.world.hooks.release()) return;
        this.goTo({ x: root.x + (root.x > this.pos.x ? -REACH + 4 : REACH - 4), y: root.y }, { person: id });
      });
    }
    return { root, rod, ring };
  }

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    const locked = this.world.hooks.locked();
    // Les touches, sauf quand un panneau attend une réponse.
    let dx = 0;
    let dy = 0;
    if (!locked) {
      const k = this.keys;
      if (k.A?.isDown || k.Q?.isDown) dx -= 1;
      if (k.D?.isDown) dx += 1;
      if (k.W?.isDown || k.Z?.isDown) dy -= 1;
      if (k.S?.isDown) dy += 1;
    }
    if (dx !== 0 || dy !== 0) {
      this.target = null;
      this.intent = null;
    } else if (this.target && !locked) {
      const tx = this.target.x - this.pos.x;
      const ty = this.target.y - this.pos.y;
      const d = Math.hypot(tx, ty);
      if (d < 2) {
        this.target = null;
        this.arrive();
        // Passer la porte ferme la pièce : il n'y a plus rien à dessiner.
        if (!this.sys.isActive()) return;
      } else {
        dx = tx / d;
        dy = ty / d;
      }
    }
    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      const len = Math.hypot(dx, dy);
      this.pos.x = Math.max(14, Math.min(ROOM.W - 14, this.pos.x + (dx / len) * SPEED * dt));
      this.pos.y = Math.max(ROOM.floorTop + 14, Math.min(ROOM.floorBottom - 4, this.pos.y + (dy / len) * SPEED * dt));
    }
    this.place(this.player, this.pos.x, this.pos.y, moving, time, dx);
    this.player.setScale(this.world.session.playerAdult ? 1 : 0.85);

    // Les gens de la pièce.
    const now = this.peopleNow();
    const seen = new Set<number>();
    for (const p of now) {
      seen.add(p.id);
      let f = this.figures.get(p.id);
      if (!f) {
        f = this.figure(p.id, false);
        this.figures.set(p.id, f);
      }
      this.place(f.root, p.x, p.y, false, time, 0);
      f.root.setScale(p.child ? 0.75 : 1);
      f.rod.clear();
      if (p.fishing) {
        const wobble = Math.sin(time / 300) * 1.5;
        f.rod.lineStyle(1, PALETTE.woodDark, 1).lineBetween(-4, -10, -12, -26);
        f.rod.lineStyle(1, 0xf4f0e0, 0.7).lineBetween(-12, -26, -20, -40 + wobble);
      }
    }
    for (const [id, f] of this.figures) {
      if (seen.has(id)) continue;
      f.root.destroy(true);
      this.figures.delete(id);
      if (this.intent && 'person' in this.intent && this.intent.person === id) this.intent = null;
    }
    this.refresh(time);
  }

  private place(root: Phaser.GameObjects.Container, x: number, y: number, moving: boolean, time: number, dx: number): void {
    const body = root.list[2] as Phaser.GameObjects.Image | undefined;
    const hair = root.list[4] as Phaser.GameObjects.Image | undefined;
    if (!body || !hair) return;
    root.setPosition(Math.round(x), Math.round(y)).setDepth(y);
    const frame = moving && Math.floor(time / 140) % 2 === 1 ? 1 : 0;
    body.setTexture(`body-${frame}`);
    if (dx !== 0) {
      body.setFlipX(dx < 0);
      hair.setFlipX(dx < 0);
    }
  }

  private arrive(): void {
    const intent = this.intent;
    this.intent = null;
    if (!intent) return;
    if ('spot' in intent) {
      if (intent.spot === 'door') this.world.hooks.leave();
      else this.world.hooks.use(intent.spot);
      return;
    }
    const f = this.figures.get(intent.person);
    if (f && Math.hypot(f.root.x - this.pos.x, f.root.y - this.pos.y) < REACH + 8) this.world.hooks.talk(intent.person);
  }

  /** La couleur du ciel dans une fenêtre, selon l'heure de la journée vécue (0 : l'aube, 1 : la nuit). */
  protected skyColor(): number {
    const s = this.world.session;
    const t = s.progress;
    if (t < 0.05) return 0xe8a868;
    if (t > 0.92) return 0x24304d;
    if (t > 0.84) return 0x5a4468;
    if (t > 0.74) return 0xe08a5a;
    return s.winter ? 0xc4d6e2 : 0x9cc8e8;
  }

  /** La pièce tient dans la partie gauche de l'écran (la droite est au panneau), ou en haut sur un écran étroit. */
  private fit(): void {
    const cam = this.cameras.main;
    const w = this.scale.width;
    const h = this.scale.height;
    const narrow = w <= 600; // comme le CSS (max-width: 600px)
    const areaW = narrow ? w : w * 0.55;
    const areaH = narrow ? h * 0.45 : h;
    const zoom = Math.max(1, Math.floor(Math.min(areaW / ROOM.W, (areaH - 60) / ROOM.H) * 2) / 2);
    cam.setViewport(0, 0, w, h);
    cam.setBackgroundColor('rgba(20,14,10,0.97)');
    cam.setZoom(zoom);
    cam.centerOn(ROOM.W / 2 + (narrow ? 0 : (w * 0.45) / 2 / zoom), ROOM.H / 2 + (narrow ? (h - areaH) / 2 / zoom - 20 / zoom : 0));
  }

  /** Les murs de torchis ou de planches, le sol, et la porte dans le mur de droite. */
  protected walls(g: Phaser.GameObjects.Graphics, kind: 'plaster' | 'planks'): void {
    const { W, floorTop } = ROOM;
    if (kind === 'plaster') {
      g.fillStyle(0xe0bf92, 1).fillRect(0, 0, W, floorTop);
      g.fillStyle(0x6b4a30, 1).fillRect(0, 0, W, 8).fillRect(0, floorTop - 8, W, 8).fillRect(0, 0, 8, floorTop);
      for (const x of [80, 160, 240]) g.fillStyle(0x6b4a30, 1).fillRect(x, 8, 6, floorTop - 16);
    } else {
      g.fillStyle(0x5e4129, 1).fillRect(0, 0, W, floorTop);
      for (let x = 0; x < W; x += 16) {
        g.fillStyle(x % 32 === 0 ? 0x6b4a30 : 0x634529, 1).fillRect(x, 0, 15, floorTop);
        g.fillStyle(0x4a3220, 1).fillRect(x + 15, 0, 1, floorTop);
      }
      g.fillStyle(0x3e2a1a, 1).fillRect(0, 0, W, 8).fillRect(0, 0, 8, floorTop);
    }
    g.fillStyle(0x8a6a48, 1).fillRect(0, floorTop, W, ROOM.H - floorTop);
    g.fillStyle(0x7a5c3c, 1).fillRect(0, floorTop, W, 3);
    // La porte, ouverte sur le jour.
    g.fillStyle(0x3e2a1a, 1).fillRect(294, 100, 26, floorTop - 100 + 2);
    g.fillStyle(0xf6d77a, 0.55).fillRect(298, 104, 22, floorTop - 104);
    g.fillStyle(0xf6d77a, 0.14).fillTriangle(298, floorTop, 320, floorTop, 270, ROOM.H);
  }
}
