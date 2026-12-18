/**
 * Ce que disent les villageois quand on leur pose une question (fiche 0038). Tout vient du moteur, par des règles
 * écrites ici une fois pour toutes, et montrées au joueur dans l'aide (« Comment ils parlent ») :
 *
 * - sur eux-mêmes, ils disent vrai, en mots et jamais en chiffres : ce qu'ils paient du dû cette saison, leur
 *   modération au lac, leur peur de l'amende ;
 * - sur les autres, ils disent ce qu'ils en croient (leurs croyances du moteur), qui peut être faux ;
 * - leur influençabilité donne le ton : peu influençables, ils parlent d'eux ; très influençables, des autres.
 *
 * Leur disposition n'est jamais dite : c'est ce que le joueur devine en les regardant faire.
 *
 * Chaque grandeur, entre 0 et 1, est coupée en trois tiers égaux, un mot par tiers : aucun seuil choisi à la main.
 * Poser une question ne change rien à la partie. Ce module n'importe ni Phaser ni le DOM.
 */
import type { TextKey } from '../../i18n';
import type { LastActions, SimParams, Villager } from '../../sim';
import type { Forecast, Line } from './walk';

export type QuestionId = 'how' | 'granary' | 'lake' | 'sanctions' | 'watch';

export interface Question {
  id: QuestionId;
  label: Line;
  answer: Line[];
}

/** Le visage dans la boîte de dialogue : son âge et son humeur viennent de son état dans le moteur. */
export interface Face {
  id: number;
  stage: 'child' | 'adult' | 'elder';
  mood: 'neutral' | 'hungry' | 'fined';
  chief: boolean;
}

/** Âge (en années) à partir duquel les cheveux grisonnent sur le portrait. Affichage seul : le moteur l'ignore. */
export const ELDER_AGE = 45;

/** Le tiers d'une valeur entre 0 et 1 : 0 sous 1/3, 1 sous 2/3, 2 au-delà. */
export function third(x: number): 0 | 1 | 2 {
  return x < 1 / 3 ? 0 : x < 2 / 3 ? 1 : 2;
}

/** La peur telle qu'elle agit dans le moteur : la mémoire des amendes rapportée à `fearSaturation`, au plus 1. */
export function fearFactor(fear: number, p: Pick<SimParams, 'fearSaturation'>): number {
  return Math.min(1, fear / p.fearSaturation);
}

type Words = readonly [TextKey, TextKey, TextKey];

/**
 * Le registre : chaque grandeur que disent les villageois, ce qu'elle est dans le moteur, et ses trois mots (du tiers
 * le plus bas au plus haut). L'aide du jeu le montre tel quel.
 */
export interface Scale {
  id: 'tone' | 'beliefShare' | 'restraint' | 'beliefRestraint' | 'fearGranary' | 'fearLake';
  /** Ce qu'est la grandeur, dit au joueur dans l'aide. */
  what: TextKey;
  words: Words;
}

export const SCALES: readonly Scale[] = [
  {
    id: 'tone',
    what: 'life.speech.scale.tone',
    words: ['life.speech.tone.low', 'life.speech.tone.mid', 'life.speech.tone.high'],
  },
  {
    id: 'beliefShare',
    what: 'life.speech.scale.beliefShare',
    words: ['life.speech.beliefShare.low', 'life.speech.beliefShare.mid', 'life.speech.beliefShare.high'],
  },
  {
    id: 'restraint',
    what: 'life.speech.scale.restraint',
    words: ['life.speech.restraint.low', 'life.speech.restraint.mid', 'life.speech.restraint.high'],
  },
  {
    id: 'beliefRestraint',
    what: 'life.speech.scale.beliefRestraint',
    words: ['life.speech.beliefRestraint.low', 'life.speech.beliefRestraint.mid', 'life.speech.beliefRestraint.high'],
  },
  {
    id: 'fearGranary',
    what: 'life.speech.scale.fearGranary',
    words: ['life.speech.fearGranary.low', 'life.speech.fearGranary.mid', 'life.speech.fearGranary.high'],
  },
  {
    id: 'fearLake',
    what: 'life.speech.scale.fearLake',
    words: ['life.speech.fearLake.low', 'life.speech.fearLake.mid', 'life.speech.fearLake.high'],
  },
];

