/**
 * Le village de pêcheurs dessiné (fiche 0031, « La carte »), le même pour la vie à pied et pour l'observateur :
 * le lac et son niveau, l'arc des maisons avec leurs cabanes, leurs barques et leurs claies, le déversoir, l'îlot du
 * grenier et son niveau, le cimetière et ses croix (fiche 0041), les villageois qui vont et viennent selon leur journée
 * (`walkPose`), et ce qui fait vivre l'image : ombres, fumée des cheminées le soir, neige l'hiver, feuilles l'automne.
 *
 * La vue ne décide de rien et ne tire jamais dans le hasard du moteur : les irrégularités (une maison de travers, un
 * rocher, les fleurs) viennent de `hash01`. La cabane, la barque, la glace et l'îlot sont du décor.
 */
import * as Phaser from 'phaser';
import { tr } from '../../i18n';
import { granaryCrates, lakeBirds, lakeFish, rackFish, LAKE_BIRDS, LAKE_FISH, type Household } from '../core/mapState';
import {
  boatPoint,
  cabinPoint,
  cairnPoint,
  graveSpot,
  graveSlots,
  cemeteryGround,
  cemeteryFences,
  CEMETERY_GATE,
  doorPoint,
  homeAngle,
  housePoint,
  lineEndPoint,
  onWater,
  polar,
  shoreRadius,
  HOUSE_SIZE,
  type Point,
  type VillageMap,
} from '../core/villageMap';
import { VILLAGER_MAX_SPEED } from '../core/choreography';
import { atGranary, hasFished, hasGiven, walkInside, walkPose, type Pose, type Role } from '../core/walkChoreo';
import { hash01 } from '../core/visualHash';
import { PALETTE, SEASON_COUNT, makeArt, villagerLook } from './art';

export interface Body {
  root: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Image;
  head: Phaser.GameObjects.Image;
  hair: Phaser.GameObjects.Image;
  eye: Phaser.GameObjects.Image;
  mark: Phaser.GameObjects.Image;
  carried: Phaser.GameObjects.Image;
  rod: Phaser.GameObjects.Graphics;
  boat: Phaser.GameObjects.Image;
  last: Point;
  facing: number;
}

/** Un villageois à dessiner, et ce que la carte doit montrer de lui. */
export interface Walker {
  id: number;
  home: number;
  role: Role;
  /** Sanctionné la saison dernière. */
  marked: boolean;
  /** Un voisin que le joueur observe (l'œil au-dessus de sa tête). */
  observed?: boolean;
  /** Ce qu'il porte au grenier cette saison, sur quel surplus ; null s'il ne pêche pas. */
  gift: { deposited: number; surplus: number } | null;
  /** Où il se tient, à la place de sa journée : au cimetière, pendant un enterrement (fiche 0041). */
  at?: Point | null;
}

/** Un bâtiment cliqué : le grenier, une maison, une cabane (fiche 0041). */
export type BuildingPick = { kind: 'granary' } | { kind: 'house'; home: number } | { kind: 'cabin'; home: number };

/** Une tombe à dessiner (fiche 0041). */
export interface GraveView {
  starved: boolean;
  label: string;
  /** Terre fraîche : on l'enterre aujourd'hui. */
  fresh: boolean;
}

/** Phaser attend des `Vector2` pour remplir un polygone. */
const vec = (points: Point[]) => points.map((p) => new Phaser.Math.Vector2(p.x, p.y));

const TEXT_STYLE = { fontFamily: 'system-ui, sans-serif', color: '#fffaf0', stroke: '#2b2420', strokeThickness: 3, resolution: 4 } as const;

/** Une maison est vue de dos quand elle est au sud du lac : sa porte donne au nord, vers l'eau. */
function seenFromBehind(map: VillageMap, home: number): boolean {
  return housePoint(map, home).y > map.center.y;
}

/** Un pas le long de la rive, depuis la porte : là où sont posées la claie et la bannière. */
function besideDoor(map: VillageMap, home: number, side: number, px: number): Point {
  const a = homeAngle(map, home);
  const d = doorPoint(map, home);
  return { x: d.x - side * px * Math.sin(a), y: d.y + side * px * Math.cos(a) };
}

/** Le trou dans la glace, l'hiver, devant la cabane. */
function holePoint(map: VillageMap, home: number): Point {
  const c = cabinPoint(map, home);
  const e = lineEndPoint(map, home);
  return { x: c.x + (e.x - c.x) * 0.35, y: c.y + (e.y - c.y) * 0.35 };
}

