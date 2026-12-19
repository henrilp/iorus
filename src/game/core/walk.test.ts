import { describe, expect, it } from 'vitest';
import { GAME_PARAMS, LIFE_PARAMS, LIFE_SIZE, replay } from '../../sim';
import { PHASES } from './choreography';
import {
  HOUSE_SIZE,
  blocked,
  buildVillageMap,
  cabinPoint,
  doorPoint,
  homeAngle,
  housePoint,
  moveBody,
  onIslet,
  onWater,
  placeAt,
} from './villageMap';
import { Guide } from './guide';
import { HAULS, LIFE_PACING, WalkSession, dueChoices, type LifeSettings } from './walk';
import { granaryArrival, walkPose } from './walkChoreo';
import { CRATE_MAX, LAKE_BIRDS, LAKE_FISH, RACK_MAX, granaryCrates, households, lakeBirds, lakeFish, rackFish, villageNeed } from './mapState';

const SETTINGS: LifeSettings = {
  seed: 11,
  size: 30,
  composition: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  params: { ...GAME_PARAMS, sanctionsEnabled: true },
};

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Ferme les cartes en prenant toujours le dernier choix proposé (« continuer »). */
function closeCards(s: WalkSession): void {
  while (s.cards.length > 0) {
    const card = s.cards[0]!;
    s.resolve(card.choices.at(-1)!);
  }
}

/** Termine la saison en cours : on dort si elle se vit à pied, sinon le temps passe. */
function endSeason(s: WalkSession): void {
  if (s.walking) s.sleep();
  else s.tick(s.seasonMs);
}

/** Ferme les cartes, puis termine la saison. */
function playSeason(s: WalkSession): void {
  closeCards(s);
  endSeason(s);
}

describe('le plan du village de pêcheurs', () => {
  const map = buildVillageMap(0, 29, 30);

  it('les maisons suivent la rive dans l’ordre du moteur : deux emplacements qui se suivent sont proches', () => {
    for (let h = 1; h < 30; h++) {
      const d = dist(housePoint(map, h), housePoint(map, h - 1));
      expect(d).toBeLessThan(90);
      expect(d).toBeGreaterThan(HOUSE_SIZE.width);
    }
  });

  it('au départ, l’arc couvre environ la moitié du tour, au sud ; ses deux bouts sont loin l’un de l’autre', () => {
    const span = homeAngle(map, 0) - homeAngle(map, 29);
    expect(span).toBeGreaterThan(0.85 * Math.PI);
    expect(span).toBeLessThan(1.05 * Math.PI);
    expect(housePoint(map, 15).y).toBeGreaterThan(map.center.y);
    expect(dist(housePoint(map, 0), housePoint(map, 29))).toBeGreaterThan(map.houseRadius);
  });

  it('l’arc grandit par ses deux bouts sans jamais se refermer sur le déversoir', () => {
    const grown = buildVillageMap(-40, 75, 30);
    for (let h = -40; h <= 75; h++) {
      let d = Math.abs(homeAngle(grown, h) - grown.spillway.angle) % (2 * Math.PI);
      if (d > Math.PI) d = 2 * Math.PI - d;
      expect(d).toBeGreaterThan(grown.spillway.halfAngle);
      if (h > -40) expect(dist(housePoint(grown, h), housePoint(grown, h - 1))).toBeGreaterThan(HOUSE_SIZE.width);
    }
    // Tant que l’arc tient, le lac ne change pas de taille : la maison du joueur ne bouge pas.
    const fewMore = buildVillageMap(-5, 34, 30);
    expect(fewMore.lakeRadius).toBe(map.lakeRadius);
    expect(housePoint(fewMore, 12)).toEqual(housePoint(map, 12));
  });

  it('les maisons et les portes sont à terre, les cabanes sur l’eau, le grenier sur l’îlot', () => {
    for (let h = 0; h < 30; h++) {
      expect(onWater(map, housePoint(map, h))).toBe(false);
      expect(onWater(map, doorPoint(map, h))).toBe(false);
      expect(onWater(map, cabinPoint(map, h))).toBe(true);
      expect(dist(doorPoint(map, h), cabinPoint(map, h))).toBeGreaterThan(74);
    }
    const g = { x: map.granary.x + map.granary.width / 2, y: map.granary.y + map.granary.height / 2 };
    expect(onIslet(map, g)).toBe(true);
    expect(onWater(map, g)).toBe(false);
  });

  it('on ne traverse ni le grenier ni les maisons ; l’eau ne bloque pas : on la traverse en barque', () => {
    expect(blocked(map, { x: map.granary.x + 10, y: map.granary.y + 10 })).toBe(true);
    expect(blocked(map, housePoint(map, 3))).toBe(true);
    const door = doorPoint(map, 3);
    expect(blocked(map, door)).toBe(false);
    expect(blocked(map, moveBody(map, door, 4, 0))).toBe(false);
    expect(blocked(map, map.center)).toBe(false);
    expect(onWater(map, map.center)).toBe(true);
  });

  it('les lieux des gestes sont reconnus : le grenier, sa cabane, sa porte', () => {
    expect(placeAt(map, { x: map.islet.x, y: map.islet.y + map.islet.ry - 10 }, 0)).toBe('granary');
    expect(placeAt(map, cabinPoint(map, 5), 5)).toBe('cabin');
    expect(placeAt(map, cabinPoint(map, 6), 5)).toBe(null);
    expect(placeAt(map, doorPoint(map, 5), 5)).toBe('home');
  });
});

