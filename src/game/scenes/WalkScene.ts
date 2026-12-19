/**
 * Le village où l'on vit à pied (fiches 0030 et 0031). La scène lit la session, ne décide de rien et ne tire jamais
 * dans le hasard du moteur : elle dessine le village (`VillageView`), fait aller et venir les villageois selon leur
 * journée, déplace le joueur (à pied, en barque sur l'eau, sur la glace l'hiver) et dit à l'interface où il se trouve
 * et à côté de qui. Elle dessine aussi le cimetière et ses tombes, les proches réunis pour un enterrement, et le chemin
 * rouge vers le but du moment (fiche 0041).
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { villagerName } from '../../vie/names';
import { households, villageNeed } from '../core/mapState';
import { PLAYER_SPEED } from '../core/choreography';
import type { WalkSession } from '../core/walk';
import type { GuideTarget } from '../core/guide';
import { findPath, freeToward, goalPoint } from '../core/path';
import type { GoalPlace } from '../core/walk';
import {
  blocked,
  cabinPoint,
  cemeteryCenter,
  mournerSpot,
  doorPoint,
  homeAngle,
  housePoint,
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
import { VillageView, type Body, type BuildingPick, type Walker } from './villageView';
import { GuideView } from './guideView';

export interface WalkContext {
  place: Place;
  /** Le villageois le plus proche, à portée de parole. */
  near: number | null;
  /** Vrai sur l'eau : en barque, ou sur la glace l'hiver. */
  afloat: boolean;
  /** Devant la porte d'une autre maison que la sienne (habitée ou vide) : son emplacement (fiche 0044). */
  door: number | null;
  /** Sur la cabane d'une autre maison : son emplacement. */
  cabin: number | null;
}

export interface WalkBridge {
  session: WalkSession;
  /** Vrai quand un panneau ou une carte est ouvert : le joueur ne bouge plus dans le village. */
  busy(): boolean;
  /** Un clic dans le village : une conversation ouverte se ferme, et le clic fait son effet. Vrai si plus rien ne retient. */
  release(): boolean;
  /** Vrai quand le temps s'arrête : une carte, une conversation. Dans une maison ou au grenier, il passe (fiche 0044). */
  frozen(): boolean;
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
  /** Le but du moment, et s'il faut montrer le chemin rouge jusqu'à lui (fiche 0041). */
  guide(): { target: GuideTarget; show: boolean } | null;
  /** Arrivé là où l'on allait pour agir (« Y aller », un bâtiment cliqué) : l'interface fait le geste du lieu. */
  onArrive(): void;
}

