import { describe, expect, it } from 'vitest';
import { Simulation, type SimConfig } from '../../sim';
import { SEASON_MS, SKIP_YEARS } from './display';
import { GameSession } from './session';

const CONFIG: SimConfig = {
  seed: 7,
  size: 30,
  composition: {
    mode: 'twoGroups',
    shareA: 0.15,
    groupA: { disposition: 0, influence: 0 },
    groupB: { disposition: 0.6, influence: 0.7 },
  },
};

/** Fait tourner une session à la vitesse donnée, image par image, jusqu'à la saison voulue. */
function playUntil(session: GameSession, season: number, frameMs = 16): void {
  while (session.sim.state.season < season && !session.ended) session.tick(frameMs);
}

describe('le temps du jeu', () => {
  it('passer 10 ans donne exactement le même état que laisser tourner à ×32', () => {
    const skipped = new GameSession(CONFIG, null);
    skipped.skipYears(SKIP_YEARS);

    const played = new GameSession(CONFIG, null);
    played.speed = 32;
    playUntil(played, SKIP_YEARS * 4);

    const reference = new Simulation(CONFIG);
    reference.runYears(SKIP_YEARS);

    expect(skipped.sim.state).toEqual(reference.state);
    expect(played.sim.state).toEqual(reference.state);
  });

  it('changer de vitesse en cours de partie ne change pas la partie', () => {
    const varied = new GameSession(CONFIG, null);
    const speeds = [1, 4, 0, 32, 1] as const;
    let i = 0;
    while (varied.sim.state.season < 20) {
      varied.speed = speeds[i++ % speeds.length]!;
      varied.tick(SEASON_MS * 0.7);
    }
    const reference = new Simulation(CONFIG);
    reference.run(varied.sim.state.season);
    expect(varied.sim.state).toEqual(reference.state);
  });

  it('en pause, aucune saison n’est calculée', () => {
    const session = new GameSession(CONFIG, null);
    session.speed = 0;
    expect(session.tick(10_000)).toEqual([]);
    expect(session.sim.state.season).toBe(0);
  });

  it('la première saison commence dès qu’on lance le temps', () => {
    const session = new GameSession(CONFIG, null);
    const records = session.tick(16);
    expect(records).toHaveLength(1);
    expect(session.current?.metrics.season).toBe(1);
    expect(session.progress).toBeGreaterThan(0);
    expect(session.progress).toBeLessThan(0.01);
  });

  it('une longue absence ne calcule qu’un nombre borné de saisons par image', () => {
    const session = new GameSession(CONFIG, null);
    session.speed = 32;
    session.tick(16);
    expect(session.tick(60_000).length).toBeLessThanOrEqual(8);
  });

  it('la partie s’arrête à la durée choisie, même en passant des années', () => {
    const session = new GameSession(CONFIG, 5);
    session.skipYears(SKIP_YEARS);
    expect(session.sim.state.season).toBe(5 * 4);
    expect(session.ended).toBe('duration');
    expect(session.skipYears(SKIP_YEARS)).toEqual([]);
  });

  it('la partie s’arrête quand le village s’éteint', () => {
    // Personne ne mange à sa faim : le village meurt vite.
    const session = new GameSession({ ...CONFIG, params: { maxCatch: 1 } }, null);
    session.skipYears(50);
    expect(session.sim.state.extinct).toBe(true);
    expect(session.ended).toBe('extinct');
  });

  it('naissances et morts de la saison sont repérées', () => {
    const session = new GameSession(CONFIG, null);
    const records = session.skipYears(30);
    const born = records.reduce((n, r) => n + r.born.length, 0);
    const died = records.reduce((n, r) => n + r.died.length, 0);
    expect(born).toBe(records.reduce((n, r) => n + r.metrics.births, 0));
    expect(died).toBe(records.reduce((n, r) => n + r.metrics.deaths, 0));
  });
});

describe('ce que l’observateur voit d’une saison', () => {
  it('le grenier et le lac avant la saison, pour l’animation', () => {
    const session = new GameSession(CONFIG, null);
    const [first] = session.skipYears(1);
    expect(first?.granaryBefore).toBe(0);
    expect(first?.lakeBefore).toBe(1);
    const records = session.skipYears(1);
    const last = records.at(-1)!;
    const previous = records.at(-2)!;
    expect(last.granaryBefore).toBeCloseTo(previous.metrics.granary, 10);
    expect(last.lakeBefore).toBeCloseTo(previous.metrics.lake, 10);
  });

  it('la fiche d’un villageois garde ses saisons de pêche', () => {
    const session = new GameSession(CONFIG, null);
    session.skipYears(2);
    const someone = session.sim.state.villagers.find((v) => v.last.actor)!;
    const recent = session.recentSeasons(someone.id);
    expect(recent.length).toBeGreaterThan(0);
    expect(recent.length).toBeLessThanOrEqual(4);
    expect(recent.at(-1)?.caught).toBeCloseTo(someone.last.caught, 10);
  });
});

describe('séparation du rendu', () => {
  it('la logique du jeu n’importe ni Phaser ni le DOM', () => {
    const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(sources).length).toBeGreaterThan(3);
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/from ['"]phaser['"]|\bdocument\.|\bwindow\./);
    }
  });
});