describe('la journée d’un villageois', () => {
  const map = buildVillageMap(0, 29, 30);

  it('un adulte part de chez lui, pêche depuis sa cabane, va en barque au grenier et revient', () => {
    const start = walkPose(map, 4, 17, 'adult', 0);
    const end = walkPose(map, 4, 17, 'adult', 1);
    expect(dist(start, end)).toBeLessThan(1);
    const fishing = walkPose(map, 4, 17, 'adult', (PHASES.fishStart + PHASES.fishEnd) / 2);
    expect(fishing.fishing).toBe(true);
    expect(placeAt(map, fishing, 4)).toBe('cabin');
    const arrive = granaryArrival(map, 4);
    const there = walkPose(map, 4, 17, 'adult', arrive + 0.01);
    expect(placeAt(map, there, 4)).toBe('granary');
    expect(walkPose(map, 4, 17, 'adult', arrive - 0.03).afloat).toBe(true);
  });

  it('chacun arrive au grenier à son tour, dans l’ordre de la rive', () => {
    for (let h = 1; h < 30; h++) expect(granaryArrival(map, h)).toBeGreaterThan(granaryArrival(map, h - 1));
    expect(granaryArrival(map, 29) + PHASES.atGranary + 0.1).toBeLessThanOrEqual(PHASES.homeArrive + 1e-9);
  });

  it('le chef ne pêche pas ; il passe au grenier au moment des repas', () => {
    for (let t = 0; t <= 1; t += 0.01) expect(walkPose(map, 4, 17, 'chief', t).fishing).toBe(false);
    expect(placeAt(map, walkPose(map, 4, 17, 'chief', PHASES.chiefGranary + 0.02), 4)).toBe('granary');
  });
});

