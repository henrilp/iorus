/**
 * Le guide d'une première vie (fiche 0041) : une suite d'étapes, chacune avec un but sur la carte (que le chemin rouge
 * montre) et une bulle de texte qui n'arrête pas le temps. Les étapes se déclenchent sur l'état de la partie (une
 * journée de l'enfance, un enterrement, la première pêche…), jamais sur une saison écrite à la main : le guide marche sur
 * toute graine.
 *
 * Le guide ne fait aucun geste et n'ajoute aucune saison vécue : une vie guidée et une vie sans guide, sur la même
 * graine, se comparent (fiche 0034). Pas de Phaser ni de DOM ici.
 */
import { isAdult } from '../../sim';
import { villagerName } from '../../vie/names';
import { LIFE_PACING, type GoalPlace, type Line, type WalkSession } from './walk';

/** Où le guide envoie le joueur : un lieu, ou un villageois à qui parler. */
export type GuideTarget = { place: GoalPlace } | { villager: number };

export interface GuideStep {
  /** Identifiant stable de l'étape, pour ne la montrer qu'une fois. */
  id: string;
  target: GuideTarget | null;
  text: Line[];
}

/** Ce que le joueur a fait, que l'interface dit au guide. */
export type GuideEvent =
  | { kind: 'arrive'; place: GoalPlace }
  | { kind: 'talk'; id: number }
  | { kind: 'granaryInside' }
  | { kind: 'funeralDone'; starved: boolean };

export class Guide {
  private readonly session: WalkSession;
  /** Les étapes faites, par identifiant. */
  private readonly done = new Set<string>();
  /** La saison où l'on a vu le dernier enterrement d'un mort de faim, pour la visite au grenier qui suit. */
  private starvedFuneralSeason = -1;
  private granaryVisitSeason = -1;
  /** Bulles fermées par le joueur. */
  private readonly dismissed = new Set<string>();

  constructor(session: WalkSession) {
    this.session = session;
  }

  /** L'interface dit ce que le joueur vient de faire. */
  notify(e: GuideEvent): void {
    const step = this.current();
    if (e.kind === 'funeralDone') {
      if (e.starved && this.starvedFuneralSeason < 0) this.starvedFuneralSeason = this.session.sim.state.season;
      if (step?.id.startsWith('funeral')) this.done.add(step.id);
      return;
    }
    if (e.kind === 'granaryInside') this.granaryVisitSeason = this.session.sim.state.season;
    // Rentrer chez soi n'est fait qu'en dormant : la journée se termine.
    if (!step || !step.target || step.id.startsWith('home')) return;
    const t = step.target;
    const hit =
      // Au grenier, il faut entrer : y arriver ne suffit pas.
      ('place' in t && ((e.kind === 'arrive' && e.place === t.place && t.place !== 'granary') || (e.kind === 'granaryInside' && t.place === 'granary'))) ||
      ('villager' in t && e.kind === 'talk' && e.id === t.villager);
    if (hit) this.done.add(step.id);
  }

  /** Fermer la bulle de l'étape en cours (le but reste). */
  dismiss(): void {
    const step = this.current();
    if (step) this.dismissed.add(step.id);
  }

  /** Vrai si la bulle de l'étape en cours a été fermée. */
  get hidden(): boolean {
    const step = this.current();
    return !step || this.dismissed.has(step.id);
  }