const scale = (id: Scale['id']): Scale => SCALES.find((s) => s.id === id)!;

/** La phrase du tiers où tombe `x` sur l'échelle `id`. */
export function say(id: Scale['id'], x: number): Line {
  return { key: scale(id).words[third(x)] };
}

/**
 * Ce qu'il paie du dû cette saison, en mots, d'après ce que le moteur lui fait faire (la prévision exacte de la
 * saison) : tout, une partie ou rien, et s'il donne en plus. Les mots ne sont pas des tiers : ce sont des faits.
 */
export function paymentKey(f: Pick<Forecast, 'owed' | 'paid' | 'gift'>): TextKey {
  if (f.owed <= 0) return f.gift > 0 ? 'life.speech.paid.noDueGift' : 'life.speech.paid.noDue';
  if (f.paid >= f.owed) return f.gift > 0 ? 'life.speech.paid.allGift' : 'life.speech.paid.all';
  return f.paid > 0 ? 'life.speech.paid.part' : 'life.speech.paid.none';
}

/** Vrai s'il paie tout ce qu'il peut sans que cela suffise : ses repas passent avant le dû. */
export function cannotPayMore(f: Pick<Forecast, 'owed' | 'paid' | 'payable'>): boolean {
  return f.paid < f.owed && f.payable < f.owed && f.paid >= f.payable;
}

/** Ce que le jeu sait du villageois et du joueur au moment où l'on parle. */
export interface SpeechInput {
  v: Villager;
  p: SimParams;
  /** La prévision exacte de sa saison ; absente pour un enfant. */
  f: Forecast | undefined;
  role: 'child' | 'chief' | 'adult';
  ageYears: number;
  /** Les lignes de la saison déjà vécues à l'écran (sa pêche), dites seulement une fois qu'on l'a vu pêcher. */
  catchLine: Line | null;
  /** Ce que dit le chef de ses règles. */
  chiefLines: Line[];
  /** Pour un enfant : qui il est et quand il pêchera. */
  childLines: Line[];
  /** Vrai si sa croyance se forme en partie sur ce que fait le joueur (la règle même du moteur). */
  seesPlayer: boolean;
  /** Ce qu'a fait le joueur la saison dernière. */
  playerLast: LastActions | null;
  playerId: number;
  /** Vrai si le joueur l'observe. */
  playerObserves: boolean;
  name: (id: number) => string;
  /** Un proche mort dans l'année (fiche 0041) : il le dit d'abord, quand on lui demande comment il va. */
  mourning?: Line | null;
}

export interface Speech {
  face: Face;
  greeting: Line[];
  /** Une remarque du jeu, pas du villageois (le joueur l'observe). */
  note: Line | null;
  questions: Question[];
}

const r1 = (x: number) => Math.round(x * 10) / 10;