describe('une vie à pied', () => {
  it('commence à 15 ans chez un parent, avec une carte d’ouverture ; on pêche dès la première saison', () => {
    const s = new WalkSession(SETTINGS);
    expect(s.ageYears).toBe(15);
    expect(s.parentId).not.toBeNull();
    expect(s.cards[0]?.id).toBe('opening');
    expect(s.playerAdult).toBe(true);
    expect(s.canFish()).toBe(true);
  });

  it('le temps ne passe pas tant qu’une carte est ouverte', () => {
    const s = new WalkSession(SETTINGS);
    expect(s.tick(LIFE_PACING.walkDayMs)).toBe(false);
    expect(s.sim.state.season).toBe(0);
  });

  it('la prévision de la saison est exacte, quoi que décide le joueur ; sa prise se lit lancer après lancer', () => {
    const s = new WalkSession(SETTINGS);
    for (const n of [0, 3, 5, 1, 4, 2, 0, 5]) {
      closeCards(s);
      if (s.phase !== 'alive') break;
      s.walkThisSeason();
      const forecast = new Map([...s.sim.state.villagers].map((v) => [v.id, s.forecastOf(v.id)]));
      const expected = s.catchFor(n);
      s.fish(n);
      s.give(Math.floor(s.carryMax / 2));
      endSeason(s);
      const me = s.sim.state.villagers.find((v) => v.id === s.playerId);
      if (me?.last.actor) expect(me.last.caught).toBeCloseTo(expected, 9);
      for (const v of s.sim.state.villagers) {
        const f = forecast.get(v.id);
        if (!f || v.id === s.playerId) continue;
        expect(v.last.caught).toBeCloseTo(f.caught, 9);
        expect(v.last.share).toBeCloseTo(f.share, 9);
        expect(v.last.deposited).toBeCloseTo(f.deposited, 9);
      }
    }
  });

  it('plus de lancers, plus de prise ; sans lancer en plus, on pêche ce qu’il faut : repas, dû, réserve d’hiver', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    for (let n = 1; n <= LIFE_PACING.maxCasts; n++) expect(s.catchFor(n)).toBeGreaterThan(s.catchFor(n - 1));
    const f = s.forecastOf(s.playerId)!;
    const noise = f.caught / s.catchAt(f.restraint);
    expect(noise).toBeCloseTo(1, 9);
    expect(s.catchFor(0)).toBeCloseTo(s.need + s.due + s.reserveGap, 9);
  });

  it('les lancers fixent la modération, les poissons portés le dû puis le don : la ligne de conduite suit', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    s.fish(4);
    expect(s.canFish()).toBe(false);
    expect(s.conduct?.restraint).toBeCloseTo(1 - 4 / LIFE_PACING.maxCasts, 10);
    const due = s.due;
    const payable = s.payableDue;
    const max = s.carryMax;
    expect(due).toBeGreaterThan(0);
    // Le dû d'abord, puis au moins un poisson de don s'il reste du surplus (fiche 0035).
    expect(payable).toBe(due);
    expect(s.giftMax).toBeGreaterThanOrEqual(1);
    expect(max).toBe(payable + s.giftMax);
    s.give(max);
    expect(s.canGive()).toBe(false);
    endSeason(s);
    const me = s.player!;
    expect(me.last.restraint).toBeCloseTo(1 - 4 / LIFE_PACING.maxCasts, 10);
    // Le moteur refait exactement les poissons portés : le dû entier, et le reste en don.
    expect(me.last.paid).toBeCloseTo(due, 10);
    expect(me.last.gift).toBeCloseTo(max - due, 10);
    // Le don devient un niveau, entre 0 et 1, du don le plus haut (que les poissons entiers n'atteignent pas toujours).
    expect(s.conduct?.share).toBe(1);
    expect(s.conduct?.gift).toBeGreaterThan(0);
    expect(s.conduct?.gift).toBeLessThanOrEqual(1);
    expect(s.summary?.lines.some((l) => l.key === 'life.summary.fished')).toBe(true);
    expect(s.summary?.lines.some((l) => l.key === 'life.summary.gave')).toBe(true);
  });

  it('le lac baisse pendant la pêche, le grenier monte à chaque dépôt : à la fin, ce que le moteur calcule', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    s.fish(3);
    s.give(Math.round(s.carryMax / 2));
    const lake0 = s.lakeShown(0);
    const granary0 = s.granaryShown(0);
    expect(lake0).toBeCloseTo(s.lakeLevel(), 12);
    expect(granary0).toBeCloseTo(s.sim.state.granary + (s.given ?? 0), 12);
    expect(s.lakeShown(0.5)).toBeLessThan(lake0);
    expect(s.granaryShown(1)).toBeGreaterThan(s.granaryShown(0.5));
    const lakeEnd = s.lakeShown(1);
    const granaryEnd = s.granaryShown(1);
    const stockBefore = s.sim.state.lakeStock;
    endSeason(s);
    const m = s.lastSeason!;
    // Le grenier montré à la fin des dépôts : ce que garde le moteur, plus le secours et la part du chef (au poisson près :
    // le joueur porte des poissons entiers, le moteur compte au dixième).
    // Le moteur compte le grenier après la perte de la saison (fiche 0040) : on la retire avant de comparer.
    const kept = m.granary / (1 - s.p.spoilage);
    expect(Math.abs(granaryEnd - (kept + m.relief + m.chiefTake))).toBeLessThan(1);
    // Le lac montré après la pêche : le stock moins toutes les prises, avant qu'il se repeuple.
    const caught = s.sim.state.villagers.reduce((a, v) => a + (v.last.actor ? v.last.caught : 0), 0);
    expect(lakeEnd).toBeCloseTo(Math.max(0, stockBefore - caught) / s.sim.state.lakeCapacity, 1);
  });

  it('la carte se lit sans tableau : claies, caisses du grenier, poissons du lac', () => {
    expect(rackFish(0, 8)).toBe(0);
    expect(rackFish(3, 8)).toBe(1);
    expect(rackFish(40, 8)).toBe(5);
    expect(rackFish(1000, 8)).toBe(RACK_MAX);
    expect(granaryCrates(0, 200)).toBe(0);
    expect(granaryCrates(50, 200)).toBe(1);
    expect(granaryCrates(1e6, 200)).toBe(CRATE_MAX);
    expect(lakeFish(1)).toBe(LAKE_FISH);
    expect(lakeFish(0)).toBe(0);
    const s = new WalkSession(SETTINGS);
    const homes = households(s.sim);
    expect([...homes.values()].reduce((a, h) => a + h.people, 0)).toBe(s.sim.state.villagers.length);
    expect(homes.get(s.homeOf(s.playerId))!.people).toBeGreaterThanOrEqual(2);
    expect(villageNeed(s.sim)).toBeCloseTo([...homes.values()].reduce((a, h) => a + h.need, 0), 9);
  });

  it('dormir termine la saison', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    s.sleep();
    expect(s.sim.state.season).toBe(1);
    expect(s.summary?.lines.length).toBeGreaterThan(0);
  });

  it('les premières saisons d’adulte se vivent à pied et attendent le sommeil ; ensuite, le temps passe sans être vécu', () => {
    const s = new WalkSession(SETTINGS);
    for (let k = 0; k < LIFE_PACING.firstAdultWalks; k++) {
      closeCards(s);
      expect(s.walking).toBe(true);
      const season = s.sim.state.season;
      expect(s.tick(LIFE_PACING.walkDayMs * 3)).toBe(false);
      expect(s.dayOver).toBe(true);
      expect(s.sim.state.season).toBe(season);
      s.sleep();
      expect(s.sim.state.season).toBe(season + 1);
    }
    closeCards(s);
    expect(s.walking).toBe(false);
    expect(s.canFish()).toBe(false);
    expect(s.seasonMs).toBe(LIFE_PACING.passingSeasonMs);
    expect(s.tick(s.seasonMs / 2)).toBe(false);
    expect(s.tick(s.seasonMs / 2)).toBe(true);
  });

  it('vivre une saison rapide à pied : la journée reprend au même moment, et les gestes redeviennent possibles', () => {
    const s = new WalkSession(SETTINGS);
    for (let k = 0; k < LIFE_PACING.firstAdultWalks; k++) playSeason(s);
    closeCards(s);
    s.tick(s.seasonMs / 4);
    const t = s.progress;
    s.walkThisSeason();
    expect(s.walking).toBe(true);
    expect(s.progress).toBeCloseTo(t, 12);
    expect(s.canFish()).toBe(true);
    expect(s.trace().inputs.at(-1)).toEqual({ kind: 'walk' });
  });

  it('la ligne de conduite s’apprend des gestes : le rendez-vous ne propose de la changer qu’une fois apprise (fiche 0044)', () => {
    const s = new WalkSession(SETTINGS);
    let guard = 0;
    while (s.cards[0]?.id !== 'rendezvous' && s.phase === 'alive' && guard++ < 200) {
      if (s.cards.length > 0) s.resolve(s.cards[0]!.choices.at(-1)!);
      else endSeason(s);
    }
    // Rien fait de ses mains : il fait comme ses voisins, et le rendez-vous le dit, sans bouton pour changer.
    const first = s.cards[0]!;
    expect(s.conductLearned).toBe(false);
    expect(first.choices.some((c) => c.id === 'conduct')).toBe(false);
    expect(first.lines.some((l) => l.key === 'life.rdv.notLearned')).toBe(true);
    s.resolve(first.choices.find((c) => c.id === 'go')!);
    expect(s.walking).toBe(true);
    s.fish(2);
    expect(s.conductLearned).toBe(true);
    expect(s.conduct?.restraint).toBeCloseTo(1 - 2 / LIFE_PACING.maxCasts, 9);
  });

  it('changer de ligne de conduite à un rendez-vous ne laisse pas filer le temps', () => {
    const s = new WalkSession(SETTINGS);
    let guard = 0;
    while (!(s.cards[0]?.id === 'rendezvous' && s.cards[0].choices.some((c) => c.id === 'conduct')) && s.phase === 'alive' && guard++ < 200) {
      if (s.cards.length > 0) s.resolve(s.cards[0]!.choices.at(-1)!);
      else {
        if (s.canFish()) s.fish(1);
        endSeason(s);
      }
    }
    const card = s.cards[0]!;
    expect(card.id).toBe('rendezvous');
    const season = s.sim.state.season;
    s.resolve(card.choices.find((c) => c.id === 'conduct')!);
    expect(s.sim.state.season).toBe(season);
    s.setConduct({ share: 0.9 });
    expect(s.sim.state.journal.some((j) => j.season === season && j.action.kind === 'conduct')).toBe(true);
  });

  it('une vie jouée se rejoue exactement à partir du journal', () => {
    const s = new WalkSession(SETTINGS);
    let guard = 0;
    while (s.phase === 'alive' && guard++ < 20) {
      closeCards(s);
      s.walkThisSeason();
      s.fish(3);
      s.give(2);
      endSeason(s);
    }
    const again = replay(s.config, s.sim.state.journal, s.sim.state.season);
    expect(again.state).toEqual(s.sim.state);
  });

  it('le joueur chef fixe le dû puis les sanctions ; il ne verse pas, et ne pêche que si le grenier ne le nourrit pas', () => {
    expect(dueChoices(4)).toEqual([0, 1, 2, 3, 4]);
    for (let seed = 1; seed <= 80; seed++) {
      const s = new WalkSession({ ...SETTINGS, seed });
      let guard = 0;
      while (s.phase !== 'over' && guard++ < 2000 && s.cards[0]?.id !== 'chief') {
        if (s.cards.length > 0) s.resolve(s.cards[0]!.choices.find((c) => c.id === 'epilogue' || c.id === 'keep' || c.id === 'later') ?? s.cards[0]!.choices.at(-1)!);
        else endSeason(s);
      }
      const card = s.cards[0];
      if (card?.id !== 'chief') continue;
      expect(card.choices).toHaveLength(5);
      s.resolve(card.choices.at(-1)!);
      expect(s.sim.state.due).toBe(4);
      expect(s.cards[0]?.id).toBe('chiefRules');
      s.resolve(s.cards[0]!.choices.find((c) => c.id === 'lake')!);
      expect(s.p.sanctionsEnabled).toBe(false);
      expect(s.p.lakeSanctionsEnabled).toBe(true);
      expect(s.sim.state.due).toBe(4);
      expect(s.playerIsChief).toBe(true);
      expect(s.canFish()).toBe(s.walking && s.chiefMustFish);
      expect(s.canGive()).toBe(false);
      const target = s.chiefTarget;
      s.sim.step();
      expect(s.player!.last.actor).toBe(false);
      expect(s.player!.last.deposited).toBe(0);
      if (target === 0) expect(s.player!.last.caught).toBe(0);
      return;
    }
    throw new Error('aucune graine où le joueur devient chef');
  });

  it('une vie va jusqu’à la mort et à la chronique de l’après', () => {
    const s = new WalkSession({ ...SETTINGS, seed: 3 });
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 2000) {
      if (s.cards.length > 0) {
        const card = s.cards[0]!;
        s.resolve(card.choices.find((c) => c.id === 'epilogue') ?? card.choices.at(-1)!);
      } else endSeason(s);
    }
    expect(s.phase).toBe('over');
    expect(s.cards[0]?.id).toBe('epilogue');
  });
});

