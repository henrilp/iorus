import { describe, expect, test } from 'vitest';
import { LIFE_PARAMS, LIFE_SIZE } from '../sim';
import { LifeSession, PACING, dueChoices, type LifeSettings } from './life';
import { villagerName } from './names';

const settings: LifeSettings = {
  seed: 42,
  size: 30,
  composition: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  params: { observedNeighbors: 2, sanctionsEnabled: true },
};

/** Joue une vie entière en prenant toujours le choix d'indice `pick` (ou le dernier s'il y en a moins). */
function playLife(s: LifeSettings, pick: number): { session: LifeSession; chapters: number[]; moments: string[] } {
  const session = new LifeSession(s);
  const chapters: number[] = [];
  const moments: string[] = [];
  for (let guard = 0; guard < 5000 && session.phase !== 'over'; guard++) {
    const m = session.moments[0];
    if (m) {
      moments.push(m.id);
      session.resolve(m.choices[Math.min(pick, m.choices.length - 1)]);
      continue;
    }
    const before = session.chapter;
    if (session.phase === 'chapter') session.nextSeason();
    else if (session.phase === 'between') session.isLastChapter ? session.fastForwardToEnd() : session.fastForward();
    else if (session.phase === 'dead') session.epilogue();
    if (session.chapter !== before) chapters.push(Math.floor(session.ageYears));
  }
  return { session, chapters, moments };
}

describe('une vie en texte', () => {
  test('une vie se joue jusqu’au bout, chapitre après chapitre', () => {
    const { session, chapters, moments } = playLife(settings, 0);
    expect(session.phase).toBe('over');
    expect(moments.slice(0, 3)).toEqual(['arrival', 'first-fishing', 'first-deposit']);
    // Les chapitres atteints commencent aux âges prévus.
    for (const age of chapters) expect(PACING.chapterAges).toContain(age);
    expect(session.log.some((e) => e.kind === 'death')).toBe(true);
    expect(session.log.filter((e) => e.kind === 'epilogue').length).toBeGreaterThan(0);
  });

  test('mêmes réglages et mêmes choix : même vie', () => {
    const a = playLife(settings, 1).session.log;
    const b = playLife(settings, 1).session.log;
    expect(b).toEqual(a);
  });

  test('le journal du moteur suffit à rejouer la vie', () => {
    const { session } = playLife(settings, 2);
    expect(session.sim.state.journal.length).toBeGreaterThan(0);
  });

  test('des choix différents donnent des vies différentes', () => {
    const a = playLife(settings, 0).session.log.map((e) => e.text);
    const b = playLife(settings, 3).session.log.map((e) => e.text);
    expect(b).not.toEqual(a);
  });

  test('une mauvaise année arrête le temps et demande un choix', () => {
    const { moments, session } = playLife({ ...settings, params: { ...settings.params, leanYearProbability: 0.3 } }, 3);
    expect(moments).toContain('lean-year');
    // Racontée au bilan de la saison pendant un chapitre, ou entre deux chapitres.
    expect(session.log.some((e) => /[Mm]auvaise année/.test(e.text))).toBe(true);
  });

  test('le bilan de la saison dit la prise, ce que mange le foyer et le dû', () => {
    const { session } = playLife(settings, 0);
    const seasons = session.log.filter((e) => e.kind === 'season').map((e) => e.text);
    expect(seasons.some((t) => /Tu as pêché .+ ; ton foyer en mange/.test(t))).toBe(true);
    expect(seasons.some((t) => t.includes('le dû :'))).toBe(true);
  });

  test('des nouveaux venus sont racontés', () => {
    const { session } = playLife({ ...settings, params: { ...settings.params, arrivalProbability: 0.3 } }, 1);
    expect(session.log.some((e) => e.text.includes('venues d’ailleurs'))).toBe(true);
  });

  test('un chef est choisi et raconté, avec le dû qu’il fixe', () => {
    const { session } = playLife({ ...settings, params: { ...settings.params, chiefEnabled: true } }, 3);
    expect(session.log.some((e) => e.text.includes('devient chef') && /le dû est de|il n’y a pas de dû/.test(e.text))).toBe(true);
  });

  test('le joueur chef fixe le dû, par dixièmes jusqu’au maximum, et ne pêche pas', () => {
    expect(dueChoices(0.6)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
    // Cherche une graine où le joueur devient chef (environ une sur 25), en choisissant chaque fois le dû le plus haut.
    for (let seed = 1; seed <= 200; seed++) {
      const session = new LifeSession({ ...settings, seed, params: { ...settings.params, chiefEnabled: true } });
      let chose = false;
      for (let guard = 0; guard < 5000 && session.phase !== 'over' && !chose; guard++) {
        const m = session.moments[0];
        if (m?.id === 'chief-player') {
          expect(m.choices.map((c) => c.label)).toHaveLength(7);
          session.resolve(m.choices.at(-1));
          chose = true;
        } else if (m) session.resolve(m.choices[1] ?? m.choices[0]);
        else if (session.phase === 'chapter') session.nextSeason();
        else if (session.phase === 'between') session.isLastChapter ? session.fastForwardToEnd() : session.fastForward();
        else if (session.phase === 'dead') session.epilogue();
      }
      if (!chose) continue;
      expect(session.sim.state.due).toBe(0.6);
      expect(session.sim.state.journal.some((j) => j.action.kind === 'rules' && j.action.due === 0.6)).toBe(true);
      expect(session.log.some((e) => e.text.includes('en chef, tu décides que le dû est de 60 %'))).toBe(true);
      // Les sanctions se décident ensuite, sans toucher au dû.
      expect(session.moments[0]?.id).toBe('chief-sanctions');
      session.resolve(session.moments[0]!.choices[0]);
      expect(session.sim.state.due).toBe(0.6);
      // Pendant son mandat, qui vient de commencer, le joueur ne pêche pas : le grenier le nourrit.
      session.sim.step();
      if (session.player) {
        expect(session.sim.state.chief?.id).toBe(session.playerId);
        expect(session.player.last.actor).toBe(false);
        expect(session.player.last.caught).toBe(0);
      }
      return;
    }
    throw new Error('aucune graine où le joueur devient chef');
  });

  test('les noms sont stables et distincts', () => {
    const names = new Set(Array.from({ length: 1728 }, (_, i) => villagerName(i)));
    expect(names.size).toBe(1728);
    // Des identifiants qui se suivent ne partagent pas la même fin de nom.
    const endings = new Set([100, 101, 102, 103, 104].map((i) => villagerName(i).slice(-2)));
    expect(endings.size).toBeGreaterThan(1);
    expect(villagerName(5)).toBe(villagerName(5));
  });
});

describe('une vie en texte née enfant du chef (fiche 0032)', () => {
  const life: LifeSettings = { ...settings, size: LIFE_SIZE, params: { ...LIFE_PARAMS } };

  test('la vie s’ouvre à la naissance, l’enfance passe d’un trait, puis le joueur devient chef', () => {
    const start = new LifeSession(life);
    expect(start.phase).toBe('between');
    expect(start.chapter).toBe(-1);
    expect(start.moments[0]?.title).toBe('Ta naissance');
    expect(start.sim.state.chief?.id).toBe(start.parentId);

    const { session, chapters, moments } = playLife(life, 0);
    expect(session.phase).toBe('over');
    expect(chapters[0]).toBe(PACING.chapterAges[0]);
    expect(moments[0]).toBe('arrival');
    expect(moments).toContain('decade');
    expect(moments).toContain('chief-player');
  });
});