export function speak(input: SpeechInput): Speech {
  const { v, p, f, role } = input;
  const fines = v.last.sanctionsReceived + v.last.lakeSanctionsReceived;
  const mood: Face['mood'] = v.hungerSeasons > 0 ? 'hungry' : fines > 0 ? 'fined' : 'neutral';
  const stage: Face['stage'] = role === 'child' ? 'child' : input.ageYears >= ELDER_AGE ? 'elder' : 'adult';
  const face: Face = { id: v.id, stage, mood, chief: role === 'chief' };
  const questions: Question[] = [];
  const ask = (id: QuestionId, answer: Line[]) => questions.push({ id, label: { key: `life.speech.ask.${id}` as TextKey }, answer });

  if (role === 'child') {
    const childHow: Line[] = input.mourning ? [input.mourning] : [];
    if (v.hungerSeasons > 0 || !input.mourning) childHow.push({ key: v.hungerSeasons > 0 ? 'life.talk.hungry' : 'life.speech.childFine', vars: { n: v.hungerSeasons } });
    ask('how', childHow);
    return { face, greeting: input.childLines, note: null, questions };
  }

  const greeting: Line[] =
    role === 'chief' ? input.chiefLines : [{ key: mood === 'hungry' ? 'life.speech.hello.hungry' : mood === 'fined' ? 'life.speech.hello.fined' : 'life.speech.hello.neutral' }];

  // Comment ça va ? Sa saison, sa réserve, la faim et le secours : des faits, en poissons.
  const how: Line[] = [];
  if (input.mourning) how.push(input.mourning);
  if (input.catchLine) how.push(input.catchLine);
  if (v.last.relief > 0) how.push({ key: 'life.talk.relief', vars: { relief: r1(v.last.relief) } });
  how.push({ key: 'life.talk.wealth', vars: { wealth: Math.round(v.wealth) } });
  if (v.hungerSeasons > 0) how.push({ key: 'life.talk.hungry', vars: { n: v.hungerSeasons } });
  ask('how', how);

  // Et le grenier ? Ce qu'il en fait (vrai), ce qu'il croit des autres (une croyance), et le ton.
  const actor = role === 'adult' && f?.actor === true;
  const granary: Line[] = [];
  if (actor) {
    granary.push({ key: paymentKey(f) });
    if (cannotPayMore(f)) granary.push({ key: 'life.speech.paid.cannot' });
  } else granary.push({ key: 'life.speech.chief.granary' });
  granary.push(say('beliefShare', v.beliefShare));
  if (actor) granary.push(say('tone', v.influence));
  ask('granary', granary);

  // Et la pêche ? Sa modération au lac cette saison (vraie), ce qu'il croit de celle des autres, et le ton.
  const lake: Line[] = [];
  if (actor) lake.push(say('restraint', f.restraint));
  else lake.push({ key: 'life.speech.chief.lake' });
  lake.push(say('beliefRestraint', v.beliefRestraint));
  if (actor) lake.push(say('tone', v.influence));
  ask('lake', lake);

  // Et les sanctions ? Sa peur de l'amende dans chaque domaine, et qui l'a mis à l'amende la saison dernière. La
  // question n'est posée que si les sanctions sont autorisées, ou s'il en garde la peur.
  const fg = fearFactor(v.fearGranary, p);
  const fl = fearFactor(v.fearLake, p);
  if (p.sanctionsEnabled || p.lakeSanctionsEnabled || fines > 0 || third(fg) > 0 || third(fl) > 0) {
    const sanctions: Line[] = [];
    if (!p.sanctionsEnabled && !p.lakeSanctionsEnabled) sanctions.push({ key: 'life.speech.noSanctions' });
    if (p.sanctionsEnabled || third(fg) > 0) sanctions.push(say('fearGranary', fg));
    if (p.lakeSanctionsEnabled || third(fl) > 0) sanctions.push(say('fearLake', fl));
    if (fines > 0) {
      const ids = [...new Set(v.last.punishedBy)];
      const you = ids.includes(input.playerId);
      const names = ids.filter((id) => id !== input.playerId).map(input.name).join(', ');
      const key: TextKey = you ? (names ? 'life.speech.punished.youAnd' : 'life.speech.punished.you') : names ? 'life.speech.punished.by' : 'life.speech.punished.some';
      sanctions.push({ key, vars: { names, lost: fines * p.sanctionFine } });
    }
    ask('sanctions', sanctions);
  }

  // Tu me regardes ? Seulement s'il regarde vraiment le joueur : sa croyance se forme en partie sur ce qu'il le voit faire.
  if (input.seesPlayer) {
    const me = input.playerLast;
    const watch: Line[] = [];
    if (me?.actor && me.surplus > 0) watch.push({ key: 'life.talk.seesYou', vars: { given: r1(me.deposited), surplus: r1(me.surplus) } });
    else if (me?.actor) watch.push({ key: 'life.talk.seesYouNoSurplus', vars: { caught: r1(me.caught) } });
    else watch.push({ key: 'life.talk.seesYouIdle' });
    watch.push({ key: 'life.speech.watchBelief' });
    ask('watch', watch);
  }

  const note: Line | null = input.playerObserves ? { key: 'life.talk.youSee', vars: { name: input.name(v.id) } } : null;
  return { face, greeting, note, questions };
}