describe('une vie à pied née enfant du chef (fiche 0032)', () => {
  const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };

  it('la vie s’ouvre à la naissance en deux phrases ; l’enfance passe sans saut, avec trois journées vécues, jusqu’au rendez-vous des 15 ans', () => {
    const s = new WalkSession(LIFE);
    expect(s.phase).toBe('alive');
    expect(s.walking).toBe(false);
    const opening = s.cards[0]!;
    expect(opening.title.key).toBe('life.open.birthTitle');
    expect(opening.lines.map((l) => l.key)).toEqual(['life.open.bornChief', 'life.open.passing']);
    expect(s.sim.state.chief?.id).toBe(s.parentId);
    s.resolve(opening.choices.at(-1)!);
    expect(s.seasonMs).toBe(LIFE_PACING.passingSeasonMs);
    let seasons = 0;
    const days: number[] = [];
    while (s.cards[0]?.id !== 'rendezvous' && s.phase === 'alive' && seasons < 200) {
      if (s.cards.length > 0) {
        if (s.cards[0]!.id === 'childDay') {
          expect(s.walking).toBe(true);
          days.push(s.ageYears);
        }
        s.resolve(s.cards[0]!.choices.at(-1)!);
      } else if (s.walking) {
        s.sleep();
        seasons++;
      } else {
        expect(s.tick(s.seasonMs)).toBe(true);
        seasons++;
      }
    }
    expect(days).toEqual([...LIFE_PACING.childDays]);
    expect(seasons).toBe(s.p.adultAge * s.p.seasonsPerYear);
    expect(s.ageYears).toBe(s.p.adultAge);
    expect(s.walking).toBe(true);
  });

  it('le joueur reçoit la place de son parent : les cartes du chef arrivent', () => {
    const s = new WalkSession(LIFE);
    const seen: string[] = [];
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 2000) {
      if (s.cards.length > 0) {
        const card = s.cards[0]!;
        seen.push(card.id);
        s.resolve(card.choices.find((c) => c.id === 'epilogue') ?? card.choices.at(-1)!);
      } else endSeason(s);
    }
    expect(s.phase).toBe('over');
    expect(seen).toContain('chief');
    expect(seen).toContain('chiefRules');
  });
});

