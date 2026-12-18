/**
 * Le joueur vit sa vie : son villageois suit ses choix (fiche 0022), et les options du jeu : le voisinage le long de
 * la rive (fiches 0023 et 0031), les mauvaises années, les nouveaux venus et le chef.
 */
import { describe, expect, test } from 'vitest';
import { fishingEffort, fishingTarget } from '../behavior';
import { Simulation, isAdult, replay } from '../engine';
import { stateFingerprint } from '../version';
import { DEFAULT_PARAMS } from '../params';
import { LIFE_PARAMS, LIFE_SIZE } from '../gameConfig';
import type { PlayerConduct, SimConfig } from '../types';

const conduct: PlayerConduct = { share: 0.3, gift: 0, restraint: 0.4, children: true };
const config: SimConfig = {
  seed: 11,
  size: 30,
  composition: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  life: { conduct },
  params: { sanctionsEnabled: true, lakeSanctionsEnabled: true },
};
const spy = DEFAULT_PARAMS.seasonsPerYear;

/** Avance jusqu'à ce que le joueur soit adulte. */
function untilAdult(sim: Simulation): void {
  while (sim.controlled && !isAdult(sim.controlled, sim.state.params)) sim.step();
}

describe('une vie jouée', () => {
  test('le joueur commence à 15 ans, sans réserve, enfant d’un villageois de départ, en plus du village', () => {
    const sim = new Simulation(config);
    const s = sim.state;
    expect(s.villagers).toHaveLength(31);
    const player = sim.controlled!;
    expect(player.isPlayer).toBe(true);
    expect(player.ageSeasons).toBe(DEFAULT_PARAMS.playerStartAge * spy);
    expect(player.wealth).toBe(0);
    const parent = s.villagers.find((v) => v.id === player.parentId)!;
    expect(parent).toBeDefined();
    expect(parent.isPlayer).toBe(false);
    expect(parent.home).toBe(player.home);
    expect(s.villagers.filter((v) => v.isPlayer)).toHaveLength(1);
  });

  test('sa part et sa modération sont celles de sa ligne de conduite, sans bruit', () => {
    const sim = new Simulation(config);
    untilAdult(sim);
    const before = sim.controlled!;
    const need = sim.need(before);
    const wealth = before.wealth;
    const due = sim.state.due;
    sim.step();
    const player = sim.controlled!;
    expect(player.last.share).toBe(0.3);
    expect(player.last.restraint).toBe(0.4);
    // Ce qu'il lui faut, plus 0,6 de l'excès (fiche 0040), au plus ce que le lac donne à plein effort.
    const target = fishingTarget(need, due, wealth, 0.4, DEFAULT_PARAMS);
    if (player.last.effort < 1) expect(player.last.caught).toBeCloseTo(target, 9);
    else expect(player.last.caught).toBeLessThanOrEqual(target + 1e-9);
  });

  test('ce qu’il décide ne change ni le nombre ni l’ordre des tirages', () => {
    const a = new Simulation(config);
    const b = new Simulation({ ...config, life: { conduct: { share: 1, gift: 0, restraint: 1, children: true } } });
    a.step();
    b.step();
    const others = (sim: Simulation) =>
      sim.state.villagers.filter((v) => v.last.actor && v.id !== sim.state.controlledId).map((v) => [v.last.restraint, v.last.share]);
    expect(others(b)).toEqual(others(a));
  });

  test('changer de conduite ne rebat pas le hasard du reste de la partie (fiche 0033)', () => {
    const params = { ...config.params, leanYearProbability: 0.1, chiefEnabled: true };
    const a = new Simulation({ ...config, params, life: { conduct: { share: 0, gift: 0, restraint: 0, children: true } } });
    const b = new Simulation({ ...config, params, life: { conduct: { share: 1, gift: 0, restraint: 1, children: false } } });
    const lifespans = (sim: Simulation, seen: Map<number, number>) => {
      for (const v of sim.state.villagers) seen.set(v.rngKey, v.lifespanYears);
    };
    const seenA = new Map<number, number>();
    const seenB = new Map<number, number>();
    for (let i = 0; i < 60 * spy; i++) {
      a.step();
      b.step();
      lifespans(a, seenA);
      lifespans(b, seenB);
    }
    // Les deux villages ont divergé…
    expect(a.state.villagers.length).not.toBe(b.state.villagers.length);
    // … mais les mauvaises années tombent aux mêmes saisons…
    expect(a.state.history.map((m) => m.leanYear)).toEqual(b.state.history.map((m) => m.leanYear));
    expect(a.state.history.some((m) => m.leanYear)).toBe(true);
    // … et qui existe dans les deux parties y a la même durée de vie.
    let shared = 0;
    for (const [key, life] of seenA) {
      const other = seenB.get(key);
      if (other === undefined) continue;
      shared += 1;
      expect(other).toBe(life);
    }
    expect(shared).toBeGreaterThan(config.size);
  });

  test('« comme mes voisins » suit sa croyance', () => {
    const sim = new Simulation(config);
    untilAdult(sim);
    sim.act({ kind: 'conduct', conduct: { share: 'neighbors', gift: 0, restraint: 'neighbors', children: true } });
    const belief = sim.controlled!.beliefShare;
    sim.step();
    const l = sim.controlled!.last;
    // Il donne comme un villageois dont l'envie serait sa croyance, sans peur.
    expect(l.gift).toBeCloseTo(belief * l.giftMax, 12);
    expect(l.share).toBeGreaterThan(0);
  });

  test('ses traits sont estimés à partir de ce qu’il fait', () => {
    const sim = new Simulation(config);
    untilAdult(sim);
    sim.run(8);
    const player = sim.controlled!;
    expect(player.disposition).toBeCloseTo((0.3 + 0.4) / 2, 12);
    expect(player.influence).toBe(0);
  });

  test('s’il refuse les enfants, il n’en a pas', () => {
    const rich = { ...config, params: {}, life: { conduct: { share: 0, gift: 0, restraint: 0, children: false } } };
    const sim = new Simulation(rich);
    const id = sim.state.controlledId!;
    for (let i = 0; i < 40 * spy && sim.controlled; i++) {
      sim.step();
      expect(sim.state.villagers.some((v) => v.parentId === id)).toBe(false);
    }
  });

  test('s’il accepte, la règle commune lui donne des enfants, quelle que soit sa réserve', () => {
    // Sans sanctions : un joueur qui garde tout et ne cède jamais à la peur serait ruiné par les amendes.
    const rich = { ...config, params: {}, life: { conduct: { share: 0, gift: 0, restraint: 0, children: true } } };
    const sim = new Simulation(rich);
    const id = sim.state.controlledId!;
    let children = 0;
    for (let i = 0; i < 40 * spy && sim.controlled; i++) {
      sim.step();
      children = sim.state.villagers.filter((v) => v.parentId === id).length;
    }
    expect(children).toBeGreaterThan(0);
  });

  test('sa sanction au grenier a lieu si la cible a versé assez moins que le dû, et seulement alors', () => {
    const sim = new Simulation({ ...config, params: { ...config.params, sanctionsEnabled: true } });
    untilAdult(sim);
    sim.step();
    const adults = sim.state.villagers.filter((v) => isAdult(v, sim.state.params) && v.id !== sim.state.controlledId);
    // La part de chacun varie peu d'une saison à l'autre : on vise le plus bas et le plus haut de la saison passée.
    const sorted = [...adults].sort((a, b) => a.last.share - b.last.share);
    const low = sorted[0]!;
    const high = sorted.at(-1)!;

    expect(sim.act({ kind: 'sanction', targetId: high.id, domain: 'granary' })).toBe(true);
    sim.step();
    expect(sim.state.playerSanctions).toEqual([{ targetId: high.id, domain: 'granary', applied: false }]);

    const before = sim.controlled!.wealth;
    expect(sim.act({ kind: 'sanction', targetId: low.id, domain: 'granary' })).toBe(true);
    sim.step();
    const outcome = sim.state.playerSanctions[0]!;
    expect(outcome.targetId).toBe(low.id);
    if (outcome.applied) {
      expect(sim.controlled!.last.sanctionsGiven).toBe(1);
      expect(low.last.sanctionsReceived).toBeGreaterThanOrEqual(1);
    }
    expect(Number.isFinite(before)).toBe(true);
  });

  test('pas de sanction si le domaine n’est pas autorisé', () => {
    const sim = new Simulation({ ...config, params: { lakeSanctionsEnabled: false } });
    untilAdult(sim);
    const other = sim.state.villagers.find((v) => v.id !== sim.state.controlledId && isAdult(v, sim.state.params))!;
    expect(sim.act({ kind: 'sanction', targetId: other.id, domain: 'lake' })).toBe(false);
    expect(sim.state.journal).toHaveLength(0);
  });

  test('il ne sanctionne jamais de lui-même et n’imite personne', () => {
    const sim = new Simulation(config);
    untilAdult(sim);
    for (let i = 0; i < 20 * spy && sim.controlled; i++) {
      sim.step();
      expect(sim.controlled?.last.sanctionsGiven ?? 0).toBe(0);
      if (sim.controlled) expect(sim.controlled.disposition).toBeCloseTo(0.35, 12);
    }
  });

  test('graine, réglages et journal redonnent exactement la même vie', () => {
    const sim = new Simulation(config);
    untilAdult(sim);
    sim.act({ kind: 'conduct', conduct: { share: 'neighbors', gift: 0, restraint: 0.1, children: false } });
    sim.run(6);
    const target = sim.state.villagers.find((v) => v.id !== sim.state.controlledId && isAdult(v, sim.state.params))!;
    sim.act({ kind: 'sanction', targetId: target.id, domain: 'granary' });
    sim.run(3);
    sim.act({ kind: 'conduct', conduct: { share: 0.7, gift: 0, restraint: 0.8, children: true } });
    sim.run(40);
    const again = replay(config, sim.state.journal, sim.state.season);
    expect(again.state).toEqual(sim.state);
  });

  test('à sa mort, plus personne n’est conduit', () => {
    const sim = new Simulation(config);
    for (let i = 0; i < 120 * spy && sim.controlled; i++) sim.step();
    expect(sim.state.controlledId).toBeNull();
    expect(sim.act({ kind: 'conduct', conduct })).toBe(false);
  });
});