const SPEED = PLAYER_SPEED;
const TALK_RANGE = 34;
/** Distance à laquelle on s'arrête devant le villageois qu'on rejoint : moins que celle où l'interface ouvre la conversation (40). */
const CHASE_REACH = 30;
/** Largeur du monde visible à l'écran, en pixels du monde (le zoom s'en déduit). */
const ZOOM_WIDTH = 430;
/** Place laissée au bandeau et à l'invite, en pixels d'écran, quand la caméra montre tout le village. */
const OVERVIEW_MARGIN = { top: 64, bottom: 50 };
/** Autour du village, quand la caméra le montre tout entier : un peu de forêt, pas toute (fiche 0041). */
const OVERVIEW_PAD = 70;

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
  /** Le chemin que suit le joueur quand il a demandé d'aller au but (« Y aller ») : les points qui restent. */
  private route: Point[] = [];
  private guideView!: GuideView;
  /** Vrai une fois la caméra posée sur l'enterrement du joueur, après sa mort. */
  private deathShown = false;
  /** Vrai si, arrivé au bout du chemin, le joueur fait le geste du lieu (« Y aller », un bâtiment cliqué). */
  private actOnArrival = false;
  /** Vrai tant que le bouton (ou le doigt) reste appuyé sur la carte : le joueur suit le curseur. */
  private holding = false;
  /** Vrai quand la caméra montre tout le village : la saison passe sans être vécue (fiche 0039). */
  private overview = false;
  /** Le villageois touché ou cliqué de loin : on marche jusqu'à lui en le suivant, puis on lui parle. */
  private chasing: number | null = null;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private context: WalkContext = { place: null, near: null, afloat: false, door: null, cabin: null };
  private seasonShown = -1;
  private mapShown: WalkSession['map'] | null = null;
  private castUntil = 0;
  private need = 1;
  /** Les maisons où quelqu'un est rentré : leur fenêtre est allumée. */
  private inside = new Set<number>();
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
      if (this.bridge.release()) this.bridge.onPick(id);
    });
    this.view.onTextCreated = (o) => this.minimap?.ignore(o);
    this.view.onBuilding = (b) => this.pickBuilding(b);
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
    this.guideView = new GuideView(this, () => {
      if (this.bridge.release()) this.goToGoal();
    });

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys('W,A,S,D,Z,Q,E,SPACE', false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => this.interact());
    kb.on('keydown-SPACE', () => this.interact());
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length > 0 || this.overview || !this.bridge.release()) return;
      this.chasing = null;
      this.route = [];
      this.actOnArrival = false;
      this.holding = true;
      this.target = { x: pointer.worldX, y: pointer.worldY };
    });
    // Bouton relâché : le joueur va jusqu'au dernier point visé, puis s'arrête.
    this.input.on('pointerup', () => (this.holding = false));
    this.input.on('gameout', () => (this.holding = false));

    this.rebuild();
  }

  /** Tout le village dans l'écran, entre le bandeau du haut et l'invite du bas. */
  private overviewZoom(): number {
    const box = this.overviewBox();
    return 0.95 * Math.min(this.scale.width / box.width, (this.scale.height - OVERVIEW_MARGIN.top - OVERVIEW_MARGIN.bottom) / box.height);
  }

  /** Ce que la vue d'ensemble cadre : le lac, les maisons et le cimetière, avec un peu de forêt autour. */
  private overviewBox(): Phaser.Geom.Rectangle {
    const map = this.bridge.session.map;
    const r = map.houseRadius + 40;
    const c = map.cemetery;
    const x0 = Math.min(map.center.x - r, c.x) - OVERVIEW_PAD;
    // Au nord, le lac suffit, à moins que l'arc des maisons n'y soit monté.
    let top = Math.min(map.center.y - map.lakeRadius - 40, c.y);
    for (let h = map.minHome; h <= map.maxHome; h++) top = Math.min(top, housePoint(map, h).y - 50);
    const y0 = top - OVERVIEW_PAD;
    const x1 = Math.max(map.center.x + r, c.x + c.width) + OVERVIEW_PAD;
    const y1 = Math.max(map.center.y + r, c.y + c.height) + OVERVIEW_PAD;
    return new Phaser.Geom.Rectangle(Math.max(0, x0), Math.max(0, y0), Math.min(map.width, x1) - Math.max(0, x0), Math.min(map.height, y1) - Math.max(0, y0));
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
    this.route = [];
    if (on) {
      // Sans bornes, pour que le village se centre même quand il est plus petit que l'écran.
      cam.stopFollow();
      cam.removeBounds();
      const zoom = this.overviewZoom();
      const shift = (OVERVIEW_MARGIN.top - OVERVIEW_MARGIN.bottom) / 2 / zoom;
      const box = this.overviewBox();
      cam.pan(box.centerX, box.centerY - shift, ms, 'Sine.easeInOut', true);
      cam.zoomTo(zoom, ms, 'Sine.easeInOut', true);
    } else {
      // Les bornes ne reviennent qu'une fois la caméra arrivée : posées pendant le zoom, elles la feraient glisser de
      // côté (le bord du monde la repousse tant qu'elle voit large).
      cam.stopFollow();
      cam.removeBounds();
      this.placePlayerAtHome();
      const land = () => {
        if (this.overview) return;
        cam.setBounds(0, 0, map.width, map.height);
        cam.startFollow(this.player.root, true, 0.12, 0.12);
      };
      if (ms === 0) {
        cam.setZoom(this.zoomFor(this.scale.width));
        cam.centerOn(this.playerPos.x, this.playerPos.y);
        land();
      } else {
        cam.pan(this.playerPos.x, this.playerPos.y, ms, 'Sine.easeInOut', true, (_c: Phaser.Cameras.Scene2D.Camera, progress: number) => {
          if (progress >= 1) land();
        });
        cam.zoomTo(this.zoomFor(this.scale.width), ms, 'Sine.easeInOut', true);
      }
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
    this.hudOnly = [this.night, this.nameLabel, this.view.granaryText, this.view.birdGfx, ...this.guideView.objects];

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
    this.route = [];
  }

  update(_time: number, delta: number): void {
    const session = this.bridge.session;
    if (session.map !== this.mapShown) this.rebuild();
    const busy = this.bridge.busy();
    const dt = Math.min(delta, 100);
    if (!this.bridge.frozen() && session.tick(dt * this.bridge.speed())) this.bridge.onSeason();
    if (session.sim.state.season !== this.seasonShown) this.onNewSeason();
    const choreo = session.walking && session.phase === 'alive';
    // Une carte ou un panneau ouvert laisse la caméra où elle est ; elle change de plan une fois fermés. Après la mort,
    // la caméra va au cimetière, où l'on enterre le joueur.
    if (session.phase === 'dead' && !this.deathShown) this.showDeath();
    else if (!busy && session.phase !== 'dead') this.setOverview(!choreo);
    // Bouton maintenu sur la carte : le joueur suit le curseur, même quand la caméra bouge.
    const ptr = this.input.activePointer;
    if (this.holding && ptr.isDown && !busy && !this.overview) {
      const at = ptr.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      this.target = { x: at.x, y: at.y };
    } else if (!ptr.isDown) this.holding = false;
    if (!busy && !this.overview && session.phase === 'alive') this.movePlayer(dt);
    const t = session.progress;
    this.view.syncGraves(this.graveViews());
    this.view.playerHome = session.homeOf(session.playerId);
    this.view.playerFishingHome = this.time.now < this.castUntil ? session.homeOf(session.playerId) : null;
    this.inside = this.view.drawVillagers(this.walkers(), t, choreo);
    this.view.drawLake(choreo ? session.lakeShown(t) : session.lakeLevel());
    this.view.drawGranary(choreo ? session.granaryShown(t) : session.granaryFish, this.need);
    this.drawPlayer(busy ? 0 : dt);
    this.drawTime(dt);
    this.view.drawAmbient(this.time.now, session.walking && (t > 0.8 || t < 0.06));
    this.drawGuide();
    // Pendant que la saison passe, ses couleurs glissent vers celles de la suivante ; une journée vécue garde les siennes.
    this.view.blendSeason(choreo ? 0 : session.progress);
    this.updateContext();
    this.bridge.onFrame();
  }

  private onNewSeason(): void {
    const session = this.bridge.session;
    const shown = this.seasonShown;
    this.seasonShown = session.sim.state.season;
    // Les morts de la saison qu'on n'enterre pas à pied : leur nom monte un instant de leur tombe (fiche 0046).
    if (shown !== -1 && session.phase === 'alive') {
      const buried = new Set(session.funeral?.dead ?? []);
      const total = session.graves.length;
      session.graves.forEach((g, i) => {
        if (g.season !== this.seasonShown || buried.has(g.id)) return;
        const at = this.view.graveAt(i, total);
        if (at) this.view.floatText(at.x, at.y - 6, villagerName(g.id), g.starved ? '#e8b4a0' : '#e8e4d8', 3200);
      });
    }
    this.view.playerHome = session.homeOf(session.playerId);
    this.view.setSeason(session.seasonOfYear, session.winter);
    this.view.syncHouses(households(session.sim));
    this.need = villageNeed(session.sim);
  }

  /** Les villageois, sauf le joueur, et ce que la carte montre d'eux cette saison. */
  private walkers(): Walker[] {
    const session = this.bridge.session;
    const observed = new Set(session.observed().map((v) => v.id));
    const out: Walker[] = [];
    const mourners = this.mournerSpots();
    for (const v of session.sim.state.villagers) {
      if (v.id === session.playerId) continue;
      const f = session.forecastOf(v.id);
      out.push({
        at: mourners.get(v.id) ?? null,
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

  /** Les tombes à dessiner, de la plus ancienne à la plus récente. */
  private graveViews(): { starved: boolean; label: string; fresh: boolean }[] {
    const s = this.bridge.session;
    const fresh = new Set(s.funeral?.dead ?? []);
    return s.graves.map((g) => ({
      starved: g.starved,
      label: tr(g.starved ? 'life.grave.starved' : 'life.grave.old', { name: villagerName(g.id), age: g.ageYears }),
      fresh: fresh.has(g.id),
    }));
  }

  /**
   * Pendant un enterrement, ou après la mort du joueur : où se tient chacun des proches, en demi-cercle devant les tombes
   * (fiche 0041). Vide sinon.
   */
  private mournerSpots(): Map<number, Point> {
    const s = this.bridge.session;
    const f = s.funeral;
    const out = new Map<number, Point>();
    const gathering = (s.phase === 'alive' && s.funeralWaiting) || (s.phase === 'dead' && f);
    if (!f || !gathering) return out;
    const total = s.graves.length;
    const graves: Point[] = [];
    s.graves.forEach((g, i) => {
      if (!f.dead.includes(g.id)) return;
      const p = this.view.graveAt(i, total);
      if (p) graves.push(p);
    });
    f.attendees.forEach((id, rank) => out.set(id, mournerSpot(s.map, graves.length > 0 ? graves : [cemeteryCenter(s.map)], rank, f.attendees.length)));
    return out;
  }

  /** Après la mort : la caméra va au cimetière, à hauteur de personne. */
  private showDeath(): void {
    this.deathShown = true;
    this.overview = false;
    this.guideView.hide();
    const cam = this.cameras.main;
    const map = this.bridge.session.map;
    const c = cemeteryCenter(map);
    cam.stopFollow();
    cam.setBounds(0, 0, map.width, map.height);
    cam.pan(c.x, c.y, 1200, 'Sine.easeInOut', true);
    cam.zoomTo(this.zoomFor(this.scale.width), 1200, 'Sine.easeInOut', true);
    this.placeMinimap();
  }

  /** Le point où mène un but : un lieu, ou un villageois (là où il est maintenant). */
  private targetPoint(target: GuideTarget): Point | null {
    const s = this.bridge.session;
    if ('place' in target) return goalPoint(s.map, target.place, s.homeOf(s.playerId));
    const b = this.view.bodies.get(target.villager);
    return b ? { x: b.root.x, y: b.root.y + 6 } : null;
  }

  /** Le chemin rouge, quand l'interface le demande, pendant une journée vécue. */
  private drawGuide(): void {
    const s = this.bridge.session;
    const g = this.bridge.guide();
    const point = g && !this.overview && s.phase === 'alive' ? this.targetPoint(g.target) : null;
    // Déjà au but : plus de chemin ni de cercle.
    const there = g && ('place' in g.target ? this.context.place === g.target.place : point !== null && Math.hypot(point.x - this.playerPos.x, point.y - this.playerPos.y) < 40);
    if (!g || !g.show || !point || this.bridge.busy() || there) {
      this.guideView.hide();
      return;
    }
    this.guideView.draw(s.map, this.playerPos, point, this.time.now, 'villager' in g.target);
  }

  /**
   * « Y aller », ou le cercle rouge : le joueur suit le chemin jusqu'au but du moment, puis y fait le geste du lieu
   * (entrer au grenier ou chez soi, pêcher, l'enterrement). Déjà sur place, le geste se fait tout de suite. Vers un
   * villageois, on le rejoint et on lui parle. Les flèches ou un clic sur la carte reprennent la main.
   */
  goToGoal(): void {
    const g = this.bridge.guide();
    if (!g || this.overview) return;
    if ('villager' in g.target) return this.walkTo(g.target.villager);
    if (this.context.place === g.target.place) return this.bridge.onArrive();
    this.goToPlace(g.target.place, true);
  }

  /** Marcher jusqu'à un lieu, par le chemin ; `act` : y faire le geste du lieu en arrivant. */
  private goToPlace(place: GoalPlace, act: boolean): void {
    const s = this.bridge.session;
    this.goToPoint(goalPoint(s.map, place, s.homeOf(s.playerId)), act);
  }

  private goToPoint(point: Point, act: boolean): void {
    this.chasing = null;
    this.holding = false;
    this.route = findPath(this.bridge.session.map, this.playerPos, point);
    this.target = this.route.shift() ?? null;
    this.actOnArrival = act;
    if (!this.target && act) {
      this.actOnArrival = false;
      this.bridge.onArrive();
    }
  }

  /**
   * Un bâtiment cliqué (fiche 0041) : le grenier, sa maison ou sa cabane, on y va et on y entre (ou on pêche) ; la maison
   * ou la cabane d'un autre, on va jusqu'à sa porte.
   */
  private pickBuilding(b: BuildingPick): void {
    const s = this.bridge.session;
    if (this.overview || !s.walking || s.phase !== 'alive' || !this.bridge.release()) return;
    const home = s.homeOf(s.playerId);
    if (b.kind === 'granary') return this.goToPlace('granary', true);
    if (b.home === home) return this.goToPlace(b.kind === 'house' ? 'home' : 'cabin', true);
    // La maison ou la cabane d'un autre : on y va, et on y entre (une maison vide : on la regarde).
    this.goToPoint(b.kind === 'house' ? freeToward(s.map, doorPoint(s.map, b.home), s.map.center) : cabinPoint(s.map, b.home), true);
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
      this.route = [];
      this.actOnArrival = false;
      this.holding = false;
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
      if (d < 3) {
        this.target = this.route.shift() ?? null;
        if (!this.target) this.arrived();
      } else {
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
      this.route = [];
      this.arrived();
    }
    this.playerPos = next;
  }

  /** Au bout du chemin : le geste du lieu, si on l'a demandé. La scène met d'abord à jour où se trouve le joueur. */
  private arrived(): void {
    if (!this.actOnArrival) return;
    this.actOnArrival = false;
    this.updateContext();
    this.bridge.onArrive();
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
    if (!session.walking && session.phase === 'alive') {
      // Le temps qui passe, vu d'en haut, d'une teinte un peu passée : ce n'est pas la journée vécue.
      alpha = 0.16;
      color = 0x6b5532;
    } else if (session.walking) {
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
    this.view.lightWindows(this.inside);
  }

  private updateContext(): void {
    const session = this.bridge.session;
    const p = this.playerPos;
    let near: number | null = null;
    let best = this.overview ? 0 : TALK_RANGE;
    for (const [id, b] of this.view.bodies) {
      // Ceux qui sont rentrés chez eux ne sont pas à portée de parole : on entre chez eux pour leur parler.
      if (!b.root.visible) continue;
      const d = Math.hypot(b.root.x - p.x, b.root.y - p.y);
      if (d < best) {
        best = d;
        near = id;
      }
    }
    const home = session.homeOf(session.playerId);
    const map = session.map;
    const place = placeAt(map, p, home);
    const afloat = onWater(map, p) && !this.view.onDeck(p, home);
    // Devant la porte ou sur la cabane d'une autre maison (fiche 0044).
    let door: number | null = null;
    let cabin: number | null = null;
    if (place === null && !this.overview) {
      for (let h = map.minHome; h <= map.maxHome; h++) {
        if (h === home) continue;
        if (Math.hypot(p.x - doorPoint(map, h).x, p.y - doorPoint(map, h).y) < 34) door = h;
        else if (Math.hypot(p.x - cabinPoint(map, h).x, p.y - cabinPoint(map, h).y) < 24) cabin = h;
      }
    }
    if (near !== null) {
      const b = this.view.bodies.get(near)!;
      const v = session.byId(near);
      const rel = v ? session.relation(v) : null;
      const label = rel ? tr(rel.key, rel.vars) : villagerName(near);
      this.nameLabel.setText(label).setPosition(b.root.x, b.root.y - (b.eye.visible ? 33 : 26)).setVisible(true);
    } else {
      // Près d'une tombe : son nom et son âge.
      const grave = this.overview ? null : this.view.graveLabelNear({ x: p.x, y: p.y - 4 }, 16);
      if (grave) this.nameLabel.setText(grave.label).setPosition(grave.x, grave.y).setVisible(true);
      else this.nameLabel.setVisible(false);
    }
    const c = this.context;
    if (near !== c.near || place !== c.place || afloat !== c.afloat || door !== c.door || cabin !== c.cabin) {
      this.context = { place, near, afloat, door, cabin };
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