describe('le temps continu sur 40 vies (fiche 0032, étape 5)', () => {
  const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };
  const lives = Array.from({ length: 40 }, (_, i) => {
    const s = new WalkSession({ ...LIFE, seed: i + 1 });
    let ms = 0;
    let lastStop = 0;
    let maxGap = 0;
    let heirCards = 0;
    let heirSet = false;
    for (let guard = 0; guard < 5000 && s.phase !== 'over'; guard++) {
      const card = s.cards[0];
      if (card) {
        if (s.phase === 'alive' && s.playerAdult) lastStop = s.sim.state.season;
        if (card.id === 'heir') {
          heirCards++;
          const choice = card.choices[1]!;
          s.resolve(choice);
          heirSet ||= s.sim.state.heirId === Number(choice.id.slice('heir-'.length));
          continue;
        }
        s.resolve(card.choices.find((c) => ['go', 'epilogue', 'keep', 'yes'].includes(c.id)) ?? card.choices.at(-1)!);
        continue;
      }
      if (s.playerAdult) maxGap = Math.max(maxGap, s.sim.state.season - lastStop);
      // Le joueur de ce test accepte les invitations (fiche 0044) : une journée tous les trois ans, les enterrements.
      if (!s.walking && s.invitation) s.walkThisSeason();
      if (s.walking) {
        if (s.playerAdult) lastStop = s.sim.state.season;
        ms += LIFE_PACING.walkDayMs;
        s.endFuneral();
        s.sleep();
      } else {
        ms += s.seasonMs;
        s.tick(s.seasonMs);
      }
    }
    return { minutes: ms / 60_000, maxGapYears: maxGap / s.p.seasonsPerYear, heirCards, heirSet, over: s.phase === 'over' };
  });
  const sorted = lives.map((l) => l.minutes).sort((a, b) => a - b);

  it('chaque vie va jusqu’à la chronique', () => {
    expect(lives.every((l) => l.over)).toBe(true);
  });

  it('au rythme ×1, sans le temps passé à pied, une vie médiane dure environ une demi-heure', () => {
    const median = sorted[20]!;
    // 20 minutes au moins depuis la fiche 0040 (accord d'Henri du 2026-12-16) : le joueur devenu chef peut mourir de
    // faim plus jeune, et une vie médiane dure un peu moins (21,98 minutes mesurées, au lieu de plus de 22).
    expect(median).toBeGreaterThan(20);
    expect(median).toBeLessThan(38);
    expect(sorted[0]!).toBeGreaterThan(12);
    expect(sorted.at(-1)!).toBeLessThan(45);
  });

  it('adulte, le joueur n’attend jamais plus de cinq ans un rendez-vous, une carte ou une saison à pied', () => {
    expect(Math.max(...lives.map((l) => l.maxGapYears))).toBeLessThanOrEqual(LIFE_PACING.rendezvousYears);
  });

  it('le joueur chef qui a plusieurs enfants peut désigner son héritier', () => {
    expect(lives.some((l) => l.heirCards > 0)).toBe(true);
    expect(lives.filter((l) => l.heirCards > 0).every((l) => l.heirSet)).toBe(true);
  });
});

