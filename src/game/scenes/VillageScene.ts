/**
 * Le village de l'observateur (fiche 0019), sur le même plan et avec la même journée que la vie à pied (fiche 0031) :
 * la scène lit le moteur à travers la session, ne le modifie jamais, et ne fait que raconter la saison déjà calculée,
 * dans l'ordre des règles : la pêche, les dépôts au grenier, les sanctions, puis les repas et le secours.
 *
 * On voit tout le village ; la molette rapproche, un glisser déplace la vue.
 */
import * as Phaser from 'phaser';
import { isAdult } from '../../sim';
import { GRANARY_WINDOW, LAKE_WINDOW, MEAL_WINDOW, SANCTION_WINDOW, levelAt } from '../core/choreography';
import { NO_WALK_SPEED } from '../core/display';
import { households, villageNeed } from '../core/mapState';
import type { GameSession, SeasonRecord } from '../core/session';
import { buildVillageMap, type VillageMap } from '../core/villageMap';
import { VillageView, type Walker } from './villageView';

export interface VillageBridge {
  session: GameSession;
  /** Villageois dont la fiche est ouverte. */
  selected: number | null;
  /** Appelé à chaque image où au moins une saison a été calculée. */
  onSeasons(records: SeasonRecord[]): void;
  onSelect(id: number): void;
}

/** Rapprochement maximal à la molette. */
const MAX_ZOOM = 3;

export class VillageScene extends Phaser.Scene {
  private readonly bridge: VillageBridge;
  private view!: VillageView;
  private map!: VillageMap;
  private ring!: Phaser.GameObjects.Arc;
  private need = 1;
  private fitZoom = 0;
  private lastFrame: number | null = null;
  private dragged = false;

  constructor(bridge: VillageBridge) {
    super('village');
    this.bridge = bridge;
  }