export class VillageView {
  readonly scene: Phaser.Scene;
  map!: VillageMap;
  /** Tout ce que `build` a créé, pour pouvoir le refaire. */
  private objects: Phaser.GameObjects.GameObject[] = [];
  private grass!: Phaser.GameObjects.TileSprite;
  private lakeGfx!: Phaser.GameObjects.Graphics;
  private glintGfx!: Phaser.GameObjects.Graphics;
  /** Les oiseaux au-dessus du lac, dessinés à taille fixe à l'écran pour se voir aussi en vue d'ensemble. */
  birdGfx!: Phaser.GameObjects.Graphics;
  private lineGfx!: Phaser.GameObjects.Graphics;
  private fish: Phaser.GameObjects.Ellipse[] = [];
  private trees: Phaser.GameObjects.Image[] = [];
  private flowers: Phaser.GameObjects.Image[] = [];
  /**
   * Les couleurs de la saison suivante, par-dessus celles de la saison en cours : leur opacité monte de 0 à 1 pendant
   * que la saison passe, pour que les saisons se fondent au lieu de basculer d'un coup.
   */
  private grassNext!: Phaser.GameObjects.TileSprite;
  private treesNext: Phaser.GameObjects.Image[] = [];
  private flowersNext: Phaser.GameObjects.Image[] = [];
  private isletGrass!: Phaser.GameObjects.Graphics;
  private isletGrassNext!: Phaser.GameObjects.Graphics;
  private season = 0;
  /** Part de la glace sur le lac, de 0 (eau libre) à 1 (gelé), fondue entre deux saisons comme les couleurs. */
  private frost = 0;
  private readonly houses = new Map<number, Phaser.GameObjects.Image>();
  private readonly racks = new Map<number, Phaser.GameObjects.Image>();
  private readonly boats = new Map<number, Phaser.GameObjects.Image>();
  private readonly bobbers = new Map<number, Phaser.GameObjects.Image>();
  private readonly holes = new Map<number, Phaser.GameObjects.Image>();
  private crates: Phaser.GameObjects.Image[] = [];
  private graveImages: Phaser.GameObjects.GameObject[] = [];
  private graveKey = '';
  /** La fumée des cheminées, la neige et les feuilles : redessinées à chaque image, sans rien tirer au hasard. */
  private ambientGfx!: Phaser.GameObjects.Graphics;
  private smokeGfx!: Phaser.GameObjects.Graphics;
  /** Le drapeau sur le toit du joueur, et celui du chef (fiche 0044). */
  private flags: Phaser.GameObjects.Image[] = [];
  private flagHomes = { player: null as number | null, chief: null as number | null };
  /** La maison du joueur, pour son drapeau. */
  playerHome: number | null = null;
  /** La cabane où le joueur pêche en ce moment : sa ligne sort. */
  playerFishingHome: number | null = null;
  private granaryLabel!: Phaser.GameObjects.Text;
  private lived = new Set<number>();
  private shorePoints: Phaser.Math.Vector2[] = [];
  private drawnLake = { level: -1, frost: -1 };
  private winter = false;
  readonly bodies = new Map<number, Body>();
  /** Clic sur un bâtiment ; null : les bâtiments ne se cliquent pas (le village regardé). */
  onBuilding: ((b: BuildingPick) => void) | null = null;
  /** Le contour de ce que la souris survole. */
  private hoverGlow: Phaser.GameObjects.Image | null = null;
  /** Ceux dont le dépôt a déjà été montré cette saison. */
  private readonly floated = new Set<number>();
  /** Où chaque villageois est montré pendant une journée vécue : il suit sa journée sans dépasser `VILLAGER_MAX_SPEED`. */
  private readonly shown = new Map<number, { x: number; y: number }>();
  private lastDraw = 0;
  private readonly onPick: ((id: number) => void) | null;
  /** Les textes flottants ne sont créés que s'ils sont dans cette caméra. */
  private readonly mainCamera: () => Phaser.Cameras.Scene2D.Camera;
  /** Objets à cacher d'une seconde caméra (la petite carte). */
  onTextCreated: (o: Phaser.GameObjects.GameObject) => void = () => {};

  constructor(scene: Phaser.Scene, onPick: ((id: number) => void) | null) {
    this.scene = scene;
    this.onPick = onPick;
    this.mainCamera = () => scene.cameras.main;
    makeArt(scene);
  }

