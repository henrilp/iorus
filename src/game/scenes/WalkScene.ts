/**
 * Le village où l'on vit à pied (fiches 0030 et 0031). La scène lit la session, ne décide de rien et ne tire jamais
 * dans le hasard du moteur : elle dessine le village (`VillageView`), fait aller et venir les villageois selon leur
 * journée, déplace le joueur (à pied, en barque sur l'eau, sur la glace l'hiver) et dit à l'interface où il se trouve
 * et à côté de qui.
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { villagerName } from '../../vie/names';
import { households, villageNeed } from '../core/mapState';
import { PLAYER_SPEED } from '../core/choreography';
import type { WalkSession } from '../core/walk';
import {
  blocked,
  cabinPoint,
  doorPoint,
  homeAngle,
  lineEndPoint,
  moveBody,
  onWater,
  placeAt,
  polar,
  type Place,
  type Point,
} from '../core/villageMap';
import { hash01 } from '../core/visualHash';
import { PALETTE } from './art';
import { VillageView, type Body, type Walker } from './villageView';

export interface WalkContext {
  place: Place;
  /** Le villageois le plus proche, à portée de parole. */
  near: number | null;
  /** Vrai sur l'eau : en barque, ou sur la glace l'hiver. */
  afloat: boolean;
}

export interface WalkBridge {
  session: WalkSession;
  /** Vrai quand un panneau ou une carte est ouvert : le joueur ne bouge plus et le temps s'arrête. */
  busy(): boolean;
  /** La vitesse du temps choisie par le joueur (0 en pause : il marche et parle, le temps ne passe pas). */
  speed(): number;
  /** La vitesse choisie, même en pause : elle décide si la journée des villageois se joue à l'écran. */
  onContext(ctx: WalkContext): void;
  /** Touche E (ou Espace) : parler, ou agir là où l'on est. */
  onInteract(): void;
  /** Une saison vient d'être calculée (ou un chapitre commence). */
  onSeason(): void;
  /** Clic sur un villageois. */
  onPick(id: number): void;
  /** À chaque image, pour la jauge de la saison. */
  onFrame(): void;
}

const SPEED = PLAYER_SPEED;
const TALK_RANGE = 34;
/** Distance à laquelle on s'arrête devant le villageois qu'on rejoint : moins que celle où l'interface ouvre la conversation (40). */
const CHASE_REACH = 30;
/** Largeur du monde visible à l'écran, en pixels du monde (le zoom s'en déduit). */
const ZOOM_WIDTH = 430;
/** Place laissée au bandeau et à l'invite, en pixels d'écran, quand la caméra montre tout le village. */
const OVERVIEW_MARGIN = { top: 110, bottom: 50 };

export class WalkScene extends Phaser.Scene {
  private readonly bridge: WalkBridge;
  private view!: VillageView;
  private night!: Phaser.GameObjects.Rectangle;
  /** La teinte du jour montrée, qui suit sa cible en douceur. */
  private readonly shade = { color: 0x0b1630, alpha: 0 };
  private nameLabel!: Phaser.GameObjects.Text;
  private player!: Body;
  private playerPos: Point = { x: 0, y: 0 };
  private target: Point | null = null;
  /** Vrai quand la caméra montre tout le village : la saison passe sans être vécue (fiche 0039). */
  private overview = false;
  /** Le villageois touché ou cliqué de loin : on marche jusqu'à lui en le suivant, puis on lui parle. */
  private chasing: number | null = null;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private context: WalkContext = { place: null, near: null, afloat: false };
  private seasonShown = -1;
  private mapShown: WalkSession['map'] | null = null;
  private castUntil = 0;
  private need = 1;
  private minimap: Phaser.Cameras.Scene2D.Camera | null = null;
  private minimapDot!: Phaser.GameObjects.Arc;
  /** Ce que la petite carte ne montre pas (textes, nuit). */
  private hudOnly: Phaser.GameObjects.GameObject[] = [];

  constructor(bridge: WalkBridge) {
    super('walk');
    this.bridge = bridge;
  }

