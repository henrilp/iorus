/**
 * La mort comme un moment (fiche 0041) et la journée où l'on ne pêche pas (fiche 0042), dans la vie à pied.
 */
import { describe, expect, it } from 'vitest';
import { LIFE_PARAMS, LIFE_SIZE, isAdult } from '../../sim';
import { Guide } from './guide';
import { WalkSession, type LifeSettings } from './walk';

const MIX = { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } } as const;
const life = (seed: number): LifeSettings => ({ seed, size: LIFE_SIZE, composition: MIX, params: { ...LIFE_PARAMS } });
/** La graine de la première vie guidée (`GUIDED_SEED` de l'accueil). */
const GUIDED = 579;

/** Fait passer une saison : répond aux cartes, finit l'enterrement, dort. */
function nextSeason(s: WalkSession): void {
  for (let guard = 0; s.cards.length > 0 && guard < 20; guard++) {
    const card = s.cards[0]!;
    s.resolve(card.choices.find((c) => ['go', 'keep', 'later', 'epilogue'].includes(c.id)) ?? card.choices.at(-1)!);
  }
  if (s.phase !== 'alive') return;
  s.endFuneral();
  s.sleep();
}

describe('le cimetière et les enterrements (fiche 0041)', () => {
  it('chaque mort a sa tombe, une croix rouge s’il est mort de faim', () => {
    const s = new WalkSession(life(GUIDED));
    let deaths = 0;
    let starved = 0;
    for (let i = 0; i < 200 && s.phase === 'alive'; i++) {
      nextSeason(s);
      const m = s.sim.state.history.at(-1)!;
      deaths += m.deaths;
      starved += m.starved;
    }
    expect(s.graves).toHaveLength(deaths);
    expect(s.graves.filter((g) => g.starved)).toHaveLength(starved);
  });

  it('graine guidée : avant 15 ans, l’enterrement d’un voisin, puis celui d’une enfant morte de faim, grenier vide', () => {
    const s = new WalkSession(life(GUIDED));
    const funerals: { age: number; starved: boolean; dead: number[]; lines: string[] }[] = [];
    while (s.phase === 'alive' && s.ageYears < 15) {
      nextSeason(s);
      // `nextSeason` finit l'enterrement en cours : on le lit avant, au début de la saison suivante.
      const f = s.funeral;
      if (f && f.stage === 'gather') funerals.push({ age: s.ageYears, starved: f.starved, dead: f.dead, lines: f.lines.map((l) => l.key) });
    }
    const near = funerals.findIndex((f) => !f.starved);
    const hunger = funerals.findIndex((f) => f.starved);
    expect(near).toBeGreaterThanOrEqual(0);
    expect(hunger).toBeGreaterThan(near);
    const f = funerals[hunger]!;
    expect(f.age).toBeGreaterThanOrEqual(6);
    expect(f.lines).toContain('life.funeral.chiefTake');
    expect(f.lines).toContain('life.funeral.richest');
    expect(s.graves.find((g) => g.id === f.dead[0])?.starved).toBe(true);
  });

  it('les proches attendent : le temps ne passe pas avant la fin de l’enterrement', () => {
    const s = new WalkSession(life(GUIDED));
    for (let i = 0; i < 200 && !s.funeralWaiting && s.phase === 'alive'; i++) nextSeason(s);
    expect(s.funeralWaiting).toBe(true);
    expect(s.goal()?.place).toBe('cemetery');
    expect(s.funeral!.attendees.length).toBeGreaterThan(0);
    // Le chef vient aux enterrements.
    expect(s.funeral!.attendees).toContain(s.sim.state.chief!.id);
    expect(s.tick(120_000)).toBe(false);
    expect(s.clock).toBe(0);
    s.endFuneral();
    s.tick(1_000);
    expect(s.clock).toBe(1_000);
  });

  it('un parent qui a perdu son enfant dans l’année le dit, quand on lui demande comment il va, et son visage est triste', () => {
    for (const seed of [579, 7, 42, 3, 11]) {
      const s = new WalkSession(life(seed));
      for (let i = 0; i < 300 && s.phase === 'alive'; i++) {
        nextSeason(s);
        if (s.phase !== 'alive') break;
        const g = s.graves.at(-1);
        if (!g || g.season !== s.sim.state.season || g.parentId === null || g.parentId === s.playerId) continue;
        if (!s.byId(g.parentId)) continue;
        const how = s.talk(g.parentId)!.questions.find((q) => q.id === 'how')!;
        // La faim passe avant le deuil (fiche 0048).
        const first = how.answer.find((l) => !l.key.startsWith('life.talk.hungry'))!;
        expect(first.key.startsWith('life.speech.mourning.child')).toBe(true);
        expect(s.faceOf(g.parentId)!.emotion).toBe('sad');
        return;
      }
    }
    throw new Error('aucun parent en deuil trouvé');
  });

  it('un voisin d’à côté est triste un an, puis non ; à deux maisons, il ne l’est pas (fiche 0048)', () => {
    let near = 0;
    let far = 0;
    let over = 0;
    for (const seed of [579, 7, 42, 3, 11]) {
      const s = new WalkSession(life(seed));
      for (let i = 0; i < 200 && s.phase === 'alive'; i++) {
        nextSeason(s);
        const now = s.sim.state.season;
        const recent = s.graves.filter((g) => g.season > now - s.p.seasonsPerYear);
        for (const v of s.sim.state.villagers) {
          const kin = recent.some((g) => g.parentId === v.id || v.parentId === g.id || (g.parentId !== null && g.parentId === v.parentId));
          const close = recent.some((g) => g.household.includes(v.id) || g.neighbors.includes(v.id));
          const sad = s.faceOf(v.id)?.emotion === 'sad';
          expect(sad).toBe(kin || close);
          if (sad && !kin) near++;
          if (!sad && recent.length > 0) far++;
          if (!sad && s.graves.some((g) => g.neighbors.includes(v.id))) over++;
        }
        for (const g of s.graves) expect(g.household.some((id) => g.neighbors.includes(id))).toBe(false);
      }
    }
    expect(Math.min(near, far, over)).toBeGreaterThan(0);
  });

  it('le guide ne fait aucun geste : une vie guidée s’enregistre comme une vie sans guide', () => {
    const a = new WalkSession(life(GUIDED));
    const b = new WalkSession(life(GUIDED));
    const guide = new Guide(b);
    for (let i = 0; i < 80 && a.phase === 'alive'; i++) {
      const step = guide.current();
      if (step?.target && 'place' in step.target) guide.notify({ kind: 'arrive', place: step.target.place });
      guide.notify({ kind: 'granaryInside' });
      nextSeason(a);
      nextSeason(b);
    }
    expect(b.trace()).toEqual(a.trace());
  });
});