  /** L'étape en cours, s'il en est une ; null quand le guide n'a rien à dire. */
  current(): GuideStep | null {
    const s = this.session;
    if (s.phase !== 'alive' || !s.player || !s.walking) return null;
    const season = s.sim.state.season;
    const age = s.ageYears;
    const key = (name: string) => `${name}@${season}`;
    const first = (...steps: GuideStep[]) => steps.find((st) => !this.done.has(st.id)) ?? null;
    const parent = s.byId(s.parentId);

    // Un enterrement : le premier est expliqué ; tous mènent au cimetière.
    if (s.funeralWaiting) {
      const f = s.funeral!;
      const firstFuneral = !this.done.has('funeral-seen');
      const names = f.dead.map((id) => villagerName(id)).join(', ');
      // Qui parle : le parent d'un enfant (son visage est dans la bulle), sinon personne. Le texte dit « je » s'il parle.
      const speaker = !s.playerAdult ? parent : undefined;
      const chiefDead = f.chiefDied;
      const opening: Line = chiefDead
        ? { key: speaker ? 'guide.funeral.chiefParent' : 'guide.funeral.chief', vars: { names } }
        : speaker && s.sim.state.chief?.id === speaker.id
          ? { key: 'guide.funeral.firstChief', vars: { names } }
          : { key: speaker ? 'guide.funeral.firstParent' : 'guide.funeral.first', vars: { names } };
      const st: GuideStep = {
        id: key('funeral'),
        target: { place: 'cemetery' },
        text: firstFuneral || chiefDead ? [opening, { key: 'guide.funeral.path' }] : [{ key: 'guide.funeral.again' }],
      };
      return st;
    }
    if (!this.done.has('funeral-seen') && s.funeral?.stage === 'done') this.done.add('funeral-seen');

    // Juste après l'enterrement d'un mort de faim : aller voir le grenier.
    if (this.starvedFuneralSeason === season && this.granaryVisitSeason !== season) {
      return first({ id: key('starved-granary'), target: { place: 'granary' }, text: [{ key: 'guide.starved.granary' }] }, ...this.homeStep(key));
    }

    if (!s.playerAdult) {
      const days = LIFE_PACING.childDays;
      if (s.walkReason !== 'child') return first(...this.homeStep(key));
      if (age === days[0]) {
        const near = s.sim
          .neighbors(s.playerId, 8)
          .filter((v) => v.home !== s.player!.home && isAdult(v, s.p))
          .slice(0, 1)[0];
        return first(
          // Le parent parle (son visage est dans la bulle) : il dit « je ». Sans parent, le jeu le dit.
          { id: key('day6-cabin'), target: { place: 'cabin' }, text: [{ key: parent ? 'guide.day6.cabinParent' : 'guide.day6.cabin' }] },
          ...(near ? [{ id: key('day6-talk'), target: { villager: near.id }, text: [{ key: 'guide.day6.talk', vars: { name: villagerName(near.id) } }] } as GuideStep] : []),
          { id: key('day6-granary'), target: { place: 'granary' }, text: [{ key: 'guide.day6.granary' }] },
          ...this.homeStep(key),
        );
      }
      if (age === days[1]) {
        return first({ id: key('day10-granary'), target: { place: 'granary' }, text: [{ key: 'guide.day10.granary', vars: { due: s.due } }] }, ...this.homeStep(key));
      }
      // L'hiver des 14 ans (fiche 0046) : un pêcheur voisin dit ce que le gel change à la pêche.
      const fisher = s.winter
        ? s.sim
            .neighbors(s.playerId, 8)
            .filter((v) => v.home !== s.player!.home && s.factFor(v.id) === 'winter')
            .slice(0, 1)[0]
        : undefined;
      return first(
        ...(fisher ? [{ id: key('day14-winter'), target: { villager: fisher.id }, text: [{ key: 'guide.day14.winter', vars: { name: villagerName(fisher.id) } }] } as GuideStep] : []),
        ...(parent ? [{ id: key('day14-parent'), target: { villager: parent.id }, text: [{ key: 'guide.day14.parent' }] } as GuideStep] : []),
        ...this.homeStep(key),
      );
    }

    // Les premières journées d'adulte : pêcher, porter au grenier, dormir.
    if (s.playerIsChief) {
      if (s.walkReason !== 'firstChief') return null;
      return first(
        ...(s.chiefMustFish ? [{ id: key('chief-fish'), target: { place: 'cabin' }, text: [{ key: 'guide.chief.fish', vars: { n: Math.ceil(s.chiefTarget - 1e-9) } }] } as GuideStep] : []),
        { id: key('chief-granary'), target: { place: 'granary' }, text: [{ key: 'guide.chief.granary' }] },
        ...this.homeStep(key),
      );
    }
    if (s.walkReason !== 'firstAdult') return null;
    if (s.casts === null) return { id: key('adult-cabin'), target: { place: 'cabin' }, text: [{ key: 'guide.adult.cabin' }] };
    if (s.canGive()) return { id: key('adult-granary'), target: { place: 'granary' }, text: [{ key: 'guide.adult.granary', vars: { due: s.due } }] };
    return first(...this.homeStep(key));
  }

  /** Rentrer dormir, une fois la journée finie seulement : avant le soir, rien ne presse (on se promène, on parle). */
  private homeStep(key: (name: string) => string): GuideStep[] {
    if (!this.session.dayOver) return [];
    return [{ id: key('home'), target: { place: 'home' }, text: [{ key: 'guide.home' }] }];
  }
}