  create(): void {
    this.view = new VillageView(this, (id) => {
      if (!this.bridge.busy()) this.bridge.onPick(id);
    });
    this.view.onTextCreated = (o) => this.minimap?.ignore(o);
    this.cameras.main.setZoom(this.zoomFor(this.scale.width));
    this.cameras.main.setRoundPixels(true);
    this.scale.on('resize', (size: Phaser.Structs.Size) => {
      if (this.overview) this.setOverview(true, true);
      else this.cameras.main.setZoom(this.zoomFor(size.width));
      this.night.setSize(size.width * 2, size.height * 2).setPosition(size.width / 2, size.height / 2);
      this.placeMinimap();
    });

    this.night = this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width * 2, this.scale.height * 2, 0x0b1630, 0);
    this.night.setScrollFactor(0).setDepth(10_000);
    this.nameLabel = this.add
      .text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '9px', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 })
      .setOrigin(0.5, 1)
      .setDepth(9_000);
    // Sur la petite carte, le joueur est un point bien visible.
    this.minimapDot = this.add.circle(0, 0, 38, PALETTE.player).setStrokeStyle(14, 0xffffff).setDepth(9_800);
    this.cameras.main.ignore(this.minimapDot);

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys('W,A,S,D,Z,Q,E,SPACE', false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => this.interact());
    kb.on('keydown-SPACE', () => this.interact());
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.bridge.busy() || this.overview) return;
      if (over.length > 0) return;
      this.chasing = null;
      this.target = { x: pointer.worldX, y: pointer.worldY };
    });

    this.rebuild();
  }

  /** Tout le village dans l'écran, entre le bandeau du haut et l'invite du bas. */
  private overviewZoom(): number {
    const map = this.bridge.session.map;
    return 0.95 * Math.min(this.scale.width / map.width, (this.scale.height - OVERVIEW_MARGIN.top - OVERVIEW_MARGIN.bottom) / map.height);
  }

  /**
   * Deux plans (fiche 0039) : quand la saison passe sans être vécue, la caméra recule sur tout le village et personne ne
   * marche ; quand on vit une journée, elle revient sur le joueur, chez lui.
   */
  private setOverview(on: boolean, instant = false): void {
    if (on === this.overview && !instant) return;
    this.overview = on;
    const cam = this.cameras.main;
    const map = this.bridge.session.map;
    const ms = instant ? 0 : 900;
    this.target = null;
    this.chasing = null;
    if (on) {
      // Sans bornes, pour que le village se centre même quand il est plus petit que l'écran.
      cam.stopFollow();
      cam.removeBounds();
      const zoom = this.overviewZoom();
      const shift = (OVERVIEW_MARGIN.top - OVERVIEW_MARGIN.bottom) / 2 / zoom;
      cam.pan(map.width / 2, map.height / 2 - shift, ms, 'Sine.easeInOut', true);
      cam.zoomTo(zoom, ms, 'Sine.easeInOut', true);
    } else {
      cam.setBounds(0, 0, map.width, map.height);
      this.placePlayerAtHome();
      cam.pan(this.playerPos.x, this.playerPos.y, ms, 'Sine.easeInOut', true, (_c: Phaser.Cameras.Scene2D.Camera, progress: number) => {
        if (progress >= 1) cam.startFollow(this.player.root, true, 0.12, 0.12);
      });
      cam.zoomTo(this.zoomFor(this.scale.width), ms, 'Sine.easeInOut', true);
    }
    this.placeMinimap();
  }

  /** Assez près pour lire les personnages, assez loin pour voir autour de soi. */
  private zoomFor(width: number): number {
    return Math.max(1.6, Math.min(3, width / ZOOM_WIDTH));
  }

  /** Recrée le décor : au lancement, et quand des maisons s'ajoutent aux bouts de la rive. */
  private rebuild(): void {
    const session = this.bridge.session;
    this.mapShown = session.map;
    this.player?.root.destroy(true);
    this.player?.boat.destroy();
    this.view.build(session.map, session.seasonOfYear, session.winter);
    this.cameras.main.setBounds(0, 0, session.map.width, session.map.height);
    this.hudOnly = [this.night, this.nameLabel, this.view.granaryText, this.view.birdGfx];

    this.player = this.view.makeBody(session.playerId, true);
    // Quand le plan change, il est recalculé tout entier : on ramène le joueur chez lui.
    this.placePlayerAtHome();
    if (this.overview) this.setOverview(true, true);
    else this.cameras.main.startFollow(this.player.root, true, 0.12, 0.12);
    this.seasonShown = -1;
    this.placeMinimap();
  }

  /** La petite carte, en bas à droite : tout le village, et où l'on est. Cachée sur les petits écrans. */
  private placeMinimap(): void {
    const map = this.bridge.session.map;
    const w = this.scale.width;
    const h = this.scale.height;
    const show = w >= 720 && h >= 420 && !this.overview;
    const size = Math.round(Math.min(190, w * 0.18));
    const height = Math.round((size * map.height) / map.width);
    if (!this.minimap) {
      this.minimap = this.cameras.add(0, 0, size, height, false, 'minimap');
      this.minimap.setBackgroundColor(0x1d2a1a);
    }
    const cam = this.minimap;
    cam.setVisible(show);
    cam.setViewport(w - size - 12, h - height - 12, size, height);
    cam.setZoom(size / map.width);
    cam.centerOn(map.width / 2, map.height / 2);
    this.hudOnly = this.hudOnly.filter((o) => o.scene);
    cam.ignore(this.hudOnly);
  }

  private placePlayerAtHome(): void {
    const s = this.bridge.session;
    const map = s.map;
    const home = s.homeOf(s.playerId);
    // Un peu à côté de la porte, pour ne pas être caché par son parent.
    const d = doorPoint(map, home);
    const a = homeAngle(map, home);
    const side = { x: d.x + 12 * Math.sin(a), y: d.y - 12 * Math.cos(a) };
    this.playerPos = blocked(map, side) ? polar(map, a, map.houseRadius - 40) : side;
    this.target = null;
    this.chasing = null;
    this.player.root.setPosition(this.playerPos.x, this.playerPos.y);
    this.player.last = { ...this.playerPos };
  }

  update(_time: number, delta: number): void {
    const session = this.bridge.session;
    if (session.map !== this.mapShown) this.rebuild();
    const busy = this.bridge.busy();
    const dt = Math.min(delta, 100);
    if (!busy && session.tick(dt * this.bridge.speed())) this.bridge.onSeason();
    if (session.sim.state.season !== this.seasonShown) this.onNewSeason();
    const choreo = session.walking && session.phase === 'alive';
    // Une carte ou un panneau ouvert laisse la caméra où elle est ; elle change de plan une fois fermés.
    if (!busy) this.setOverview(!choreo);
    if (!busy && !this.overview) this.movePlayer(dt);
    const t = session.progress;
    this.view.drawVillagers(this.walkers(), t, choreo);
    this.view.drawLake(choreo ? session.lakeShown(t) : session.lakeLevel());
    this.view.drawGranary(choreo ? session.granaryShown(t) : session.granaryFish, this.need);
    this.drawPlayer(busy ? 0 : dt);
    this.drawTime(dt);
    // Pendant que la saison passe, ses couleurs glissent vers celles de la suivante ; une journée vécue garde les siennes.
    this.view.blendSeason(choreo ? 0 : session.progress);
    this.updateContext();
    this.bridge.onFrame();
  }

  private onNewSeason(): void {
    const session = this.bridge.session;
    this.seasonShown = session.sim.state.season;
    this.view.setSeason(session.seasonOfYear, session.winter);
    this.view.syncHouses(households(session.sim));
    this.need = villageNeed(session.sim);
  }

  /** Les villageois, sauf le joueur, et ce que la carte montre d'eux cette saison. */
  private walkers(): Walker[] {
    const session = this.bridge.session;
    const observed = new Set(session.observed().map((v) => v.id));
    const out: Walker[] = [];
    for (const v of session.sim.state.villagers) {
      if (v.id === session.playerId) continue;
      const f = session.forecastOf(v.id);
      out.push({
        id: v.id,
        home: v.home,
        role: session.roleOf(v),
        marked: v.last.sanctionsReceived + v.last.lakeSanctionsReceived > 0,
        observed: observed.has(v.id),
        gift: f?.actor ? { deposited: f.deposited, surplus: f.surplus } : null,
      });
    }
    return out;
  }

  private movePlayer(dt: number): void {
    const k = this.keys;
    let dx = 0;
    let dy = 0;
    if (this.cursors.left.isDown || k.A!.isDown || k.Q!.isDown) dx -= 1;
    if (this.cursors.right.isDown || k.D!.isDown) dx += 1;
    if (this.cursors.up.isDown || k.W!.isDown || k.Z!.isDown) dy -= 1;
    if (this.cursors.down.isDown || k.S!.isDown) dy += 1;
    if (dx !== 0 || dy !== 0) {
      this.target = null;
      this.chasing = null;
    } else if (this.chasing !== null) {
      // Il bouge : on vise où il est maintenant ; arrivé assez près, la conversation s'ouvre.
      const b = this.view.bodies.get(this.chasing);
      if (!b) this.chasing = null;
      else if (Math.hypot(b.root.x - this.playerPos.x, b.root.y - this.playerPos.y) < CHASE_REACH) {
        const id = this.chasing;
        this.chasing = null;
        this.target = null;
        this.bridge.onPick(id);
        return;
      } else this.target = { x: b.root.x, y: b.root.y + 6 };
    }
    if (dx === 0 && dy === 0 && this.target) {
      const tx = this.target.x - this.playerPos.x;
      const ty = this.target.y - this.playerPos.y;
      const d = Math.hypot(tx, ty);
      if (d < 3) this.target = null;
      else {
        dx = tx / d;
        dy = ty / d;
      }
    }
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    const step = (SPEED * dt) / 1000;
    // L'eau ne bloque pas : on la traverse en barque, à la même vitesse (fiche 0031).
    const next = moveBody(this.bridge.session.map, this.playerPos, (dx / len) * step, (dy / len) * step);
    if (next.x === this.playerPos.x && next.y === this.playerPos.y) {
      this.target = null;
      this.chasing = null;
    }
    this.playerPos = next;
  }

  private drawPlayer(dt: number): void {
    const session = this.bridge.session;
    const p = this.playerPos;
    this.minimapDot?.setPosition(p.x, p.y);
    // Après la mort, on regarde le village sans y être.
    const alive = !!session.player;
    this.player.root.setVisible(alive);
    this.minimapDot?.setVisible(alive);
    const moving = dt > 0 && (Math.abs(p.x - this.player.last.x) > 0.01 || Math.abs(p.y - this.player.last.y) > 0.01);
    const afloat = onWater(session.map, p) && !this.view.onDeck(p, session.homeOf(session.playerId));
    this.view.animate(this.player, { x: p.x, y: p.y, moving, fishing: this.time.now < this.castUntil, afloat }, this.time.now);
    if (!alive) this.player.boat.setVisible(false);
    this.player.root.setScale(session.playerAdult ? 1 : 0.85);
    this.player.mark.setY(-30 + Math.sin(this.time.now / 250));
    // Le panier, une fois la pêche faite, jusqu'au grenier.
    const carrying = session.casts !== null && session.given === null && session.carryMax > 0;
    this.player.carried.setVisible(carrying);
  }

  /** Le jour qui passe : l'aube, la journée, le soir, la nuit ; les fenêtres s'allument. */
  /**
   * Le jour qui passe, dans une journée vécue : une aube douce et chaude, la journée, le soir, la nuit ; les fenêtres
   * s'allument. La teinte suit sa cible en douceur, pour qu'aucun changement de saison ou de plan ne fasse de flash.
   */
  private drawTime(dt: number): void {
    const session = this.bridge.session;
    const t = session.progress;
    let alpha = 0;
    let color = 0x0b1630;
    if (session.walking) {
      if (t < 0.08) {
        alpha = 0.16 * (1 - t / 0.08);
        color = 0xf0b060;
      } else if (t > 0.8 && t <= 0.9) {
        alpha = 0.25 * ((t - 0.8) / 0.1);
        color = 0x5a2a20;
      } else if (t > 0.9) alpha = 0.25 + 0.2 * ((t - 0.9) / 0.1);
    }
    const k = Math.min(1, dt / 500);
    this.shade.alpha += (alpha - this.shade.alpha) * k;
    this.shade.color = mixColor(this.shade.color, color, k);
    this.night.setFillStyle(this.shade.color, this.shade.alpha);
    this.view.lightWindows(session.walking && (t > 0.86 || t < 0.04));
  }

  private updateContext(): void {
    const session = this.bridge.session;
    const p = this.playerPos;
    let near: number | null = null;
    let best = this.overview ? 0 : TALK_RANGE;
    for (const [id, b] of this.view.bodies) {
      const d = Math.hypot(b.root.x - p.x, b.root.y - p.y);
      if (d < best) {
        best = d;
        near = id;
      }
    }
    const home = session.homeOf(session.playerId);
    const place = placeAt(session.map, p, home);
    const afloat = onWater(session.map, p) && !this.view.onDeck(p, home);
    if (near !== null) {
      const b = this.view.bodies.get(near)!;
      const v = session.byId(near);
      const rel = v ? session.relation(v) : null;
      const label = rel ? tr(rel.key, rel.vars) : villagerName(near);
      this.nameLabel.setText(label).setPosition(b.root.x, b.root.y - (b.eye.visible ? 33 : 26)).setVisible(true);
    } else this.nameLabel.setVisible(false);
    if (near !== this.context.near || place !== this.context.place || afloat !== this.context.afloat) {
      this.context = { place, near, afloat };
      this.bridge.onContext(this.context);
    }
  }

  private interact(): void {
    if (this.bridge.busy()) return;
    this.bridge.onInteract();
  }

  get currentContext(): WalkContext {
    return this.context;
  }

  // --- Animations demandées par l'interface ---

  /** Le joueur dépose n poissons au grenier. */
  animateGive(n: number): void {
    const from = this.playerPos;
    const g = this.bridge.session.map.granary;
    for (let i = 0; i < n; i++) {
      const fish = this.add.image(from.x, from.y - 12, 'fish').setDepth(9_000);
      this.minimap?.ignore(fish);
      this.tweens.add({
        targets: fish,
        x: g.x + g.width / 2 + (hash01(i, 81) - 0.5) * 40,
        y: g.y + g.height + 10,
        duration: 380,
        delay: i * 90,
        ease: 'Quad.easeIn',
        onComplete: () => fish.destroy(),
      });
    }
  }

  /**
   * Un lancer depuis la cabane : le flotteur part au bout de la ligne (ou dans le trou de la glace, l'hiver), puis
   * `fish` poissons reviennent dans le panier.
   */
  animateCast(fish = 1): void {
    const session = this.bridge.session;
    const map = session.map;
    const home = session.homeOf(session.playerId);
    this.castUntil = this.time.now + 1100;
    const c = cabinPoint(map, home);
    const end = lineEndPoint(map, home);
    const k = session.winter ? 0.35 : 0.8;
    const spot = { x: c.x + (end.x - c.x) * k, y: c.y + (end.y - c.y) * k };
    const from = this.playerPos;
    const bob = this.add.image(from.x, from.y - 16, 'bobber').setDepth(9_000);
    this.minimap?.ignore(bob);
    this.tweens.add({
      targets: bob,
      x: spot.x,
      y: spot.y,
      duration: 350,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({ targets: bob, y: spot.y + 2, yoyo: true, repeat: 1, duration: 120, onComplete: () => bob.destroy() });
        for (let i = 0; i < fish; i++) {
          const f = this.add.image(spot.x, spot.y, 'fish').setDepth(9_000);
          this.minimap?.ignore(f);
          this.tweens.add({
            targets: f,
            x: from.x + 8,
            y: from.y - 10,
            duration: 420,
            delay: 250 + i * 110,
            ease: 'Quad.easeIn',
            onComplete: () => f.destroy(),
          });
        }
      },
    });
  }

  /** Va vers un villageois (toucher ou clic sur lui alors qu'il est loin), en le suivant, et lui parle en arrivant. */
  walkTo(id: number): void {
    const b = this.view.bodies.get(id);
    if (!b) return;
    this.chasing = id;
    this.target = { x: b.root.x, y: b.root.y + 6 };
  }

  distanceTo(id: number): number {
    const b = this.view.bodies.get(id);
    return b ? Math.hypot(b.root.x - this.playerPos.x, b.root.y - this.playerPos.y) : Infinity;
  }
}

/** Mélange deux couleurs : k = 0 donne a, k = 1 donne b. */
function mixColor(a: number, b: number, k: number): number {
  const ch = (sh: number) => Math.round(((a >> sh) & 0xff) * (1 - k) + ((b >> sh) & 0xff) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