  /** Dessine le décor d'un plan. À refaire quand le plan change (des maisons s'ajoutent aux bouts de la rive). */
  build(map: VillageMap, seasonOfYear: number, winter: boolean): void {
    this.clear();
    this.map = map;
    this.winter = winter;
    this.shorePoints = vec(map.shore);
    const s = this.scene;
    const before = new Set(s.children.list);
    const c = map.center;

    this.grass = s.add.tileSprite(0, 0, map.width, map.height, `grass-${seasonOfYear}`).setOrigin(0).setDepth(-100);
    this.grassNext = s.add.tileSprite(0, 0, map.width, map.height, `grass-${seasonOfYear}`).setOrigin(0).setDepth(-99.5).setAlpha(0);

    // La plage le long de la rive, et un sentier de chaque porte jusqu'à l'eau.
    const ground = s.add.graphics().setDepth(-95);
    const beach = map.shore.map((p) => {
      const a = Math.atan2(p.y - c.y, p.x - c.x);
      return polar(map, a, shoreRadius(map, a) + 34);
    });
    ground.fillStyle(PALETTE.sandDark, 1).fillPoints(vec(beach.map((p) => ({ x: p.x, y: p.y + 2 }))), true);
    ground.fillStyle(PALETTE.sand, 1).fillPoints(vec(beach), true);
    ground.fillStyle(PALETTE.sand, 1).fillRect(map.spillway.channel.x - 10, 0, map.spillway.channel.width + 20, map.spillway.channel.height);
    ground.lineStyle(9, PALETTE.sand, 1);
    for (let h = map.minHome; h <= map.maxHome; h++) {
      const d = doorPoint(map, h);
      const a = homeAngle(map, h);
      const shore = polar(map, a, shoreRadius(map, a));
      ground.lineBetween(d.x, d.y, shore.x, shore.y);
    }

    // Le lac (couleur et poissons redessinés selon le niveau), le déversoir, les reflets.
    this.lakeGfx = s.add.graphics().setDepth(-90);
    for (let i = 0; i < LAKE_FISH; i++) this.fish.push(s.add.ellipse(0, 0, 8, 3, PALETTE.fishShadow, 0.5).setDepth(-85));
    this.glintGfx = s.add.graphics().setDepth(-84);
    this.birdGfx = s.add.graphics().setDepth(9_200);
    this.lineGfx = s.add.graphics().setDepth(-80);
    // Le déversoir : une rangée de pierres à la sortie du lac.
    const mouth = polar(map, map.spillway.angle, shoreRadius(map, map.spillway.angle));
    for (let k = -2; k <= 2; k++) s.add.image(mouth.x + k * 9, mouth.y + 4, 'rock').setDepth(mouth.y + 4);

    // L'îlot du grenier.
    const isl = map.islet;
    const islet = s.add.graphics().setDepth(-82);
    islet.fillStyle(PALETTE.sandDark, 1).fillEllipse(isl.x, isl.y + 3, isl.rx * 2 + 6, isl.ry * 2 + 6);
    islet.fillStyle(PALETTE.sand, 1).fillEllipse(isl.x, isl.y, isl.rx * 2 + 4, isl.ry * 2 + 4);
    this.isletGrass = s.add.graphics().setDepth(-81.9);
    this.isletGrassNext = s.add.graphics().setDepth(-81.8).setAlpha(0);
    const g = map.granary;
    const granaryImg = s.add.image(g.x + g.width / 2, g.y + g.height, 'granary').setOrigin(0.5, 0.95).setDepth(g.y + g.height);
    this.pickable(granaryImg, { kind: 'granary' });
    this.granaryLabel = s.add
      .text(g.x + g.width / 2, g.y - 6, '', { ...TEXT_STYLE, fontSize: '10px' })
      .setOrigin(0.5, 1)
      .setDepth(8_000);

    // Les arbres, puis quelques rochers et des fleurs sur la terre ferme : des repères.
    for (const t of map.trees) {
      const v = t.size < 0.35 ? 0 : t.size < 0.75 ? 1 : 2;
      this.trees.push(s.add.image(t.x, t.y, `tree-${seasonOfYear}-${v}`).setOrigin(0.5, 0.92).setDepth(t.y).setData('v', v));
      this.treesNext.push(s.add.image(t.x, t.y, `tree-${seasonOfYear}-${v}`).setOrigin(0.5, 0.92).setDepth(t.y + 0.01).setData('v', v).setAlpha(0));
    }
    for (let i = 0; i < 320; i++) {
      const a = 2 * Math.PI * hash01(i, 61);
      const r = shoreRadius(map, a) + 44 + (map.houseRadius - map.lakeRadius + 120) * hash01(i, 62);
      const p = polar(map, a, r);
      if (this.nearHouse(p, 30)) continue;
      const yardRect = cemeteryGround(map);
      if (p.x > yardRect.x - 10 && p.x < yardRect.x + yardRect.width + 10 && p.y > yardRect.y - 10 && p.y < yardRect.y + yardRect.height + 10) continue;
      const rock = hash01(i, 64) < 0.1;
      const img = s.add.image(p.x, p.y, rock ? 'rock' : `flower-${seasonOfYear}`).setDepth(rock ? p.y : -60);
      if (!rock) {
        this.flowers.push(img);
        this.flowersNext.push(s.add.image(p.x, p.y, `flower-${seasonOfYear}`).setDepth(-59.9).setAlpha(0));
      }
    }

    this.setSeason(seasonOfYear, winter);

    // Les maisons, chacune avec sa cabane sur l'eau, sa ligne, sa barque et sa claie.
    for (let h = map.minHome; h <= map.maxHome; h++) {
      const p = housePoint(map, h);
      const base = p.y + HOUSE_SIZE.height / 2;
      const house = s.add.image(p.x, base, 'house').setOrigin(0.5, 1).setDepth(base);
      // Une maison sur huit est un peu de travers.
      if (hash01(h + 5000, 51) < 0.125) house.setRotation((hash01(h + 5000, 52) - 0.5) * 0.16);
      house.setData('side', seenFromBehind(map, h) ? '-back' : '');
      this.houses.set(h, house);
      this.pickable(house, { kind: 'house', home: h });
      const cab = cabinPoint(map, h);
      const cabin = s.add.image(cab.x, cab.y + 8, 'cabin').setOrigin(0.5, 0.85).setDepth(cab.y + 8);
      this.pickable(cabin, { kind: 'cabin', home: h });
      const b = boatPoint(map, h);
      // Amarrée le long de la rive.
      this.boats.set(h, s.add.image(b.x, b.y, 'boat').setRotation(homeAngle(map, h) + Math.PI / 2).setDepth(b.y - 2));
      const end = lineEndPoint(map, h);
      this.bobbers.set(h, s.add.image(end.x, end.y, 'bobber').setDepth(-79));
      const hole = holePoint(map, h);
      this.holes.set(h, s.add.image(hole.x, hole.y, 'hole').setDepth(-79));
      const r = besideDoor(map, h, 1, 22);
      this.racks.set(h, s.add.image(r.x, r.y, 'rack-0').setOrigin(0.5, 0.9).setDepth(r.y));
    }
    this.flags = [];
    this.flagHomes = { player: null, chief: null };

    // Le cimetière (fiche 0044) : une clôture du côté du village, avec une seule entrée et un sentier jusqu'aux
    // maisons, et sur ses côtés ; vers la forêt, il reste ouvert et ses rangées continuent.
    const yard = map.cemetery;
    const field = cemeteryGround(map);
    ground.fillStyle(PALETTE.soilDark, 0.18).fillRect(yard.x, yard.y, yard.width, yard.height);
    ground.fillStyle(PALETTE.soilDark, 0.09).fillRect(field.x, yard.y + yard.height, field.width, field.height - yard.height);
    const gate = { x: yard.x + yard.width / 2, y: yard.y };
    const toward = polar(map, Math.atan2(gate.y - c.y, gate.x - c.x), map.houseRadius + 26);
    ground.lineStyle(7, PALETTE.road, 0.7).lineBetween(gate.x, gate.y, toward.x, toward.y);
    for (const [a, b] of cemeteryFences(map)) {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const n = Math.max(1, Math.round(len / 10));
      for (let k = 0; k <= n; k++) {
        const x = a.x + ((b.x - a.x) * k) / n;
        const y = a.y + ((b.y - a.y) * k) / n;
        s.add.image(x, y + 4, 'fence-post').setOrigin(0.5, 1).setDepth(y + 4);
      }
      // La lisse qui relie les piquets.
      ground.lineStyle(2, PALETTE.woodDark, 1).lineBetween(a.x, a.y - 2, b.x, b.y - 2);
    }
    // Les deux poteaux de l'entrée.
    for (const dx of [-CEMETERY_GATE, CEMETERY_GATE]) s.add.image(gate.x + dx, gate.y + 5, 'fence-post').setOrigin(0.5, 1).setScale(1.3, 1.5).setDepth(gate.y + 5);
    this.smokeGfx = s.add.graphics().setDepth(8_500);
    this.ambientGfx = s.add.graphics().setDepth(9_100);

    this.objects = s.children.list.filter((o) => !before.has(o));
    this.lived.clear();
    this.drawnLake = { level: -1, frost: -1 };
    this.applyWinter();
  }