describe('deux plans, le temps qui passe et la journée vécue (fiche 0039)', () => {
  it('le filet : un coup de filet rapporte le dixième de la prise d’une saison à plein effort ; le lac plein, autant au premier printemps', () => {
    const s = new WalkSession(SETTINGS);
    closeCards(s);
    const y = s.castYield();
    expect(s.lakeLevel()).toBe(1);
    expect(y.now).toBeCloseTo(s.p.maxCatch / HAULS, 9);
    expect(y.full).toBeCloseTo(y.now, 9);
    // Il faut autant de coups de filet que la prise visée en demande.
    expect(y.hauls).toBe(Math.ceil((s.need + s.due + s.reserveGap) / y.now - 1e-9));
  });

  it('les oiseaux et les ombres de poissons suivent le niveau du lac', () => {
    expect([0, 0.5, 1].map(lakeBirds)).toEqual([0, LAKE_BIRDS / 2, LAKE_BIRDS]);
    expect(lakeFish(1)).toBe(LAKE_FISH);
  });

  it('adulte, une journée au printemps tous les trois ans est une invitation : le temps ne ralentit pas de lui-même (fiche 0044)', () => {
    const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };
    const s = new WalkSession(LIFE);
    const invitedAt: number[] = [];
    const walkedAt: number[] = [];
    for (let guard = 0; guard < 400 && s.phase === 'alive' && s.ageYears < 40; guard++) {
      if (s.cards.length > 0) s.resolve(s.cards[0]!.choices.find((c) => c.id === 'go' || c.id === 'keep') ?? s.cards[0]!.choices.at(-1)!);
      else if (s.walking) {
        if (s.playerAdult && !s.playerIsChief && s.walkReason !== 'firstAdult' && s.walkReason !== 'funeral') walkedAt.push(s.ageYears);
        s.endFuneral();
        s.sleep();
      } else {
        if (s.invitation?.kind === 'day' && s.clock === 0) invitedAt.push(s.ageYears);
        s.tick(s.seasonMs);
      }
    }
    const p = s.p;
    for (const age of invitedAt) expect((age - p.adultAge) % LIFE_PACING.adultDayYears).toBe(0);
    expect(invitedAt.length).toBeGreaterThan(2);
    // Sans réponse, on ne vit à pied que les journées obligatoires.
    expect(walkedAt.filter((a) => a > p.adultAge && s.p && (a - p.adultAge) % LIFE_PACING.adultDayYears === 0).length).toBe(0);
  });

  it('on peut laisser passer une journée vécue, une fois son but atteint (fiche 0044)', () => {
    const s = new WalkSession(SETTINGS);
    let guard = 0;
    while (!(s.walking && s.walkReason === 'firstAdult' && s.cards.length === 0) && s.phase === 'alive' && guard++ < 200) {
      if (s.cards.length > 0) s.resolve(s.cards[0]!.choices.at(-1)!);
      else endSeason(s);
    }
    expect(s.canGoFast()).toBe(false);
    s.fish(1);
    if (s.canGive()) expect(s.canGoFast()).toBe(false);
    s.give(s.payableDue);
    expect(s.canGoFast()).toBe(true);
    const season = s.sim.state.season;
    s.goFast();
    expect(s.walking).toBe(false);
    expect(s.sim.state.season).toBe(season);
    // La vie se rejoue à l'identique, geste « laisser passer » compris.
    const again = WalkSession.fromTrace(s.trace());
    expect(again.walking).toBe(false);
    expect(again.trace().inputs).toEqual(s.trace().inputs);
  });
});