  create(): void {
    this.view = new VillageView(this, (id) => {
      if (!this.dragged) this.bridge.onSelect(id);
    });
    this.cameras.main.setRoundPixels(true);
    this.ring = this.add.circle(0, 0, 13).setStrokeStyle(2, 0xffffff).setVisible(false).setDepth(9_000);
    this.rebuild();
    this.fit();
    this.scale.on('resize', () => this.fit());

    // La molette rapproche autour du pointeur ; un glisser déplace la vue.
    this.input.on('wheel', (pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      const before = cam.getWorldPoint(pointer.x, pointer.y);
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.88 : 1.14), this.fitZoom, MAX_ZOOM));
      const after = cam.getWorldPoint(pointer.x, pointer.y);
      cam.scrollX += before.x - after.x;
      cam.scrollY += before.y - after.y;
      this.clampView();
    });
    this.input.on('pointerdown', () => (this.dragged = false));
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const dx = pointer.x - pointer.prevPosition.x;
      const dy = pointer.y - pointer.prevPosition.y;
      if (Math.abs(dx) + Math.abs(dy) > 1) this.dragged = true;
      const cam = this.cameras.main;
      cam.scrollX -= dx / cam.zoom;
      cam.scrollY -= dy / cam.zoom;
      this.clampView();
    });
  }

  /** Tout le village dans le cadre. */
  private fit(): void {
    const cam = this.cameras.main;
    // Si l'on voyait tout le village, on continue de le voir tout entier ; sinon on garde le rapprochement.
    const whole = this.fitZoom === 0 || cam.zoom <= this.fitZoom + 1e-6;
    this.fitZoom = Math.min(this.scale.width / this.map.width, this.scale.height / this.map.height);
    cam.setZoom(whole ? this.fitZoom : Phaser.Math.Clamp(cam.zoom, this.fitZoom, MAX_ZOOM));
    if (whole) cam.centerOn(this.map.width / 2, this.map.height / 2);
    this.clampView();
  }

  /** Garde le village dans le cadre : centré là où il est plus petit que la vue, sans en sortir ailleurs. */
  private clampView(): void {
    const cam = this.cameras.main;
    const along = (center: number, view: number, size: number) => (view >= size ? size / 2 : Phaser.Math.Clamp(center, view / 2, size - view / 2));
    const x = along(cam.scrollX + cam.width / 2, cam.width / cam.zoom, this.map.width);
    const y = along(cam.scrollY + cam.height / 2, cam.height / cam.zoom, this.map.height);
    cam.centerOn(x, y);
  }

  /** Le plan, calculé comme pour la vie à pied ; refait quand des maisons s'ajoutent aux bouts de la rive. */
  private rebuild(): void {
    const session = this.bridge.session;
    const size = session.config.size;
    const homes = session.sim.state.villagers.map((v) => v.home);
    this.map = buildVillageMap(Math.min(0, ...homes), Math.max(size - 1, ...homes), size);
    const s = session.sim.state;
    const seasonOfYear = s.season === 0 ? 0 : (s.season - 1) % s.params.seasonsPerYear;
    this.view.build(this.map, seasonOfYear, session.current?.metrics.winter ?? false);
    this.view.syncHouses(households(session.sim));
    this.need = villageNeed(session.sim);
  }

  private mapFits(): boolean {
    for (const v of this.bridge.session.sim.state.villagers) if (v.home < this.map.minHome || v.home > this.map.maxHome) return false;
    return true;
  }

  update(): void {
    // Temps réel écoulé, mesuré ici : le delta de Phaser est lissé et sous-estime les images lentes.
    const now = performance.now();
    const delta = this.lastFrame === null ? 0 : now - this.lastFrame;
    this.lastFrame = now;
    const records = this.bridge.session.tick(delta);
    if (records.length > 0) this.applySeasons(records);
    this.drawFrame();
  }

  /** « Passer 10 ans » : calcul sans animation. */
  skip(years: number): void {
    const records = this.bridge.session.skipYears(years);
    if (records.length > 0) this.applySeasons(records);
    this.drawFrame();
  }

  private applySeasons(records: SeasonRecord[]): void {
    const session = this.bridge.session;
    if (!this.mapFits()) {
      this.rebuild();
      this.fit();
    }
    // Plusieurs saisons dans la même image (×32) : seule la dernière est montrée.
    const last = records[records.length - 1]!;
    const p = session.sim.state.params;
    this.view.setSeason((last.metrics.season - 1) % p.seasonsPerYear, last.metrics.winter);
    this.view.syncHouses(households(session.sim));
    this.need = villageNeed(session.sim);
    this.bridge.onSeasons(records);
  }

  private drawFrame(): void {
    const session = this.bridge.session;
    const state = session.sim.state;
    const walking = session.speed > 0 && session.speed < NO_WALK_SPEED;
    // À ×32, on ne regarde que les niveaux : la saison est montrée finie.
    const t = session.speed >= NO_WALK_SPEED ? 1 : session.progress;
    const sanctionsShown = !walking || t >= SANCTION_WINDOW[0];
    const walkers: Walker[] = state.villagers.map((v) => ({
      id: v.id,
      home: v.home,
      role: !isAdult(v, state.params) ? 'child' : state.chief?.id === v.id ? 'chief' : 'adult',
      marked: sanctionsShown && v.last.sanctionsReceived + v.last.lakeSanctionsReceived > 0,
      gift: v.last.actor ? { deposited: v.last.deposited, surplus: v.last.surplus } : null,
    }));
    const inside = this.view.drawVillagers(walkers, t, walking);

    const current = session.current;
    if (current) {
      const m = current.metrics;
      this.view.drawLake(levelAt(current.lakeBefore, m.lake, t, LAKE_WINDOW));
      // Le grenier se remplit à chaque dépôt, puis nourrit le chef et secourt ceux à qui il manque de quoi manger.
      const filled = current.granaryBefore + m.deposited;
      const granary = t < MEAL_WINDOW[0] ? levelAt(current.granaryBefore, filled, t, GRANARY_WINDOW) : levelAt(filled, m.granary, t, MEAL_WINDOW);
      this.view.drawGranary(granary, this.need);
    } else {
      this.view.drawLake(state.lakeCapacity > 0 ? state.lakeStock / state.lakeCapacity : 0);
      this.view.drawGranary(state.granary, this.need);
    }
    this.view.lightWindows(inside);

    const selected = this.bridge.selected === null ? undefined : this.view.bodies.get(this.bridge.selected);
    this.ring.setVisible(selected !== undefined);
    if (selected) this.ring.setPosition(selected.root.x, selected.root.y - 10);
  }
}