  /**
   * Un bâtiment qu'on peut cliquer : la main au survol, un contour clair autour de lui, et le clic dit lequel. Une maison
   * vide se clique aussi (on va la voir) ; la cabane d'une maison vide, non.
   */
  private pickable(img: Phaser.GameObjects.Image, pick: BuildingPick): void {
    if (!this.onBuilding) return;
    img.setInteractive({ useHandCursor: true, pixelPerfect: false });
    const dead = () => pick.kind === 'cabin' && !this.lived.has(pick.home);
    img.on('pointerover', () => {
      if (dead()) return;
      this.glow(img);
    });
    img.on('pointerout', () => this.glow(null));
    img.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      if (dead()) return;
      e.stopPropagation();
      this.onBuilding?.(pick);
    });
  }

  /** Le contour clair d'un bâtiment survolé : la même image, un peu plus grande, teinte unie, derrière. */
  private glow(img: Phaser.GameObjects.Image | null): void {
    this.hoverGlow?.destroy();
    this.hoverGlow = null;
    if (!img) return;
    this.hoverGlow = this.scene.add
      .image(img.x, img.y + 1, img.texture.key)
      .setOrigin(img.originX, img.originY)
      .setRotation(img.rotation)
      .setScale(1.12)
      .setTint(0xfff2b0)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0.85)
      .setDepth(img.depth - 0.01);
    this.onTextCreated(this.hoverGlow);
  }

  private nearHouse(p: Point, r: number): boolean {
    for (let h = this.map.minHome; h <= this.map.maxHome; h++) {
      const q = housePoint(this.map, h);
      const d = doorPoint(this.map, h);
      if (Math.hypot(p.x - q.x, p.y - q.y) < r + 14 || Math.hypot(p.x - d.x, p.y - d.y) < r) return true;
    }
    return false;
  }

  private clear(): void {
    for (const o of this.objects) o.destroy();
    for (const c of this.crates) c.destroy();
    for (const g of this.graveImages) g.destroy();
    this.hoverGlow?.destroy();
    this.hoverGlow = null;
    for (const b of this.bodies.values()) destroyBody(b);
    for (const f of this.flags) f.destroy();
    this.flags = [];
    this.objects = [];
    this.crates = [];
    this.graveImages = [];
    this.graveKey = '';
    this.fish = [];
    this.trees = [];
    this.flowers = [];
    this.treesNext = [];
    this.flowersNext = [];
    this.houses.clear();
    this.racks.clear();
    this.boats.clear();
    this.bobbers.clear();
    this.holes.clear();
    this.bodies.clear();
    this.floated.clear();
  }

  /** Une nouvelle saison : les couleurs changent, le lac gèle ou dégèle. Les couleurs de la suivante attendent par-dessus. */
  setSeason(seasonOfYear: number, winter: boolean): void {
    this.season = seasonOfYear;
    const next = (seasonOfYear + 1) % SEASON_COUNT;
    this.grass.setTexture(`grass-${seasonOfYear}`);
    this.grassNext.setTexture(`grass-${next}`);
    for (const t of this.trees) t.setTexture(`tree-${seasonOfYear}-${t.getData('v') as number}`);
    for (const t of this.treesNext) t.setTexture(`tree-${next}-${t.getData('v') as number}`);
    for (const f of this.flowers) f.setTexture(`flower-${seasonOfYear}`);
    for (const f of this.flowersNext) f.setTexture(`flower-${next}`);
    const isl = this.map.islet;
    this.isletGrass.clear().fillStyle(PALETTE.grass[seasonOfYear]!, 1).fillEllipse(isl.x, isl.y - 6, isl.rx * 1.6, isl.ry * 1.3);
    this.isletGrassNext.clear().fillStyle(PALETTE.grass[next]!, 1).fillEllipse(isl.x, isl.y - 6, isl.rx * 1.6, isl.ry * 1.3);
    this.winter = winter;
    this.floated.clear();
    this.applyWinter();
    this.blendSeason(0);
  }

  /**
   * Où en est le passage à la saison suivante, de 0 (les couleurs de la saison) à 1 (celles de la suivante). Le jeu le
   * fait monter pendant que la saison passe sans être vécue ; une journée vécue garde les couleurs de sa saison.
   */
  blendSeason(k: number): void {
    const a = Math.max(0, Math.min(1, k));
    this.grassNext.setAlpha(a);
    this.isletGrassNext.setAlpha(a);
    for (const t of this.treesNext) t.setAlpha(a);
    for (const f of this.flowersNext) f.setAlpha(a);
    const iced = (s: number) => (s === SEASON_COUNT - 1 ? 1 : 0);
    this.frost = iced(this.season) * (1 - a) + iced((this.season + 1) % SEASON_COUNT) * a;
  }

  private applyWinter(): void {
    for (const [h, b] of this.boats) b.setVisible(!this.winter && this.lived.has(h));
    for (const h of this.holes.values()) h.setVisible(this.winter);
  }

  /** Les maisons habitées ou vides, la réserve de chaque foyer sur sa claie, les drapeaux du joueur et du chef. */
  syncHouses(homes: Map<number, Household>): void {
    this.lived = new Set(homes.keys());
    let chiefHome: number | null = null;
    for (const [h, img] of this.houses) {
      const hh = homes.get(h);
      img.setData('lived', !!hh);
      img.setTexture(`house${img.getData('side') as string}${hh ? '' : '-empty'}`);
      this.racks.get(h)?.setTexture(`rack-${hh ? rackFish(hh.wealth, hh.need) : 0}`).setVisible(!!hh);
      if (hh?.chief) chiefHome = h;
    }
    this.placeFlags(this.playerHome, chiefHome);
    this.applyWinter();
  }

  /** Un drapeau vert sur le toit du joueur, or sur celui du chef ; un seul, des deux couleurs, si le joueur est chef. */
  private placeFlags(player: number | null, chief: number | null): void {
    if (player === this.flagHomes.player && chief === this.flagHomes.chief && this.flags.length > 0) return;
    this.flagHomes = { player, chief };
    for (const f of this.flags) f.destroy();
    this.flags = [];
    const put = (home: number, key: string) => {
      if (!this.houses.has(home)) return;
      const p = housePoint(this.map, home);
      const base = p.y + HOUSE_SIZE.height / 2;
      this.flags.push(this.scene.add.image(p.x - 8, base - 22, key).setOrigin(0.1, 1).setDepth(base + 0.5));
    };
    if (player !== null && player === chief) put(player, 'flag-both');
    else {
      if (player !== null) put(player, 'flag-player');
      if (chief !== null) put(chief, 'flag-chief');
    }
  }

  /**
   * Les tombes (fiche 0041), de la plus ancienne à la plus récente : une croix rouge pour un mort de faim, grise sinon.
   * Au-delà des places du cimetière, les plus anciennes rejoignent le tas de pierres commun.
   */
  syncGraves(graves: readonly GraveView[]): void {
    const key = graves.map((g) => `${g.starved ? 1 : 0}${g.fresh ? 1 : 0}${g.label}`).join('|');
    if (key === this.graveKey) return;
    this.graveKey = key;
    for (const g of this.graveImages) g.destroy();
    this.graveImages = [];
    const s = this.scene;
    const hidden = Math.max(0, graves.length - graveSlots(this.map));
    if (hidden > 0) {
      const c = cairnPoint(this.map);
      this.graveImages.push(s.add.image(c.x, c.y + 8, 'cairn').setOrigin(0.5, 1).setDepth(c.y + 8));
    }
    graves.slice(hidden).forEach((g, i) => {
      const p = graveSpot(this.map, i);
      if (g.fresh) this.graveImages.push(s.add.image(p.x, p.y + 4, 'grave-mound').setDepth(p.y - 1));
      const cross = s.add.image(p.x, p.y + 2, g.starved ? 'cross-starved' : 'cross-old').setOrigin(0.5, 1).setDepth(p.y + 2);
      cross.setData('label', g.label);
      this.graveImages.push(cross);
    });
  }

  /** La tombe la plus proche d'un point, à portée de lecture : son nom et son âge. */
  graveLabelNear(p: Point, range = 14): { label: string; x: number; y: number } | null {
    let best: { label: string; x: number; y: number } | null = null;
    let d = range;
    for (const o of this.graveImages) {
      const img = o as Phaser.GameObjects.Image;
      const label = img.getData?.('label') as string | undefined;
      if (!label) continue;
      const k = Math.hypot(img.x - p.x, img.y - 6 - p.y);
      if (k < d) {
        d = k;
        best = { label, x: img.x, y: img.y - 16 };
      }
    }
    return best;
  }

  /** La place d'une tombe montrée, par son rang parmi toutes les tombes ; null si elle est dans le tas de pierres. */
  graveAt(index: number, total: number): Point | null {
    const hidden = Math.max(0, total - graveSlots(this.map));
    return index < hidden ? null : graveSpot(this.map, index - hidden);
  }

  /**
   * Ce qui fait vivre l'image (décor seul, tiré de `hash01` et de l'heure, jamais du hasard du moteur) : la fumée des
   * maisons habitées le soir, la neige l'hiver, quelques feuilles l'automne, dans ce que montre la caméra.
   */
  drawAmbient(time: number, smoke: boolean): void {
    const now = time / 1000;
    const sm = this.smokeGfx;
    sm.clear();
    if (smoke) {
      for (const h of this.lived) {
        const p = housePoint(this.map, h);
        const top = { x: p.x + 8, y: p.y - HOUSE_SIZE.height / 2 - 12 };
        for (let k = 0; k < 4; k++) {
          const u = (now * 0.35 + k / 4 + hash01(h, 41)) % 1;
          sm.fillStyle(0xe8e4dc, 0.35 * (1 - u)).fillCircle(top.x + Math.sin(now + k + h) * 3 + u * 6, top.y - u * 22, 2 + u * 4);
        }
      }
    }
    const g = this.ambientGfx;
    g.clear();
    const season = this.season;
    if (season !== SEASON_COUNT - 1 && season !== 2) return;
    const view = this.mainCamera().worldView;
    const snow = season === SEASON_COUNT - 1;
    const n = snow ? 90 : 22;
    for (let i = 0; i < n; i++) {
      const fall = snow ? 18 + 14 * hash01(i, 301) : 10 + 8 * hash01(i, 301);
      const x = view.x + ((hash01(i, 302) * view.width + Math.sin(now * 0.8 + i) * (snow ? 8 : 20) + now * (snow ? 4 : 14)) % view.width + view.width) % view.width;
      const y = view.y + ((hash01(i, 303) * view.height + now * fall) % view.height);
      if (snow) g.fillStyle(0xffffff, 0.75).fillRect(Math.round(x), Math.round(y), 1.5, 1.5);
      else g.fillStyle(hash01(i, 304) < 0.5 ? 0xc0672b : 0xdc8a3a, 0.9).fillRect(Math.round(x), Math.round(y), 2, 1);
    }
  }

  /** Les fenêtres s'allument quand quelqu'un est chez lui (fiche 0044). */
  lightWindows(lit: ReadonlySet<number>): void {
    for (const [home, h] of this.houses) {
      if (h.getData('lived')) h.setTexture(`house${h.getData('side') as string}${lit.has(home) ? '-lit' : ''}`);
    }
  }

  /** Le lac : sa couleur et ses poissons disent son niveau ; l'hiver, il gèle. */
  drawLake(level: number): void {
    const map = this.map;
    const now = this.scene.time.now / 1000;
    const l = Math.max(0, Math.min(1, level));
    const frost = Math.round(this.frost * 50) / 50;
    if (Math.abs(l - this.drawnLake.level) > 0.002 || this.drawnLake.frost !== frost) {
      this.drawnLake = { level: l, frost };
      const g = this.lakeGfx;
      g.clear();
      const blend = (a: number, b: number, k: number) => {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(a), Phaser.Display.Color.ValueToColor(b), 100, Math.round(100 * k));
        return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
      };
      // L'eau selon le niveau, puis la glace qui la couvre en fondu quand vient l'hiver.
      const water = blend(blend(PALETTE.waterLow, PALETTE.water, l), PALETTE.ice, frost);
      g.fillStyle(water, 1).fillPoints(this.shorePoints, true);
      g.fillRect(map.spillway.channel.x, map.spillway.channel.y, map.spillway.channel.width, map.spillway.channel.height);
      if (frost > 0) {
        // Des fêlures dans la glace.
        g.lineStyle(1, PALETTE.iceDark, frost);
        for (let i = 0; i < 26; i++) {
          const a = 2 * Math.PI * hash01(i, 91);
          const p = polar(map, a, map.lakeRadius * (0.2 + 0.65 * hash01(i, 92)));
          const b = a + (hash01(i, 93) - 0.5) * 1.4;
          g.lineBetween(p.x, p.y, p.x + 22 * Math.cos(b), p.y + 22 * Math.sin(b));
        }
      }
      if (frost < 1) g.fillStyle(PALETTE.waterDeep, 0.3 * (1 - frost)).fillEllipse(map.center.x - 20, map.center.y - 30, map.lakeRadius * 1.1, map.lakeRadius * 0.9);
    }
    this.drawBirds(level, now);
    // Reflets et poissons qui bougent doucement ; sous la glace, on ne les voit plus.
    const glints = this.glintGfx;
    glints.clear();
    const visible = this.frost >= 0.5 ? 0 : lakeFish(level);
    this.fish.forEach((f, i) => {
      const a = 2 * Math.PI * hash01(i, 21) + now * (0.03 + 0.03 * hash01(i, 23));
      const p = polar(map, a, map.lakeRadius * (0.15 + 0.65 * hash01(i, 22)));
      const inIslet = ((p.x - map.islet.x) / (map.islet.rx * 1.3)) ** 2 + ((p.y - map.islet.y) / (map.islet.ry * 1.3)) ** 2 < 1;
      f.setPosition(p.x, p.y).setRotation(a + Math.PI / 2).setVisible(i < visible && !inIslet);
    });
    if (this.frost >= 1) return;
    for (let i = 0; i < 24; i++) {
      const a = 2 * Math.PI * hash01(i, 71);
      const p = polar(map, a, map.lakeRadius * 0.85 * Math.sqrt(hash01(i, 72)));
      glints.fillStyle(PALETTE.waterLight, 0.35 * (1 - this.frost)).fillRect(Math.round(p.x + Math.sin(now * 0.6 + i) * 6), Math.round(p.y), 10 + (i % 3) * 4, 1);
    }
  }

  /**
   * Les oiseaux pêcheurs : chacun tourne au-dessus du lac en battant des ailes. Leur nombre suit le niveau du lac ; leur
   * taille ne dépend pas du zoom, pour qu'on les compte aussi quand la caméra montre tout le village.
   */
  private drawBirds(level: number, now: number): void {
    const g = this.birdGfx;
    g.clear();
    const map = this.map;
    const n = lakeBirds(level);
    const zoom = Math.max(0.05, this.mainCamera().zoom);
    const size = 5 / zoom;
    const width = Math.max(1, 1.6 / zoom);
    for (let i = 0; i < Math.min(n, LAKE_BIRDS); i++) {
      const dir = hash01(i, 61) < 0.5 ? -1 : 1;
      const a = 2 * Math.PI * hash01(i, 62) + dir * now * (0.08 + 0.06 * hash01(i, 63));
      const r = map.lakeRadius * (0.3 + 0.55 * hash01(i, 64));
      const p = polar(map, a, r);
      const flap = Math.sin(now * (5 + 2 * hash01(i, 65)) + i) * 0.6;
      g.lineStyle(width, PALETTE.outline, 0.9);
      g.lineBetween(p.x - size, p.y - size * (0.4 + flap * 0.5), p.x, p.y);
      g.lineBetween(p.x, p.y, p.x + size, p.y - size * (0.4 + flap * 0.5));
    }
  }

  /** Le grenier : des caisses devant la porte, et le nombre de poissons écrit au-dessus du toit. */
  drawGranary(fish: number, villageNeed: number): void {
    const n = granaryCrates(fish, villageNeed);
    if (this.crates.length !== n) {
      for (const c of this.crates) c.destroy();
      this.crates = [];
      const g = this.map.granary;
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / 6);
        const col = i % 6;
        const x = g.x + g.width / 2 + (col - 2.5) * 13 + (row % 2) * 6;
        const y = g.y + g.height + 12 + row * 9;
        this.crates.push(this.scene.add.image(x, y, 'crate').setOrigin(0.5, 1).setDepth(y));
      }
    }
    this.granaryLabel.setText(tr('hud.granary', { n: Math.round(fish) }));
  }

  get granaryText(): Phaser.GameObjects.Text {
    return this.granaryLabel;
  }

  makeBody(id: number, isPlayer: boolean): Body {
    const s = this.scene;
    const look = villagerLook(id);
    const boat = s.add.image(0, 0, 'boat').setVisible(false);
    const shadow = s.add.image(0, 1, 'shadow');
    const hover = s.add.image(0, 1, 'hover-ring').setVisible(false);
    const body = s.add.image(0, 1, 'body-0').setOrigin(0.5, 1).setTint(isPlayer ? PALETTE.player : look.tunic);
    const head = s.add.image(0, 1, 'head').setOrigin(0.5, 1).setTint(look.skin);
    const hair = s.add.image(0, 1, 'hair').setOrigin(0.5, 1).setTint(look.hair);
    const eye = s.add.image(0, -27, 'eye').setVisible(false);
    const mark = s.add.image(isPlayer ? 0 : 8, isPlayer ? -30 : -24, isPlayer ? 'player-mark' : 'sanction-mark').setVisible(isPlayer);
    const carried = s.add.image(8, -8, 'basket').setVisible(false);
    const rod = s.add.graphics();
    const root = s.add.container(0, 0, [hover, shadow, body, head, hair, carried, rod, eye, mark]);
    root.setSize(16, 24);
    if (!isPlayer && this.onPick) {
      const pick = this.onPick;
      // Une zone plus large que le personnage, pour le toucher du doigt sans viser.
      root.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-14, -30, 28, 34), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      root.on('pointerdown', () => pick(id));
      // Au survol, un anneau clair à ses pieds : on peut lui parler.
      root.on('pointerover', () => hover.setVisible(true));
      root.on('pointerout', () => hover.setVisible(false));
    }
    return { root, body, head, hair, eye, mark, carried, rod, boat, last: { x: 0, y: 0 }, facing: 1 };
  }

  /** Place un personnage, l'anime (marche, barque ou glace), et dessine sa canne s'il pêche. */
  animate(b: Body, pose: Pose, time: number): void {
    const dx = pose.x - b.last.x;
    if (Math.abs(dx) > 0.05) b.facing = dx < 0 ? -1 : 1;
    b.last = { x: pose.x, y: pose.y };
    b.root.setPosition(Math.round(pose.x), Math.round(pose.y));
    b.root.setDepth(pose.y);
    const inBoat = pose.afloat && !this.winter;
    b.boat.setVisible(inBoat).setPosition(Math.round(pose.x), Math.round(pose.y) + 1).setDepth(pose.y - 0.5);
    if (inBoat) b.boat.setRotation(Math.abs(dx) > 0.05 || Math.abs(pose.y - b.boat.y) > 0.5 ? Math.atan2(pose.y - b.boat.y, dx) : b.boat.rotation);
    const frame = pose.moving && !inBoat && Math.floor(time / 140) % 2 === 1 ? 1 : 0;
    b.body.setTexture(`body-${frame}`).setFlipX(b.facing < 0);
    // En marchant, la tête monte d'un pixel une image sur deux ; en barque, on rame et on oscille doucement.
    const bob = inBoat ? Math.round(Math.sin(time / 300)) : frame === 1 ? -1 : 0;
    b.head.setY(1 + bob);
    b.hair.setY(1 + bob).setFlipX(b.facing < 0);
    b.rod.clear();
    if (pose.fishing) {
      // La canne pointe vers le large, la ligne tremble un peu.
      const dir = this.map.center.x < pose.x ? -1 : 1;
      const wobble = Math.sin(time / 300) * 1.5;
      b.rod.lineStyle(1, PALETTE.woodDark, 1).lineBetween(4 * dir, -10, 14 * dir, -20);
      b.rod.lineStyle(1, 0xf4f0e0, 0.7).lineBetween(14 * dir, -20, 20 * dir, -6 + wobble);
    }
  }

  /** Vrai sur le plancher de la cabane d'une maison. */
  onDeck(p: Point, home: number): boolean {
    const c = cabinPoint(this.map, home);
    return Math.hypot(p.x - c.x, p.y - c.y) < 14;
  }

  /**
   * Les villageois à l'instant t de la saison. `walking` faux : chacun reste devant chez lui (vitesse ×32). Pendant une
   * journée vécue, ceux qui sont rentrés chez eux ne se voient plus, et leur fenêtre s'allume (fiche 0044) ; renvoie
   * les maisons où quelqu'un est à l'intérieur.
   */
  drawVillagers(walkers: Walker[], t: number, walking: boolean): Set<number> {
    const live = new Set<number>();
    const insideHomes = new Set<number>();
    const time = this.scene.time.now;
    const afloatHomes = new Set<number>();
    const fishingHomes = new Set<number>();
    const maxStep = (VILLAGER_MAX_SPEED * Math.min(100, Math.max(0, time - this.lastDraw))) / 1000;
    this.lastDraw = time;
    for (const w of walkers) {
      live.add(w.id);
      let b = this.bodies.get(w.id);
      if (!b) {
        b = this.makeBody(w.id, false);
        this.bodies.set(w.id, b);
      }
      const pose = w.at
        ? { x: w.at.x, y: w.at.y, moving: false, fishing: false, afloat: false }
        : walking
          ? walkPose(this.map, w.home, w.id, w.role, t)
          : { ...walkPose(this.map, w.home, w.id, w.role, 1), moving: false, fishing: false };
      // Pendant une journée vécue, personne ne va plus vite que `VILLAGER_MAX_SPEED` ; sinon, chacun est chez lui.
      const was = this.shown.get(w.id);
      if (walking && was && !w.at) {
        const d = Math.hypot(pose.x - was.x, pose.y - was.y);
        if (d > maxStep && d < 600) {
          pose.x = was.x + ((pose.x - was.x) * maxStep) / d;
          pose.y = was.y + ((pose.y - was.y) * maxStep) / d;
          pose.moving = true;
          pose.fishing = false;
          pose.afloat = onWater(this.map, pose);
        }
      }
      this.shown.set(w.id, { x: pose.x, y: pose.y });
      // Rentré chez lui : on ne le voit plus, sa fenêtre est allumée.
      const inside = walking && !w.at && walkInside(this.map, w.home, w.id, w.role, t);
      b.root.setVisible(!inside);
      if (b.root.input) b.root.input.enabled = !inside;
      if (inside) {
        insideHomes.add(w.home);
        b.boat.setVisible(false);
        continue;
      }
      // Sur sa cabane, on se tient sur le plancher : pas de barque.
      if (this.onDeck(pose, w.home)) pose.afloat = false;
      b.root.setScale(w.role === 'child' ? 0.75 : 1);
      this.animate(b, pose, time + w.id * 37);
      b.eye.setVisible(!!w.observed);
      b.mark.setVisible(w.marked);
      if (pose.afloat) afloatHomes.add(w.home);
      if (pose.fishing) fishingHomes.add(w.home);
      // Le panier de poisson, entre la pêche et le grenier ; puis, au grenier, ce qu'il dépose sur son surplus.
      const gift = w.role === 'adult' ? w.gift : null;
      b.carried.setVisible(walking && !!gift && gift.deposited >= 0.5 && hasFished(w.id, t) && !hasGiven(this.map, w.home, t));
      if (walking && gift && atGranary(this.map, w.home, t) && !this.floated.has(w.id)) {
        this.floated.add(w.id);
        // Ce qu'il dépose, en poissons (rien s'il ne dépose rien).
        if (gift.deposited >= 0.5) this.floatText(pose.x, pose.y - 26, `+${Math.round(gift.deposited)}`);
      }
    }
    for (const [id, b] of this.bodies) {
      if (live.has(id)) continue;
      destroyBody(b);
      this.bodies.delete(id);
      this.shown.delete(id);
    }
    for (const [h, boat] of this.boats) boat.setVisible(!this.winter && this.lived.has(h) && !afloatHomes.has(h));
    if (this.playerFishingHome !== null) fishingHomes.add(this.playerFishingHome);
    this.drawLines(fishingHomes, time);
    return insideHomes;
  }

  /** Les lignes : de la cabane vers le large, seulement quand quelqu'un y pêche (fiche 0044) ; le flotteur danse. */
  private drawLines(fishing: Set<number>, time: number): void {
    const g = this.lineGfx;
    g.clear();
    for (const [h, b] of this.bobbers) b.setVisible(!this.winter && fishing.has(h));
    if (this.winter) return;
    for (const h of fishing) {
      const c = cabinPoint(this.map, h);
      const e = lineEndPoint(this.map, h);
      const bob = Math.sin(time / 200 + h) * 1.5;
      g.lineStyle(1, 0xf4f0e0, 0.8).lineBetween(c.x, c.y, e.x, e.y + bob);
      this.bobbers.get(h)?.setPosition(e.x, e.y + bob);
    }
  }

  floatText(x: number, y: number, text: string, color = '#f6d77a', duration = 2600): void {
    const cam = this.mainCamera();
    if (!cam.worldView.contains(x, y)) return;
    // Au moins 13 pixels à l'écran : vue d'ensemble comprise, où la caméra est loin (fiche 0046).
    const size = Math.max(8, Math.round(13 / cam.zoom));
    const label = this.scene.add.text(x, y, text, { ...TEXT_STYLE, fontSize: `${size}px`, color }).setOrigin(0.5, 1).setDepth(9_500);
    this.onTextCreated(label);
    this.scene.tweens.add({ targets: label, y: y - (14 * size) / 8, alpha: 0, duration, ease: 'Sine.easeOut', onComplete: () => label.destroy() });
  }
}

function destroyBody(b: Body): void {
  b.root.destroy(true);
  b.boat.destroy();
}