describe('l’enfance sans bandeau, les souvenirs et l’hiver des 14 ans (fiche 0046)', () => {
  const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };
  /** Une enfance, jusqu'au rendez-vous des 15 ans ; on relève les journées vécues et les bandeaux. */
  function childhood(seed: number) {
    const s = new WalkSession({ ...LIFE, seed });
    const days: { age: number; winter: boolean; spring: boolean; lines: string[]; guide?: string }[] = [];
    const noticesAt: number[] = [];
    let seen = 0;
    for (let guard = 0; guard < 500 && s.phase === 'alive' && s.cards[0]?.id !== 'rendezvous'; guard++) {
      const card = s.cards[0];
      if (card?.id === 'childDay') days.push({ age: s.ageYears, winter: s.winter, spring: s.player!.ageSeasons % s.p.seasonsPerYear === 0, lines: card.lines.map((l) => l.key) });
      if (card?.id === 'childDay' && s.cards.length === 1) {
        s.resolve(card.choices.at(-1)!);
        days.at(-1)!.guide = new Guide(s).current()?.id;
        continue;
      }
      if (card) s.resolve(card.choices.at(-1)!);
      else endSeason(s);
      for (; seen < s.notices.length; seen++) noticesAt.push(s.ageYears);
    }
    return { session: s, days, noticesAt };
  }
  const lives = Array.from({ length: 40 }, (_, i) => childhood(i + 1));

  it('trois journées d’enfance : à 6 et 10 ans à la première saison de l’âge, à 14 ans l’hiver', () => {
    for (const { days } of lives) {
      expect(days.map((d) => d.age)).toEqual([6, 10, 14]);
      expect(days[0]!.spring && days[1]!.spring).toBe(true);
      expect(days[2]!.winter).toBe(true);
      expect(days[2]!.lines).toContain('life.day.winter');
    }
    // Le guide mène d'abord à un pêcheur voisin, qui dira ce que le gel change.
    const toFisher = lives.filter((l) => l.days[2]!.guide?.startsWith('day14-winter')).length;
    expect(toFisher).toBeGreaterThanOrEqual(36);
  });

  it('aucun bandeau avant la première journée ; ce matin-là, le parent dit ce qui s’est passé', () => {
    for (const { noticesAt } of lives) expect(noticesAt.every((age) => age >= 6)).toBe(true);
    const peer = lives.filter((l) => l.days[0]!.lines.includes('life.day.memory.peer')).length;
    expect(peer).toBeGreaterThanOrEqual(36);
    // Personne ne parle des commandes.
    for (const { days } of lives) for (const d of days) expect(d.lines.some((k) => k.includes('controls'))).toBe(false);
  });

  it('les bandeaux ne portent que les nouvelles de la famille : les autres morts se lisent sur leur tombe', () => {
    for (const { session } of lives) for (const n of session.notices) for (const l of n) expect(l.key.startsWith('life.notice.') && l.key !== 'life.notice.title').toBe(false);
  });
});

describe('les règles dites par les villageois, et le carnet (fiche 0046)', () => {
  const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };
  /** Une vie où le joueur parle à tout le monde à chaque saison vécue, comme le ferait l'interface. */
  function chatty(seed: number) {
    const s = new WalkSession({ ...LIFE, seed });
    const said: { fact: string; by: number; season: number }[] = [];
    for (let guard = 0; guard < 3000 && s.phase === 'alive' && s.ageYears < 40; guard++) {
      if (s.walking && s.cards.length === 0) {
        for (const v of s.sim.state.villagers) {
          const t = s.talk(v.id);
          if (t?.fact) {
            if (!s.hasHeard(t.fact)) s.hear(t.fact, v.id);
            said.push({ fact: t.fact, by: v.id, season: s.sim.state.season });
          }
        }
      }
      const card = s.cards[0];
      if (card) s.resolve(card.choices.find((c) => c.id === 'go') ?? card.choices.at(-1)!);
      else if (s.invitation) s.walkThisSeason();
      else if (s.funeralWaiting) s.endFuneral();
      else endSeason(s);
    }
    return { session: s, said };
  }
  const lives = Array.from({ length: 8 }, (_, i) => chatty(i + 1));

  it('chaque règle n’entre qu’une fois au carnet, et seul celui qui l’a dite la redit, la même saison', () => {
    for (const { session, said } of lives) {
      const facts = session.notebook().map((h) => h.fact);
      expect(new Set(facts).size).toBe(facts.length);
      for (const x of said) {
        const h = session.notebook().find((n) => n.fact === x.fact)!;
        if (h.by !== x.by || h.season !== x.season) expect.fail(`${x.fact} redite par ${x.by} à la saison ${x.season}`);
      }
    }
  });

  it('une vie où l’on parle apprend l’hiver, la réserve qui se perd et le dû', () => {
    for (const { session } of lives) {
      const facts = new Set(session.notebook().map((h) => h.fact));
      expect(facts.has('winter') && facts.has('spoil') && facts.has('due')).toBe(true);
    }
  });

  it('le carnet se refait avec la vie : les règles entendues sont des gestes', () => {
    const { session } = lives[0]!;
    expect(session.notebook().length).toBeGreaterThan(0);
    expect(WalkSession.fromTrace(session.trace()).notebook()).toEqual(session.notebook());
  });
});