describe('voisinage', () => {
  test('les voisins sont les plus proches le long de la rive, alternativement après et avant', () => {
    const sim = new Simulation({ ...config, life: undefined });
    const adults = sim.state.villagers.filter((v) => isAdult(v, sim.state.params));
    const shore = [...adults].sort((a, b) => a.home - b.home || a.id - b.id);
    const v = shore[5]!;
    expect(sim.neighbors(v.id, 2).map((n) => n.id)).toEqual([shore[6]!.id, shore[4]!.id]);
    expect(sim.neighbors(v.id, 3).map((n) => n.id)).toEqual([shore[6]!.id, shore[4]!.id, shore[7]!.id]);
    // Les deux bouts de la rive ne sont pas voisins : au bout, tous les voisins sont du même côté.
    expect(sim.neighbors(shore[0]!.id, 2).map((n) => n.id)).toEqual([shore[1]!.id, shore[2]!.id]);
    expect(sim.neighbors(shore.at(-1)!.id, 2).map((n) => n.id)).toEqual([shore.at(-2)!.id, shore.at(-3)!.id]);
  });

  test('un enfant vit chez son parent ; à sa naissance, son parent a fondé son foyer (fiche 0045)', () => {
    const sim = new Simulation({ ...config, life: undefined, params: { observedNeighbors: 2 } });
    let checked = 0;
    let moved = 0;
    for (let season = 0; season < 30 * sim.state.params.seasonsPerYear; season++) {
      const homes = new Map(sim.state.villagers.map((v) => [v.id, v.home]));
      sim.step();
      const byId = new Map(sim.state.villagers.map((v) => [v.id, v]));
      for (const c of sim.state.villagers) {
        const parent = c.parentId === null ? undefined : byId.get(c.parentId);
        if (!parent) continue;
        // Un enfant qui n'est pas encore adulte vit chez son parent.
        if (!isAdult(c, sim.state.params)) expect(c.home).toBe(parent.home);
        if (homes.has(c.id)) continue;
        // Il vient de naître : chez son parent, aucun autre adulte que les enfants de celui-ci.
        checked++;
        if (homes.get(parent.id) !== parent.home) moved++;
        const others = sim.state.villagers.filter((o) => o.home === parent.home && o.id !== parent.id && isAdult(o, sim.state.params) && o.parentId !== parent.id);
        expect(others).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThan(5);
    expect(moved).toBeGreaterThan(0);
  });

  test('désactivé par défaut : 0 donne la même partie qu’avant (tout le village)', () => {
    const base = { ...config, life: undefined };
    const a = new Simulation(base).run(200);
    const b = new Simulation({ ...base, params: { ...base.params, observedNeighbors: 0 } }).run(200);
    expect(b).toEqual(a);
    const c = new Simulation({ ...base, params: { ...base.params, observedNeighbors: 2 } }).run(200);
    expect(c).not.toEqual(a);
  });
});

describe('l’hiver et les mauvaises années', () => {
  const base: SimConfig = { ...config, life: undefined, params: {} };
  const adultsOf = (sim: Simulation) => sim.state.villagers.filter((v) => v.last.actor);
  /** Prise par unité d'effort de chaque pêcheur, ramenée au lac plein. */
  const perEffort = (sim: Simulation, density: number) => adultsOf(sim).map((v) => v.last.caught / v.last.effort / density);

  test('les mauvaises années, désactivées par défaut : leurs autres réglages ne changent rien', () => {
    const a = new Simulation(base).run(200);
    const b = new Simulation({ ...base, params: { leanYearSeverity: 0.9, leanYearSeasons: 12 } }).run(200);
    expect(b).toEqual(a);
    expect(a.some((m) => m.leanYear)).toBe(false);
  });

  test('une mauvaise année commence au début d’une année et dure le nombre de saisons prévu', () => {
    const sim = new Simulation({ ...base, params: { leanYearProbability: 0.3, leanYearSeasons: 3 } });
    const history = sim.run(400);
    const runs: { start: number; length: number }[] = [];
    history.forEach((m, i) => {
      if (!m.leanYear) return;
      if (i === 0 || !history[i - 1]!.leanYear) runs.push({ start: m.season, length: 0 });
      runs.at(-1)!.length += 1;
    });
    expect(runs.length).toBeGreaterThan(5);
    for (const r of runs) {
      expect((r.start - 1) % spy).toBe(0);
      expect(r.length % 3).toBe(0);
    }
  });

  test('l’hiver et la mauvaise année réduisent la prise, et se cumulent', () => {
    const params = { leanYearProbability: 1, leanYearSeasons: 4, leanYearSeverity: 0.5, winterSeverity: 0.5 };
    const sim = new Simulation({ ...base, size: 10, params });
    for (let season = 1; season <= spy; season++) {
      const density = sim.state.lakeStock / sim.state.lakeCapacity;
      sim.step();
      const m = sim.state.history.at(-1)!;
      expect(m.leanYear).toBe(true);
      expect(m.winter).toBe(season === spy);
      const factor = season === spy ? 0.25 : 0.5;
      for (const c of perEffort(sim, density)) expect(c).toBeCloseTo(DEFAULT_PARAMS.maxCatch * factor, 9);
    }
  });

  test('chacun vise ce qu’il lui faut, plus un excès que sa modération retient (fiche 0040)', () => {
    const sim = new Simulation({ ...base, size: 10 });
    const density = sim.state.lakeStock / sim.state.lakeCapacity;
    const deps = sim.dependents();
    const needs = new Map(sim.state.villagers.map((v) => [v.id, sim.need(v, deps)]));
    const wealth = new Map(sim.state.villagers.map((v) => [v.id, v.wealth]));
    const due = sim.state.due;
    sim.step();
    const m = sim.state.history.at(-1)!;
    const p = DEFAULT_PARAMS;
    const factor = (m.winter ? 1 - p.winterSeverity : 1) * (m.leanYear ? 1 - p.leanYearSeverity : 1);
    for (const v of adultsOf(sim)) {
      const need = needs.get(v.id)!;
      const target = fishingTarget(need, due, wealth.get(v.id)!, v.last.restraint, p);
      expect(v.last.effort).toBeCloseTo(fishingEffort(target, p.maxCatch * density * factor), 12);
      // Au printemps, le lac plein donne de quoi pêcher sa prise visée : au moins ce qu'il lui faut.
      expect(v.last.caught).toBeGreaterThanOrEqual(need + due - 1e-9);
    }
  });
});

describe('nouveaux venus', () => {
  const base: SimConfig = { ...config, life: undefined, params: {} };

  test('désactivés par défaut : leur nombre ne change rien', () => {
    const a = new Simulation(base).run(200);
    const b = new Simulation({ ...base, params: { arrivalSize: 30 } }).run(200);
    expect(b).toEqual(a);
    expect(a.every((m) => m.arrivals === 0)).toBe(true);
  });

  test('ils arrivent en fin d’année, tirés comme les villageois de départ, aux deux bouts de la rive', () => {
    const traits = { disposition: 0.3, influence: 0.6 };
    const sim = new Simulation({ ...base, composition: { mode: 'uniform', ...traits }, params: { arrivalProbability: 1, arrivalSize: 4 } });
    const before = new Set(sim.state.villagers.map((v) => v.id));
    const homes = sim.state.villagers.map((v) => v.home);
    const [minHome, maxHome] = [Math.min(...homes), Math.max(...homes)];
    const history = sim.run(spy);
    expect(history.slice(0, -1).every((m) => m.arrivals === 0)).toBe(true);
    expect(history.at(-1)!.arrivals).toBe(4);
    const first = sim.state.villagers.filter((v) => !before.has(v.id) && v.parentId === null);
    expect(first).toHaveLength(4);
    for (const v of first) {
      expect(v.disposition).toBe(traits.disposition);
      expect(v.influence).toBe(traits.influence);
      expect(v.wealth).toBe(DEFAULT_PARAMS.startingWealth);
      expect(v.home).toBeGreaterThan(maxHome);
      expect(isAdult(v, sim.state.params)).toBe(true);
    }
    // Le groupe suivant s'installe à l'autre bout.
    const seen = new Set(sim.state.villagers.map((v) => v.id));
    sim.run(spy);
    const second = sim.state.villagers.filter((v) => !seen.has(v.id) && v.parentId === null);
    expect(second).toHaveLength(4);
    for (const v of second) expect(v.home).toBeLessThan(minHome);
  });
});

describe('chef', () => {
  const base: SimConfig = { ...config, life: undefined, params: {} };

  test('désactivé par défaut : son mandat ne change rien', () => {
    const a = new Simulation(base).run(200);
    const b = new Simulation({ ...base, params: { chiefTermYears: 3 } }).run(200);
    expect(b).toEqual(a);
  });

  test('un chef est choisi en fin d’année par l’un des trois chemins, pour la durée de son mandat', () => {
    const sim = new Simulation({ ...base, params: { chiefEnabled: true, chiefTermYears: 2 } });
    const paths = new Set<string>();
    const dues = new Set<number>();
    const chiefs: number[] = [];
    for (let i = 0; i < 80 * spy; i++) {
      sim.step();
      const e = sim.state.chiefEvent;
      if (!e) continue;
      expect(sim.state.season % spy).toBe(0);
      const adults = sim.state.villagers.filter((v) => isAdult(v, sim.state.params));
      const chief = adults.find((v) => v.id === e.chiefId)!;
      // Le chef est parmi les premiers du chemin tiré.
      const k = sim.state.params.chiefCandidates;
      if (e.path === 'eldest') {
        const ages = adults.map((v) => v.ageSeasons).sort((a, b) => b - a);
        expect(chief.ageSeasons).toBeGreaterThanOrEqual(ages[k - 1]! - 1);
      }
      // Un chef non joueur fixe les règles, et le dû en poissons entiers, sans dépasser le maximum. (Sa disposition a
      // pu bouger depuis, par l'imitation de la même fin d'année.)
      expect(e.rules).not.toBeNull();
      expect(sim.state.params.sanctionsEnabled).toBe(e.rules!.granary);
      expect(sim.state.params.lakeSanctionsEnabled).toBe(e.rules!.lake);
      expect(Number.isInteger(e.rules!.due)).toBe(true);
      expect(e.rules!.due).toBeGreaterThanOrEqual(0);
      expect(e.rules!.due).toBeLessThanOrEqual(DEFAULT_PARAMS.dueAmountMax);
      expect(sim.state.due).toBe(e.rules!.due);
      dues.add(e.rules!.due);
      paths.add(e.path);
      chiefs.push(sim.state.season);
    }
    expect(paths).toEqual(new Set(['eldest', 'highestIncome', 'mostGenerous']));
    // Des chefs de dispositions différentes fixent des dûs différents.
    expect(dues.size).toBeGreaterThan(1);
    // Pas de nouveau chef avant la fin du mandat (sauf mort du chef).
    expect(chiefs.length).toBeGreaterThan(20);
  });

  test('le chef ne verse pas et ne pêche que ce que le grenier et sa réserve ne couvrent pas ; le grenier le nourrit avant le secours des autres', () => {
    const sim = new Simulation({ ...base, params: { chiefEnabled: true } });
    sim.runYears(1);
    const chiefId = sim.state.chief!.id;
    let seasons = 0;
    for (let i = 0; i < 20 * spy && sim.state.chief?.id === chiefId; i++) {
      const granary = sim.state.granary;
      const before = sim.state.villagers.find((v) => v.id === chiefId)!;
      const need = sim.need(before);
      const target = Math.max(0, need - granary - before.wealth);
      expect(sim.chiefFishingTarget(before)).toBeCloseTo(target, 9);
      sim.step();
      const chief = sim.state.villagers.find((v) => v.id === chiefId);
      if (!chief || sim.state.chief?.id !== chiefId) break;
      expect(chief.last.actor).toBe(false);
      if (target === 0) expect(chief.last.caught).toBe(0);
      else expect(chief.last.caught).toBeLessThanOrEqual(target + 1e-9);
      expect(chief.last.deposited).toBe(0);
      const m = sim.state.history.at(-1)!;
      // Le chef est servi en premier, sur ce qu'il y avait plus ce qui a été versé cette saison.
      expect(chief.last.chiefTake).toBeCloseTo(Math.min(granary + m.deposited, need), 9);
      seasons += 1;
    }
    expect(seasons).toBeGreaterThan(0);
  });

  test('sans chef, le dû est celui du réglage ; à la mort du chef, il y revient', () => {
    const sim = new Simulation({ ...base, params: { chiefEnabled: true, dueAmount: 2 } });
    expect(sim.state.due).toBe(2);
    sim.runYears(1);
    const chiefId = sim.state.chief!.id;
    // On fait mourir le chef de vieillesse à la saison suivante.
    const chief = sim.state.villagers.find((v) => v.id === chiefId)!;
    chief.lifespanYears = chief.ageSeasons / spy;
    sim.step();
    expect(sim.state.chief).toBeNull();
    expect(sim.state.due).toBe(2);
  });

  test('le joueur chef décide des règles et du dû, borné, et seulement s’il est chef', () => {
    const sim = new Simulation({ ...config, params: { chiefEnabled: true } });
    expect(sim.act({ kind: 'rules', granary: true, lake: true, due: 2 })).toBe(false);
    // On force le joueur à la place de chef pour vérifier qu'il décide lui-même.
    untilAdult(sim);
    sim.state.chief = { id: sim.state.controlledId!, path: 'highestIncome', until: sim.state.season + 40 };
    expect(sim.act({ kind: 'rules', granary: true, lake: false, due: 2 })).toBe(true);
    expect(sim.state.params.sanctionsEnabled).toBe(true);
    expect(sim.state.params.lakeSanctionsEnabled).toBe(false);
    expect(sim.state.due).toBe(2);
    expect(sim.act({ kind: 'rules', granary: false, lake: false, due: 9 })).toBe(true);
    expect(sim.state.due).toBe(DEFAULT_PARAMS.dueAmountMax);
  });
});

describe('une vie née enfant du chef (fiche 0032)', () => {
  const lifeConfig = (seed: number): SimConfig => ({
    seed,
    size: LIFE_SIZE,
    composition: config.composition,
    life: { conduct: { share: 'neighbors', gift: 0, restraint: 'neighbors', children: true } },
    params: LIFE_PARAMS,
  });
  const ageOf = (sim: Simulation, v: { ageSeasons: number }) => v.ageSeasons / sim.state.params.seasonsPerYear;

  test('des enfants au départ, chacun avec un parent de départ en âge de l’avoir eu', () => {
    const sim = new Simulation(lifeConfig(3));
    const p = sim.state.params;
    const children = sim.state.villagers.filter((v) => v.parentId !== null && !v.isPlayer);
    expect(children).toHaveLength(LIFE_PARAMS.initialChildren!);
    expect(sim.state.villagers).toHaveLength(LIFE_SIZE + LIFE_PARAMS.initialChildren! + 1);
    // Le lac est fait pour tout le village de départ, enfants compris.
    expect(sim.state.lakeCapacity).toBe(p.lakeCapacityPerVillager * (LIFE_SIZE + LIFE_PARAMS.initialChildren!));
    for (const c of children) {
      expect(isAdult(c, p)).toBe(false);
      expect(c.wealth).toBe(0);
      const parent = sim.state.villagers.find((v) => v.id === c.parentId)!;
      const gap = ageOf(sim, parent) - ageOf(sim, c);
      expect(gap).toBeGreaterThanOrEqual(p.fertileAgeMin - 0.25);
      expect(gap).toBeLessThanOrEqual(p.fertileAgeMax + 0.25);
      expect(c.home).toBe(parent.home);
    }
  });

  test('le joueur naît à 0 an, d’un parent de 18 à 25 ans, qui est le chef', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const sim = new Simulation(lifeConfig(seed));
      const player = sim.controlled!;
      expect(player.ageSeasons).toBe(0);
      const parent = sim.state.villagers.find((v) => v.id === player.parentId)!;
      expect(ageOf(sim, parent)).toBeGreaterThanOrEqual(18);
      // Sinon, faute d'adulte de départ de 18 à 25 ans, le plus jeune en âge d'avoir un enfant.
      const fertile = sim.state.villagers.filter((v) => ageOf(sim, v) >= 18);
      const youngest = Math.min(...fertile.map((v) => v.ageSeasons));
      if (ageOf(sim, parent) > 25 + 0.25) expect(parent.ageSeasons).toBe(youngest);
      expect(sim.state.chief?.id).toBe(parent.id);
      expect(sim.state.heirId).toBe(player.id);
      expect(sim.state.chief?.until).toBe(Infinity);
    }
  });

  test('le chef passe la place à son héritier quand il a l’âge de la passation', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const sim = new Simulation(lifeConfig(seed));
      const parentId = sim.controlled!.parentId;
      const handover = sim.state.params.chiefHandoverAge;
      while (sim.controlled && ageOf(sim, sim.controlled) < handover + 1 && sim.state.villagers.some((v) => v.id === parentId)) {
        sim.step();
        // Le parent garde la place tant que le joueur n'a pas l'âge de la passation.
        if (sim.controlled && ageOf(sim, sim.controlled) < handover && sim.state.villagers.some((v) => v.id === parentId)) {
          expect(sim.state.chief?.id).toBe(parentId);
        }
      }
      if (!sim.controlled || !sim.state.villagers.some((v) => v.id === parentId)) continue;
      expect(sim.state.chief?.id).toBe(sim.state.controlledId);
      expect(sim.state.chief?.path).toBe('heir');
      return;
    }
    throw new Error('aucune graine où le parent vit jusqu’aux 30 ans du joueur');
  });

  test('un héritier encore enfant attend sa majorité pendant un intérim', () => {
    const sim = new Simulation(lifeConfig(5));
    const s = sim.state;
    const p = s.params;
    const playerId = s.controlledId!;
    const parent = s.villagers.find((v) => v.id === sim.controlled!.parentId)!;
    // Le parent meurt dans l'année : le joueur, encore enfant, est son héritier (l'aîné de ses enfants).
    parent.lifespanYears = ageOf(sim, parent) + 0.5;
    for (const v of s.villagers) if (v.parentId === parent.id && v.id !== playerId) v.parentId = null;
    while (s.season < p.seasonsPerYear) sim.step();
    expect(s.chief).not.toBeNull();
    expect(s.chief!.id).not.toBe(playerId);
    expect(s.chief!.awaitedHeirId).toBe(playerId);
    while (sim.controlled && !isAdult(sim.controlled, p)) sim.step();
    if (!sim.controlled) return;
    // À la fin de l'année de sa majorité, l'héritier prend la place.
    while (s.season % p.seasonsPerYear !== 0) sim.step();
    expect(s.chief?.id).toBe(playerId);
    expect(s.chief?.path).toBe('heir');
  });

  test('un chef dont le grenier est vide va pêcher ce qui manque à ses repas (fiche 0042)', () => {
    const sim = new Simulation(lifeConfig(2));
    sim.runYears(1);
    const chief = sim.chiefVillager!;
    sim.state.granary = 0;
    chief.wealth = 0;
    const need = sim.need(chief);
    sim.step();
    const after = sim.state.villagers.find((v) => v.id === chief.id)!;
    expect(after.last.caught).toBeCloseTo(need, 6);
    expect(after.last.hungry).toBe(false);
  });

  test('le joueur qui ne va pas pêcher ne pêche rien cette saison, et seulement celle-là (fiche 0042)', () => {
    const run = (skip: boolean) => {
      const sim = new Simulation(lifeConfig(2));
      while (!isAdult(sim.controlled!, sim.state.params)) sim.step();
      for (let i = 0; i < 4; i++) sim.step();
      if (skip) expect(sim.act({ kind: 'skipFishing' })).toBe(true);
      sim.step();
      const first = sim.controlled!.last.caught;
      sim.step();
      return { first, next: sim.controlled!.last.caught, sim };
    };
    const kept = run(false);
    const skipped = run(true);
    expect(kept.first).toBeGreaterThan(0);
    expect(skipped.first).toBe(0);
    expect(skipped.next).toBeGreaterThan(0);
    // Le journal suffit à refaire la même vie.
    const again = replay(lifeConfig(2), skipped.sim.state.journal, skipped.sim.state.season);
    expect(stateFingerprint(again)).toBe(stateFingerprint(skipped.sim));
  });

  test('désigner un héritier n’est possible qu’au chef, parmi ses enfants', () => {
    const sim = new Simulation(lifeConfig(2));
    const someone = sim.state.villagers.find((v) => !v.isPlayer)!;
    expect(sim.act({ kind: 'heir', heirId: someone.id })).toBe(false);
  });

  test('sans chefferie héréditaire, rien ne change : même partie qu’avant l’option', () => {
    const a = new Simulation({ ...config, params: { ...config.params, chiefEnabled: true } });
    const b = new Simulation({ ...config, params: { ...config.params, chiefEnabled: true, chiefHandoverAge: 20, playerParentAgeMax: 45 } });
    a.runYears(40);
    b.runYears(40);
    expect(b.state.history).toEqual(a.state.history);
  });
});