describe('une saison vécue sans pêcher (fiche 0042)', () => {
  it('l’adulte qui ne va pas à sa cabane ne pêche rien cette saison', () => {
    const s = new WalkSession(life(GUIDED));
    for (let i = 0; i < 400 && s.phase === 'alive' && !(s.playerAdult && !s.playerIsChief && s.walking && s.casts === null && !s.funeralWaiting); i++) nextSeason(s);
    expect(s.playerAdult).toBe(true);
    const id = s.playerId;
    s.sleep();
    const me = s.sim.state.villagers.find((v) => v.id === id);
    if (me) expect(me.last.caught).toBe(0);
    // Une vie refaite à partir de ses gestes refait la même saison sans pêche.
    const again = WalkSession.fromTrace(s.trace());
    expect(again.sim.state.villagers.find((v) => v.id === id)?.last.caught ?? 0).toBe(0);
  });

  it('on ne demande de confirmer le sommeil que si l’on n’a pas de quoi manger', () => {
    const s = new WalkSession(life(GUIDED));
    for (let i = 0; i < 400 && s.phase === 'alive' && !(s.playerAdult && !s.playerIsChief && s.walking && !s.funeralWaiting); i++) nextSeason(s);
    const v = s.player!;
    expect(isAdult(v, s.p)).toBe(true);
    expect(s.sleepWithoutFishing).toBe(v.wealth < s.need);
  });
});

describe('l’enterrement du chef (fiche 0044)', () => {
  /**
   * Cherche, sur quelques graines, la saison où le parent du joueur, chef, meurt alors que le joueur est adulte : la
   * place lui revient. On enterre d'abord : la carte du chef n'arrive qu'après l'enterrement.
   */
  it('on enterre d’abord son parent chef, tout le village autour ; la place de chef vient après', () => {
    let found = 0;
    for (let seed = 1; seed <= 40 && found < 3; seed++) {
      const s = new WalkSession(life(seed));
      for (let i = 0; i < 260 && s.phase === 'alive'; i++) {
        const parentChief = s.sim.state.chief?.id === s.parentId && s.parentId !== null;
        nextSeasonKeepingFuneral(s);
        if (!(parentChief && s.funeralWaiting && s.funeral?.dead.includes(s.parentId!) && s.playerIsChief)) {
          s.endFuneral();
          continue;
        }
        found++;
        const f = s.funeral!;
        expect(f.chiefDied).toBe(true);
        expect(s.cards.some((c) => c.id === 'chief')).toBe(false);
        // Tout le village vient : chaque villageois vivant, hors le joueur, est là.
        const living = s.sim.state.villagers.filter((v) => v.id !== s.playerId).length;
        expect(f.attendees.length).toBe(Math.min(40, living));
        s.endFuneral();
        expect(s.cards[0]?.id).toBe('chief');
        // Et la vie se refait à l'identique : la fin de l'enterrement est un geste.
        expect(WalkSession.fromTrace(s.trace()).cards[0]?.id).toBe('chief');
        break;
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});

/** Comme `nextSeason`, mais laisse l'enterrement de la nouvelle saison en attente. */
function nextSeasonKeepingFuneral(s: WalkSession): void {
  for (let guard = 0; s.cards.length > 0 && guard < 20; guard++) {
    const card = s.cards[0]!;
    s.resolve(card.choices.find((c) => ['go', 'keep', 'later', 'epilogue', 'due-1', 'none'].includes(c.id)) ?? card.choices.at(-1)!);
  }
  if (s.phase !== 'alive') return;
  s.endFuneral();
  s.sleep();
}