describe('les défauts relevés en jouant une vie entière (2026-12-15)', () => {
  const LIFE: LifeSettings = { ...SETTINGS, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };
  /** Une vie entière : oui aux enfants, un dû de 2 et toutes les sanctions une fois chef, « continuer » ailleurs. */
  function live(seed: number) {
    const s = new WalkSession({ ...LIFE, seed });
    const seen = { childLines: [] as number[], chiefLines: [] as number[], chiefRdv: [] as { conduct: boolean; fertile: boolean; children: boolean }[], rdvDue: [] as number[] };
    for (let guard = 0; guard < 5000 && s.phase !== 'over'; guard++) {
      if (s.phase === 'alive' && !s.playerAdult) seen.childLines.push(s.conductLines().length);
      if (s.phase === 'alive' && s.playerIsChief) seen.chiefLines.push(s.conductLines().length);
      const card = s.cards[0];
      if (!card) {
        endSeason(s);
        continue;
      }
      if (card.id === 'rendezvous' && s.playerIsChief) {
        const age = s.player!.ageSeasons / s.p.seasonsPerYear;
        const conduct = card.choices.find((c) => c.id === 'conduct');
        seen.chiefRdv.push({ conduct: !!conduct, fertile: age >= s.p.fertileAgeMin && age <= s.p.fertileAgeMax, children: conduct?.label.key === 'life.rdv.children' });
      }
      if (card.id === 'rendezvous') {
        const state = card.lines.find((l) => l.key === 'life.rdv.state');
        seen.rdvDue.push(Number(state?.vars?.due) - s.due);
      }
      const pick = (id: string) => card.choices.find((c) => c.id === id);
      s.resolve(pick('yes') ?? pick('due-2') ?? pick('both') ?? pick('go') ?? pick('epilogue') ?? pick('keep') ?? card.choices.at(-1)!);
    }
    return { session: s, ...seen };
  }
  const lives = Array.from({ length: 10 }, (_, i) => live(i + 1));

  it('la frise ne montre pas « continuer » : le geste est gardé pour refaire la vie, sans texte', () => {
    let go = 0;
    for (const { session } of lives) {
      for (const m of session.timeline()) {
        if (m.input.kind !== 'resolve' || m.input.choice !== 'go') continue;
        go++;
        expect(m.text).toEqual([]);
      }
    }
    expect(go).toBeGreaterThan(0);
  });

  it('les naissances d’une saison rapide arrivent tout de suite en nouvelle de la famille', () => {
    const births = lives.flatMap(({ session }) => session.notices.flat().filter((l) => l.key === 'life.news.birth'));
    expect(births.length).toBeGreaterThan(0);
    for (const { session } of lives) for (const n of session.notices) expect(n[0]!.key).toBe('life.notice.title');
  });

  it('la ligne de conduite rappelée : rien pour un enfant, seulement les enfants pour le chef', () => {
    const chiefs = lives.filter((l) => l.chiefLines.length > 0);
    expect(chiefs.length).toBeGreaterThan(0);
    for (const l of lives) {
      expect(l.childLines.every((n) => n === 0)).toBe(true);
      expect(l.chiefLines.every((n) => n === 1)).toBe(true);
    }
  });

  it('au rendez-vous, le chef ne revoit sa conduite que pour les enfants, et seulement en âge d’en avoir', () => {
    const rdv = lives.flatMap((l) => l.chiefRdv);
    expect(rdv.length).toBeGreaterThan(0);
    for (const r of rdv) {
      expect(r.conduct).toBe(r.fertile);
      if (r.conduct) expect(r.children).toBe(true);
    }
  });

  it('le rendez-vous dit le dû en vigueur, même quand le chef vient de le fixer', () => {
    for (const l of lives) expect(l.rdvDue.every((d) => d === 0)).toBe(true);
  });
});
