/**
 * L'interface d'une vie à pied (fiches 0030 et 0031), en HTML par-dessus le village : le bandeau, l'invite du moment,
 * les gestes à la cabane et au grenier, les paroles des villageois, les cartes, la ligne de conduite et les règles
 * du village (que le joueur chef peut changer pendant son mandat).
 *
 * Tant qu'un panneau ou une carte est ouvert, le joueur ne bouge plus et le temps ne passe pas.
 *
 * Fiche 0041 : le but du moment en bandeau (« Y aller »), le guide d'une première vie en bulle, l'enterrement, l'intérieur
 * du grenier, et le chemin rouge (montré aux événements, toujours ou jamais, au choix du joueur).
 */
import { DICTIONARIES, formatNumber, getLang, setLang, tr as trBase, type TextKey } from '../../i18n';
import { isAdult, type PlayerConduct } from '../../sim';
import { villagerName } from '../../vie/names';
import type { LifeBook } from '../core/lifeBook';
import { HAULS, LIFE_PACING, dueChoices, type Card, type CardChoice, type Line, type TimelineMark, type WalkSession } from '../core/walk';
import { Guide, type GuideTarget } from '../core/guide';
import { GRANARY_HIGH, granaryLevel, villageNeed } from '../core/mapState';
import { SCALES, type Face, type QuestionId } from '../core/speech';
import { hasFished as hasFishedAt, hasGiven } from '../core/walkChoreo';
import type { WalkContext } from '../scenes/WalkScene';
import { el } from './dom';
import { LAKE_BIRDS, LAKE_FISH } from '../core/mapState';
import { drawNet } from './net';
import { drawPortrait } from './portrait';

export interface LifeHooks {
  /** Animation : le joueur dépose n poissons au grenier. */
  give(n: number): void;
  /** Animation : un lancer depuis la cabane, qui rapporte `fish` poissons dans le panier. */
  cast(fish?: number): void;
  /** Le joueur marche vers ce villageois. */
  walkTo(id: number): void;
  distanceTo(id: number): number;
  replay(): void;
  newLife(): void;
  /** Revenir au geste `index` de cette vie : la refaire jusque-là, puis rejouer depuis ce choix (fiche 0034). */
  rewind(index: number): void;
  /** Le joueur suit le chemin jusqu'au but du moment (fiche 0041). */
  goToGoal(): void;
  /** Entrer dans le grenier, et en sortir : la vue d'intérieur (fiche 0041). */
  enterGranary(): void;
  leaveGranary(): void;
  /** Entrer dans une maison (la sienne ou une autre), et en sortir (fiche 0044). */
  enterHouse(home: number): void;
  leaveHouse(): void;
  /** Entrer dans une cabane de pêche, et en sortir. */
  enterCabin(home: number): void;
  leaveCabin(): void;
  /** Garder la vie dans le navigateur (fiche 0043). */
  persist(): void;
  /** Le lien de cette vie, à partager. */
  share(): Promise<string>;
  /** Revenir à l'accueil ; la vie est gardée. */
  home(): void;
}

/** Quand montrer le chemin rouge : aux événements (par défaut), toujours, ou jamais. */
export type PathMode = 'events' | 'always' | 'never';
const PATH_KEY = 'iorus.path';

function storedPathMode(): PathMode {
  try {
    const v = globalThis.localStorage?.getItem(PATH_KEY);
    if (v === 'always' || v === 'never' || v === 'events') return v;
  } catch {
    // Stockage indisponible : le réglage par défaut.
  }
  return 'events';
}

type Panel = 'talk' | 'granary' | 'cabin' | 'chiefCabin' | 'cabinVisit' | 'funeral' | 'conduct' | 'neighbors' | 'rules' | 'help' | 'house';
/** Les panneaux qu'un clic dans la scène ferme : rien n'y attend de réponse. */
const DISMISSIBLE: ReadonlySet<Panel> = new Set<Panel>(['talk', 'conduct', 'neighbors', 'rules', 'help']);

/** Les pièces où l'on entre : la scène de l'intérieur se montre à gauche du panneau (fiche 0044). */
const ROOMS: ReadonlySet<Panel> = new Set(['granary', 'house', 'cabin', 'chiefCabin', 'cabinVisit']);
/** Les pièces où le temps passe pendant qu'on y est : on y voit venir les gens. */
const LIVING_ROOMS: ReadonlySet<Panel> = new Set(['granary', 'house', 'cabinVisit']);

/**
 * Les mots de la ligne de conduite au grenier et ce que reçoit le moteur (fiches 0022 et 0035) : la part du dû payée,
 * et le don en plus, de 0 à 1 (1 : le plus haut).
 */
const SHARE_STANCES: { key: TextKey; share: number | 'neighbors'; gift: number }[] = [
  { key: 'life.stance.share.none', share: 0, gift: 0 },
  { key: 'life.stance.share.half', share: 0.5, gift: 0 },
  { key: 'life.stance.neighbors', share: 'neighbors', gift: 0 },
  { key: 'life.stance.share.due', share: 1, gift: 0 },
  { key: 'life.stance.share.duePlus', share: 1, gift: 1 },
];
/** Une part (0 à 1) en pourcentage entier. */
const pct = (x: number) => Math.round(x * 100);

const RESTRAINT_STANCES: { key: TextKey; value: number | 'neighbors' }[] = [
  { key: 'life.stance.fish.max', value: 0 },
  { key: 'life.stance.fish.some', value: 0.4 },
  { key: 'life.stance.neighbors', value: 'neighbors' },
  { key: 'life.stance.fish.little', value: 0.8 },
  { key: 'life.stance.fish.none', value: 1 },
];

/**
 * Sur un écran tactile (sans survol, au doigt), les textes qui parlent du clavier ont une variante « .touch » qui
 * parle du toucher, et les rappels de touches ne s'affichent pas. La question est reposée à chaque texte : passer en
 * mode tactile (l'affichage adaptatif des outils du navigateur, une tablette qu'on branche) change les textes sans
 * recharger la page.
 */
const touchQuery = typeof matchMedia === 'function' ? matchMedia('(hover: none) and (pointer: coarse)') : null;
const isTouch = (): boolean => touchQuery?.matches ?? false;

function touchKey(key: TextKey): TextKey {
  if (!isTouch()) return key;
  const k = `${key}.touch`;
  return k in DICTIONARIES.fr ? (k as TextKey) : key;
}

const tr = (key: TextKey, vars?: Record<string, string | number>): string => trBase(touchKey(key), vars);

export const line = (l: Line): string => tr(l.key, formatVars(l.vars));

/** Passe le focus au bouton suivant (ou précédent) d'une carte ou d'un panneau, en boucle. */
function moveFocus(box: HTMLElement, delta: number): void {
  const buttons = [...box.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter((b) => b.offsetParent !== null && !b.classList.contains('life-close'));
  if (buttons.length === 0) return;
  const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = i < 0 ? (delta > 0 ? 0 : buttons.length - 1) : (i + delta + buttons.length) % buttons.length;
  buttons[next]!.focus();
}

/** Les saisons, du printemps à l'hiver, dans le bandeau. */
const SEASON_ICONS = ['🌱', '☀️', '🍂', '❄️'];

/** Le jour en arc de soleil (journée vécue), ou la saison qui passe (vue d'en haut) : un point sur un demi-cercle. */
function sunDial(progress: number, day: boolean, title: string): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 44 26');
  svg.setAttribute('class', `life-sun${day ? ' day' : ''}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', title);
  const t = document.createElementNS(ns, 'title');
  t.textContent = title;
  const arc = document.createElementNS(ns, 'path');
  arc.setAttribute('d', 'M4 23 A18 18 0 0 1 40 23');
  arc.setAttribute('class', 'life-sun-arc');
  const ground = document.createElementNS(ns, 'line');
  ground.setAttribute('x1', '1');
  ground.setAttribute('x2', '43');
  ground.setAttribute('y1', '23.5');
  ground.setAttribute('y2', '23.5');
  ground.setAttribute('class', 'life-sun-ground');
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('r', '4');
  dot.setAttribute('class', 'life-sun-dot');
  placeSun(dot, progress);
  svg.append(t, arc, ground, dot);
  return svg;
}

function placeSun(dot: SVGCircleElement, progress: number): void {
  const a = Math.PI * (1 - Math.max(0, Math.min(1, progress)));
  dot.setAttribute('cx', (22 + 18 * Math.cos(a)).toFixed(2));
  dot.setAttribute('cy', (23 - 18 * Math.sin(a)).toFixed(2));
}

function formatVars(vars: Line['vars'] = {}): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) out[k] = typeof v === 'number' && !Number.isInteger(v) ? formatNumber(v) : v;
  return out;
}

export class LifeUI {
  private readonly session: WalkSession;
  private readonly hooks: LifeHooks;
  private readonly bar = el('div', { class: 'life-bar' });
  /** L'invite du moment ; on peut aussi la toucher ou la cliquer à la place de la touche E. */
  private readonly prompt = el('button', { type: 'button', class: 'life-prompt' });
  private readonly goalBox = el('div', { class: 'life-goal', hidden: true });
  private readonly hintBox = el('div', { class: 'life-hint', hidden: true, role: 'note' });
  /**
   * Le bandeau passe sur deux lignes quand l'écran est étroit : l'objectif, puis la bulle du guide, se posent sous sa
   * hauteur réelle, pour ne jamais cacher ses boutons.
   */
  private readonly stacking = new ResizeObserver(() => {
    const bottom = (box: HTMLElement) => (box.hidden ? 0 : box.offsetTop + box.offsetHeight);
    const style = this.bar.parentElement?.style;
    style?.setProperty('--bar-bottom', `${bottom(this.bar)}px`);
    style?.setProperty('--goal-bottom', `${Math.max(bottom(this.bar), bottom(this.goalBox))}px`);
  });
  private goalKey = '';
  /** Le guide d'une première vie, s'il est actif. */
  readonly guide: Guide | null;
  private pathMode: PathMode = storedPathMode();
  private lastPlace: WalkContext['place'] = null;
  private readonly panelBox = el('section', { class: 'life-panel', hidden: true });
  private readonly cardBox = el('div', { class: 'life-card-wrap', hidden: true });
  private readonly toast = el('div', { class: 'life-toast', hidden: true, role: 'status' });
  /** La frise de la fin : la vie choix par choix, et les vies de ce village côte à côte. */
  private readonly timelineBox = el('div', { class: 'life-card-wrap', hidden: true });
  private readonly book: LifeBook;
  private panel: Panel | null = null;
  private context: WalkContext = { place: null, near: null, afloat: false, door: null, cabin: null };
  /** La maison ou la cabane où l'on est entré. */
  private roomHome: number | null = null;
  /** La pièce d'où l'on parle à quelqu'un : on y revient en fermant la conversation. */
  private returnTo: Panel | null = null;
  /** Dormir avant le soir, ou sans avoir pêché : la question attend sa réponse. */
  private confirmSleep = false;
  private granarySeen = '';
  /** L'invitation montrée (fiche 0044) : la saison où on l'a écartée, et jusqu'à quand elle retient le temps. */
  private inviteDismissed = -1;
  private inviteUntil = 0;
  private inviteKey = '';
  private readonly inviteBox = el('div', { class: 'life-invite life-bubble', hidden: true, role: 'status' });
  /** Vrai une fois la carte de l'enterrement ouverte : en quittant le cimetière, l'enterrement se termine. */
  private funeralSeen = false;
  private houseDayOver = false;
  private talking: number | null = null;
  /** La question posée en dernier (null : le salut), et celles déjà posées dans cette conversation. */
  private talkAsked: QuestionId | null = null;
  private readonly talkSeen = new Set<QuestionId>();
  /** Le texte qui s'écrit lettre à lettre ; `finishTyping` l'affiche d'un coup. */
  private typingTimer = 0;
  private finishTyping: (() => void) | null = null;
  /** Le dernier texte écrit en entier, pour ne pas le réécrire quand le panneau se redessine. */
  private typedKey = '';
  private pending = 0;
  private cardShown: Card | null = null;
  private toastTimer = 0;
  /** Les nouvelles de la famille déjà prises dans la file, et celles qui attendent leur tour. */
  private noticesTaken = 0;
  private readonly storyQueue: string[][] = [];
  private firstGranaryShown = false;
  private paused = false;
  private firstCabinShown = false;
  /** Sur petit écran, les boutons du bandeau se replient derrière « Menu ». */
  private menuOpen = false;
  private readonly onKey = (e: KeyboardEvent) => this.key(e);

  constructor(root: HTMLElement, session: WalkSession, hooks: LifeHooks, book: LifeBook, options: { guided: boolean } = { guided: false }) {
    this.session = session;
    this.hooks = hooks;
    this.book = book;
    this.guide = options.guided ? new Guide(session) : null;
    root.replaceChildren(this.bar, this.goalBox, this.hintBox, this.inviteBox, this.prompt, this.panelBox, this.toast, this.cardBox, this.timelineBox);
    // Un bandeau à lire (un lien à copier) ne se ferme que par sa croix.
    this.toast.addEventListener('click', () => {
      if (!this.toast.classList.contains('sticky')) this.hideToast();
    });
    // Une vie reprise à un geste a déjà eu ses nouvelles : on ne les remontre pas.
    this.noticesTaken = session.notices.length;
    this.prompt.addEventListener('click', () => this.interact());
    // Passer du clavier au toucher, ou l'inverse : les textes ouverts se réécrivent.
    touchQuery?.addEventListener('change', () => {
      this.refresh();
      if (this.panel !== null) this.renderPanel();
    });
    document.addEventListener('keydown', this.onKey);
    this.stacking.observe(this.bar);
    this.stacking.observe(this.goalBox);
    this.refresh();
    if (session.resumedAt !== null) this.showToast([tr('life.timeline.resumed', { age: session.resumedAt })]);
  }

  destroy(): void {
    document.removeEventListener('keydown', this.onKey);
    this.stacking.disconnect();
    window.clearTimeout(this.toastTimer);
  }

  /** La vitesse à laquelle le temps passe : 0 en pause, 1 sinon (fiche 0039 : plus de vitesses à choisir). */
  speed(): number {
    return this.paused ? 0 : 1;
  }

  private togglePause(): void {
    this.paused = !this.paused;
    this.renderBar();
    this.renderPrompt();
  }

  /** Un panneau, une carte, la frise ou le menu ouvert : le joueur ne bouge plus dans le village. */
  busy(): boolean {
    // L'enterrement ne retient pas le joueur : il peut marcher parmi les proches et leur parler (fiche 0044).
    return (this.panel !== null && this.panel !== 'funeral') || this.session.cards.length > 0 || !this.timelineBox.hidden || this.menuOpen;
  }

  /**
   * Le temps s'arrête : une carte, la frise, le menu, un panneau. Dans une maison, au grenier ou dans la cabane d'un
   * autre, il passe : on y voit les gens aller et venir (fiche 0044).
   */
  frozen(): boolean {
    if (this.session.cards.length > 0 || !this.timelineBox.hidden || this.menuOpen) return true;
    // Une invitation retient un moment le temps qui passe, pour qu'on ait le temps d'y répondre.
    if (this.inviteShown() && performance.now() < this.inviteUntil) return true;
    return this.panel !== null && !(LIVING_ROOMS.has(this.panel) && !this.confirmSleep);
  }

  /** Dans une pièce, le joueur ne bouge pas tant qu'une conversation ou une question est ouverte. */
  roomLocked(): boolean {
    return this.panel === 'talk' || this.confirmSleep || this.session.cards.length > 0 || this.menuOpen;
  }

  /**
   * Un clic dans le village ou dans une pièce : le menu ouvert, une conversation ou un panneau du menu (aide, voisinage,
   * règles et carnet, ligne de conduite) se ferme, et le clic fait son effet. Dans une pièce, on revient à la pièce.
   * Une carte et la frise retiennent toujours le joueur. Renvoie vrai si plus rien ne le retient dans le village.
   */
  releaseForClick(): boolean {
    if (this.session.cards.length > 0 || !this.timelineBox.hidden) return !this.busy();
    if (this.menuOpen) {
      this.menuOpen = false;
      this.renderBar();
    }
    if (this.panel !== null && DISMISSIBLE.has(this.panel)) this.close();
    return !this.busy();
  }

  /** Comme `releaseForClick`, dans une pièce : vrai si le joueur peut y bouger. */
  releaseRoomForClick(): boolean {
    this.releaseForClick();
    return !this.roomLocked();
  }

  /** Le joueur passe la porte de la pièce. */
  leaveRoom(): void {
    if (this.panel !== null && ROOMS.has(this.panel)) this.close();
  }

  /** Le joueur rejoint quelqu'un dans la pièce : la conversation s'ouvre, puis on revient à la pièce. */
  talkInside(id: number): void {
    if (this.panel === null || !ROOMS.has(this.panel)) return;
    this.returnTo = this.panel;
    this.openTalk(id);
  }

  /** Le joueur se sert d'un objet de la pièce : le lit. */
  useInRoom(what: string): void {
    if (what !== 'bed' || this.panel !== 'house') return;
    this.askSleep();
  }

  /**
   * Le lit, chez soi : le soir, on dort ; avant le soir, ou sans avoir pêché quand il le fallait, on demande d'abord.
   */
  private askSleep(): void {
    const s = this.session;
    if (!s.walking || this.roomHome !== s.homeOf(s.playerId)) return;
    if (s.dayOver && !s.sleepWithoutFishing) return this.goToSleep();
    this.confirmSleep = true;
    this.renderPanel();
  }

  private goToSleep(): void {
    const s = this.session;
    this.confirmSleep = false;
    this.close();
    s.sleep();
    this.seasonEnded();
  }

  // --- Ce que la scène dit à l'interface ---

  setContext(ctx: WalkContext): void {
    this.context = ctx;
    const s = this.session;
    if (ctx.place !== this.lastPlace) {
      // Quitter le cimetière après l'enterrement, c'est le finir : les proches repartent.
      if (this.lastPlace === 'cemetery' && s.funeralWaiting && this.funeralSeen) {
        this.lastPlace = ctx.place;
        this.endFuneral();
      }
      this.lastPlace = ctx.place;
      if (ctx.place && ctx.place !== 'cemetery' && s.walking) this.guide?.notify({ kind: 'arrive', place: ctx.place });
      // Arrivé au cimetière, l'enterrement commence, le temps de voir les proches réunis.
      if (ctx.place === 'cemetery' && s.funeralWaiting) {
        window.setTimeout(() => {
          if (this.context.place === 'cemetery' && s.funeralWaiting && !this.busy()) this.open('funeral');
        }, 1200);
      }
    }
    this.renderPrompt();
    this.renderGoal();
  }

  interact(): void {
    const s = this.session;
    if (this.busy() || !s.walking) return;
    const { near } = this.context;
    // Au grenier, à la cabane et devant une porte, il y a du monde : on entre d'abord (un clic sur quelqu'un pour lui
    // parler).
    if (this.enterHere()) return;
    if (near !== null) this.openTalk(near);
  }

  /**
   * Arrivé là où l'on allait pour agir (« Y aller », le cercle rouge, un bâtiment cliqué) : le geste du lieu, comme avec
   * E, mais sans parler à qui se trouve là.
   */
  arrive(): void {
    const s = this.session;
    if (this.busy() || !s.walking) return;
    this.enterHere();
  }

  /** Le geste du lieu où l'on est : l'enterrement, le grenier, sa cabane, une maison, une autre cabane. */
  private enterHere(): boolean {
    const s = this.session;
    const { place, door, cabin } = this.context;
    if (place === 'cemetery' && s.funeralWaiting) this.open('funeral');
    else if (place === 'granary' && !s.funeralWaiting) this.openGranary();
    else if (place === 'cabin' && !s.funeralWaiting) this.openOwnCabin();
    else if (place === 'home' && !s.funeralWaiting) this.openHouse(s.homeOf(s.playerId));
    else if (door !== null && !s.funeralWaiting) this.openHouse(door);
    else if (cabin !== null && !s.funeralWaiting) this.openCabinVisit(cabin);
    else return false;
    return true;
  }

  /** Entrer dans une maison (fiche 0044) : chez soi, sa réserve, un lit, et dormir ; chez un autre, les siens. */
  private openHouse(home: number): void {
    this.roomHome = home;
    this.confirmSleep = false;
    this.hooks.enterHouse(home);
    this.open('house');
  }

  /** Sa cabane : on y pêche si on le peut encore, sinon on la regarde. */
  private openOwnCabin(): void {
    const s = this.session;
    const home = s.homeOf(s.playerId);
    this.roomHome = home;
    this.hooks.enterCabin(home);
    if (s.canFish()) {
      if (s.playerIsChief) this.open('chiefCabin');
      else this.openCabin();
    } else this.open('cabinVisit');
  }

  /** La cabane d'une autre maison : le matériel, la vue sur le lac, et le pêcheur s'il y est. */
  private openCabinVisit(home: number): void {
    this.roomHome = home;
    this.hooks.enterCabin(home);
    this.open('cabinVisit');
  }

  /** Qui habite une maison, pour la nommer : un adulte, sinon un enfant ; null si elle est vide. */
  private houseHead(home: number): number | null {
    const s = this.session;
    const here = s.sim.state.villagers.filter((v) => v.home === home);
    return (here.find((v) => isAdult(v, s.p)) ?? here[0])?.id ?? null;
  }

  /**
   * Ce que la scène montre du but du moment : l'étape du guide, sinon le but de la session ; et si le chemin rouge se
   * montre (aux événements, toujours ou jamais ; toujours pendant le guide).
   */
  guideInfo(): { target: GuideTarget; show: boolean } | null {
    const s = this.session;
    if (s.phase !== 'alive' || !s.walking) return null;
    const step = this.guide?.current();
    if (step?.target) return { target: step.target, show: this.pathMode !== 'never' };
    const goal = s.goal();
    if (!goal) return null;
    const show = this.pathMode === 'always' || (this.pathMode === 'events' && goal.event);
    return { target: { place: goal.place }, show };
  }

  /** Le bandeau du but (« Y aller », « Passer l'enterrement ») et la bulle du guide ; redessinés quand ils changent. */
  private renderGoal(): void {
    const s = this.session;
    const step = this.guide?.current() ?? null;
    const goal = s.goal();
    // Le bandeau dit où aller, en peu de mots ; la bulle du guide explique pourquoi.
    const t = step?.target;
    const text = t
      ? 'place' in t
        ? tr(`life.goal.to.${t.place}`)
        : tr('life.goal.to.villager', { name: villagerName(t.villager) })
      : goal
        ? line(goal.text)
        : '';
    const showGoal = s.phase === 'alive' && s.walking && text !== '' && !this.busy() && this.panel === null;
    const hint = step && !this.guide!.hidden && !this.busy() && this.panel === null ? step.text.map(line) : [];
    const key = `${showGoal}|${text}|${s.funeralWaiting}|${hint.join('|')}|${this.pathMode}`;
    if (key === this.goalKey) return;
    this.goalKey = key;
    this.goalBox.hidden = !showGoal;
    if (showGoal) {
      const go = el('button', { type: 'button', class: 'primary' }, tr('life.goal.go'));
      go.addEventListener('click', () => this.hooks.goToGoal());
      const parts: Node[] = [el('span', { class: 'life-goal-pin', 'aria-hidden': 'true' }), el('span', { class: 'life-goal-text' }, text), go];
      if (s.funeralWaiting) {
        const skip = el('button', { type: 'button' }, tr('life.funeral.skip'));
        skip.addEventListener('click', () => this.endFuneral());
        parts.push(skip);
      }
      this.goalBox.replaceChildren(...parts);
    }
    this.hintBox.hidden = hint.length === 0;
    if (hint.length > 0) {
      const close = el('button', { type: 'button', class: 'life-close', 'aria-label': tr('life.close') }, '×');
      close.addEventListener('click', () => {
        this.guide?.dismiss();
        this.renderGoal();
      });
      // Celui qui parle : le parent d'un enfant, avec son visage et son nom.
      const parent = s.byId(s.parentId);
      const face = parent && !s.playerAdult ? s.faceOf(parent.id) : null;
      const portrait = face ? el('canvas', { class: 'life-hint-portrait', 'aria-hidden': 'true' }) : null;
      if (portrait && face) drawPortrait(portrait, face);
      const who = portrait && parent ? [el('figure', { class: 'life-hint-who' }, portrait, el('figcaption', {}, villagerName(parent.id)))] : [];
      this.hintBox.replaceChildren(close, ...who, el('div', {}, ...hint.map((t) => el('p', {}, t))));
    }
  }

  /** L'enterrement est fini, ou passé : la journée commence. */
  private endFuneral(): void {
    const s = this.session;
    const starved = !!s.funeral?.starved;
    s.endFuneral();
    this.funeralSeen = false;
    this.hooks.persist();
    this.guide?.notify({ kind: 'funeralDone', starved });
    if (this.panel === 'funeral') this.close();
    else this.refresh();
  }

  pick(id: number): void {
    if (!this.session.walking) return;
    if (this.hooks.distanceTo(id) < 40) {
      // Pendant l'enterrement, on parle aux proches, puis on revient à la carte de l'enterrement.
      if (this.panel === 'funeral') this.returnTo = 'funeral';
      this.openTalk(id);
    } else this.hooks.walkTo(id);
  }

  /** Garder la vie dans le navigateur, telle qu'elle est (fiche 0043). */
  persist(): void {
    this.hooks.persist();
  }

  /** Une saison vient de se terminer : bilan, cartes. */
  seasonEnded(): void {
    this.hooks.persist();
    const s = this.session;
    const sum = s.summary;
    // Le bilan d'une saison vécue à pied ; les saisons rapides passent sans bilan, le rendez-vous les résume.
    if (sum && s.phase === 'alive' && s.lastWalked) this.showToast(sum.lines.map(line));
    // Le temps ralentit de lui-même : on dit pourquoi (fiche 0044).
    const why = s.walking && s.walkReason && s.walkReason !== 'asked' ? s.walkReason : null;
    if (why && s.phase === 'alive') this.storyQueue.push([tr(`life.why.${why}`)]);
    // Les nouvelles de la famille, au moment où elles arrivent.
    const notices = this.session.notices;
    for (; this.noticesTaken < notices.length; this.noticesTaken++) this.storyQueue.push(notices[this.noticesTaken]!.map(line));
    if (this.toast.hidden) this.nextStory();
    this.refresh();
  }

  refresh(): void {
    // Une vie finie rejoint les vies de ce village (une seule fois : le carnet ignore une vie déjà gardée).
    if (this.session.facts) this.book.add(this.session);
    this.renderBar();
    this.renderPrompt();
    this.renderCard();
    this.renderGoal();
    this.renderInvite();
  }

  // --- Bandeau ---

  private renderBar(): void {
    const s = this.session;
    const v = s.player;
    const name = villagerName(s.playerId);
    const year = Math.floor(s.sim.state.season / s.p.seasonsPerYear) + 1;
    const face = s.faceOf(s.playerId);
    const portrait = el('canvas', { class: 'life-bar-portrait', 'aria-hidden': 'true' });
    if (face) drawPortrait(portrait, face);
    const who = el(
      'span',
      { class: 'life-who' },
      portrait,
      el('span', { class: 'life-who-text' }, el('strong', {}, name), el('small', {}, v ? tr('life.bar.age', { age: s.ageYears }) : tr('life.bar.died', { age: s.ageYears }))),
    );
    const season = el(
      'span',
      { class: 'life-chip', title: tr('life.bar.seasonHelp') },
      el('span', { class: 'life-icon', 'aria-hidden': 'true' }, SEASON_ICONS[s.seasonOfYear] ?? ''),
      line(s.seasonName),
      el('span', { class: 'life-year' }, `· ${tr('life.bar.year', { year })}`),
    );
    const reserve = v
      ? el('span', { class: 'life-chip', title: tr('life.bar.wealthHelp') }, el('span', { class: 'life-icon', 'aria-hidden': 'true' }, '🐟'), tr('life.bar.wealthShort', { wealth: Math.round(v.wealth) }))
      : el('span');
    const dial = sunDial(s.progress, s.walking, tr(s.walking ? 'life.bar.clock' : 'life.bar.clockPassing'));

    const pause = el('button', { type: 'button', class: 'life-icon-button', 'aria-pressed': String(this.paused), title: tr('life.speed.pauseHelp'), 'aria-label': tr(this.paused ? 'life.speed.resume' : 'life.speed.pause') }, this.paused ? '▶' : '❚❚');
    pause.addEventListener('click', () => this.togglePause());
    const speed = el('span', { class: 'life-speed' }, pause);
    // Quand le temps passe : descendre vivre la journée ; quand on la vit : la laisser passer (fiche 0044). Toujours
    // visibles, même sur petit écran.
    if (s.canWalk()) speed.append(this.button('life.walk.button', () => this.walkNow(), { class: 'life-walk' }));
    else if (s.canGoFast()) speed.append(this.button('life.fast.button', () => this.goFast(), { class: 'life-walk', title: tr('life.fast.help') }));
    const menu = el('button', { type: 'button', class: 'life-menu life-icon-button', 'aria-expanded': String(this.menuOpen), 'aria-label': tr('life.bar.menu'), title: tr('life.bar.menu') }, '☰');
    menu.addEventListener('click', () => {
      this.menuOpen = !this.menuOpen;
      this.renderBar();
    });
    const modes = (['events', 'always', 'never'] as const).map((m) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(this.pathMode === m) }, tr(`life.path.${m}`));
      b.addEventListener('click', () => {
        this.pathMode = m;
        try {
          globalThis.localStorage?.setItem(PATH_KEY, m);
        } catch {
          // Le réglage vaut pour cette vie seulement.
        }
        this.renderBar();
        this.renderGoal();
      });
      return b;
    });
    const drawer = el(
      'div',
      { class: 'life-drawer', hidden: !this.menuOpen },
      this.button('life.bar.conduct', () => this.open('conduct')),
      this.button('life.bar.neighbors', () => this.open('neighbors')),
      this.button('life.bar.rules', () => this.open('rules')),
      this.button('life.bar.help', () => this.open('help')),
      this.shareButton(),
      this.button('life.bar.home', () => this.hooks.home()),
      // L'en-tête de la page est caché pendant une vie : la langue se change ici.
      this.button('lang.switch', () => setLang(getLang() === 'fr' ? 'en' : 'fr'), { lang: getLang() === 'fr' ? 'en' : 'fr' }),
      el('div', { class: 'life-path-modes' }, el('span', {}, tr('life.path.title')), ...modes),
    );
    this.bar.classList.toggle('open', this.menuOpen);
    this.bar.replaceChildren(who, season, reserve, dial, speed, menu, drawer);
  }

  /**
   * « Partager cette vie » : le lien est copié s'il peut l'être, et montré dans un champ pour le copier à la main sinon
   * (fiche 0043). Rien n'est envoyé : c'est le joueur qui le transmet.
   */
  private shareButton(): HTMLButtonElement {
    const b = el('button', { type: 'button' }, tr('lives.share'));
    b.addEventListener('click', async () => {
      const url = await this.hooks.share();
      let copied = false;
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        // Le presse-papiers est refusé : le lien est montré.
      }
      this.showToast([tr(copied ? 'lives.copied' : 'lives.copyThis'), url], true);
    });
    return b;
  }

  /** Vivre la journée qui passe : à pied, à la vitesse de la marche. */
  private walkNow(): void {
    this.session.walkThisSeason();
    this.inviteBox.hidden = true;
    this.inviteKey = '';
    this.hooks.persist();
    this.refresh();
  }

  /** Laisser passer le reste de la journée : la ligne de conduite fait ce que le joueur n'a pas fait. */
  private goFast(): void {
    if (this.panel !== null) this.close();
    this.session.goFast();
    this.hooks.persist();
    this.refresh();
  }

  private inviteShown(): boolean {
    const s = this.session;
    return s.phase === 'alive' && !s.walking && s.invitation !== null && this.inviteDismissed !== s.sim.state.season && s.cards.length === 0;
  }

  /**
   * L'invitation de la saison (fiche 0044) : un enterrement, une journée au village. Elle retient le temps quelques
   * secondes, puis s'efface ; « Y aller » vit la journée à pied.
   */
  private renderInvite(): void {
    const s = this.session;
    const show = this.inviteShown();
    const key = show ? `${s.sim.state.season}|${s.invitation!.kind}` : '';
    if (show && performance.now() > this.inviteUntil && key === this.inviteKey) {
      // Le temps de répondre est passé : l'invitation s'efface, la saison continue.
      this.inviteDismissed = s.sim.state.season;
      return this.renderInvite();
    }
    if (key === this.inviteKey) return;
    this.inviteKey = key;
    this.inviteBox.hidden = !show;
    if (!show) return;
    this.inviteUntil = performance.now() + LIFE_PACING.invitationMs;
    const go = this.button('life.invite.go', () => this.walkNow(), { class: 'primary' });
    const skip = this.button('life.invite.skip', () => {
      this.inviteDismissed = s.sim.state.season;
      this.renderInvite();
    });
    const bar = el('span', { class: 'life-invite-time', 'aria-hidden': 'true' });
    bar.style.animationDuration = `${LIFE_PACING.invitationMs}ms`;
    this.inviteBox.replaceChildren(el('p', {}, line(s.invitation!.text)), el('div', { class: 'life-row' }, go, skip), bar);
  }

  /** Avance la jauge de la saison sans tout redessiner ; au grenier, ce que les voisins viennent de porter. */
  tickBar(): void {
    this.renderInvite();
    const sun = this.bar.querySelector<SVGCircleElement>('.life-sun-dot');
    if (sun) placeSun(sun, this.session.progress);
    this.renderGoal();
    if (this.panel === 'granary') {
      const before = this.granarySeen;
      const text = this.granarySeenText();
      const p = this.panelBox.querySelector('.life-granary-seen');
      if (p && text !== before) p.textContent = text;
    }
    // Dans une pièce où le temps passe, la nuit tombe : le panneau de la maison propose alors de dormir.
    if (this.panel === 'house' && !this.confirmSleep && this.session.dayOver !== this.houseDayOver) this.renderPanel();
    this.houseDayOver = this.session.dayOver;
  }

  private button(key: TextKey, run: () => void, attrs: Record<string, string> = {}): HTMLButtonElement {
    const b = el('button', { type: 'button', ...attrs }, tr(key));
    b.addEventListener('click', run);
    return b;
  }

  /** Vrai s'il reste au joueur, cette saison, à pêcher ou à passer au grenier. */
  private hasTodo(): boolean {
    const s = this.session;
    if (!s.walking || !s.playerAdult) return false;
    if (s.playerIsChief) return s.chiefMustFish && s.casts === null;
    if (s.given !== null) return false;
    return s.casts === null || s.carryMax > 0;
  }

  private renderPrompt(): void {
    const s = this.session;
    const { place, near, afloat } = this.context;
    const orClick = near !== null ? tr('life.prompt.orClick') : '';
    let text = '';
    if (this.busy() || s.phase !== 'alive') text = '';
    // Quand la saison passe sans être vécue, on regarde le village d'en haut : rien à faire que regarder.
    else if (!s.walking) text = tr(this.paused ? 'life.prompt.paused' : 'life.prompt.passing');
    else if (place === 'cemetery' && s.funeralWaiting) text = tr('life.prompt.funeral');
    else if (s.funeralWaiting) text = tr('life.prompt.funeralWait');
    else if (place === 'cabin' && s.canFish() && s.playerIsChief) text = tr('life.prompt.chiefCabin', { n: Math.ceil(s.chiefTarget - 1e-9) });
    else if (place === 'granary') text = tr(s.canGive() ? 'life.prompt.granary' : 'life.prompt.granaryEnter') + orClick;
    else if (place === 'cabin' && s.canFish()) text = tr('life.prompt.cabin') + orClick;
    else if (place === 'home') text = tr('life.prompt.homeEnter') + orClick;
    else if (place === 'cabin') text = tr('life.prompt.cabinEnter') + orClick;
    else if (this.context.door !== null) {
      const head = this.houseHead(this.context.door);
      text = head === null ? tr('life.prompt.emptyHouse') : tr('life.prompt.door', { name: villagerName(head) }) + orClick;
    } else if (this.context.cabin !== null) {
      const head = this.houseHead(this.context.cabin);
      text = tr('life.prompt.otherCabin', { name: head === null ? '—' : villagerName(head) }) + orClick;
    } else if (near !== null) text = tr('life.prompt.talk', { name: villagerName(near) });
    else if (afloat) text = tr(s.winter ? 'life.prompt.ice' : 'life.prompt.water');
    else if (this.paused) text = tr('life.prompt.paused');
    else if (this.hasTodo()) text = tr('life.prompt.todo');
    else if (s.dayOver) text = tr('life.prompt.dayOver');
    this.prompt.textContent = text;
    this.prompt.hidden = text === '';
  }

  // --- Panneaux ---

  private open(panel: Panel): void {
    if (panel === 'funeral') this.funeralSeen = true;
    this.panel = panel;
    const menuWasOpen = this.menuOpen;
    this.menuOpen = false;
    if (menuWasOpen) this.renderBar();
    this.renderPanel();
    this.renderPrompt();
  }

  private close(): void {
    this.stopTyping();
    const was = this.panel;
    // La conversation commencée dans une pièce : on y revient.
    if (was === 'talk' && this.returnTo !== null) {
      const back = this.returnTo;
      this.returnTo = null;
      this.talking = null;
      this.open(back);
      return;
    }
    this.confirmSleep = false;
    if (was === 'granary') this.hooks.leaveGranary();
    if (was === 'house') this.hooks.leaveHouse();
    if (was === 'cabin' || was === 'chiefCabin' || was === 'cabinVisit') this.hooks.leaveCabin();
    this.roomHome = null;
    this.panel = null;
    this.talking = null;
    this.panelBox.hidden = true;
    this.panelBox.replaceChildren();
    // Fermer la carte de l'enterrement ne le finit pas : les proches restent tant qu'on est au cimetière (fiche 0044).
    // Au cimetière, après avoir parlé à un proche, la carte de l'enterrement revient.
    if (was !== 'funeral' && this.session.funeralWaiting && this.context.place === 'cemetery' && this.session.cards.length === 0) return this.open('funeral');
    this.renderBar();
    this.renderPrompt();
    this.renderCard();
    this.renderGoal();
  }

  private openTalk(id: number): void {
    this.guide?.notify({ kind: 'talk', id });
    this.talking = id;
    // La règle du village qu'il dit en premier va dans le carnet (fiche 0046).
    const fact = this.session.talk(id)?.fact;
    if (fact && !this.session.hasHeard(fact)) this.session.hear(fact, id);
    this.talkAsked = null;
    this.talkSeen.clear();
    this.typedKey = '';
    this.open('talk');
  }

  /** Poser une question : la réponse s'écrit à la place de la précédente. Rien ne change dans la partie. */
  private ask(id: QuestionId): void {
    this.talkAsked = id;
    this.talkSeen.add(id);
    this.renderPanel();
  }

  /** Le compteur part de ce que ferait la ligne de conduite (la prévision du moteur pour le joueur). */
  private openGranary(): void {
    const s = this.session;
    const given = s.forecastOf(s.playerId)?.deposited ?? 0;
    this.pending = Math.min(s.carryMax, Math.round(given));
    this.hooks.enterGranary();
    this.guide?.notify({ kind: 'granaryInside' });
    this.open('granary');
  }

  /** À la cabane, le joueur pêche d'abord, à l'écran, ce que mange son foyer ; puis il choisit ses lancers en plus. */
  private openCabin(): void {
    this.pending = 0;
    this.hooks.cast(Math.min(4, Math.max(1, Math.round(this.session.need / 2))));
    this.open('cabin');
  }

  private renderPanel(): void {
    const box = this.panelBox;
    box.hidden = false;
    box.classList.toggle('inside', (this.panel !== null && ROOMS.has(this.panel)) || this.returnTo !== null);
    box.classList.toggle('funeral', this.panel === 'funeral');
    const closeBtn = el('button', { type: 'button', class: 'life-close', 'aria-label': tr('life.close') }, '×');
    closeBtn.addEventListener('click', () => this.close());
    const content = this.panelContent();
    box.replaceChildren(closeBtn, ...content);
    // Le panneau se lit depuis son titre, même quand le bouton mis en avant est en bas.
    box.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
    box.scrollTop = 0;
  }

  private panelContent(): Node[] {
    switch (this.panel) {
      case 'talk':
        return this.talkPanel();
      case 'granary':
        return this.granaryPanel();
      case 'cabin':
        return this.cabinPanel();
      case 'chiefCabin':
        return this.chiefCabinPanel();
      case 'funeral':
        return this.funeralPanel();
      case 'rules':
        return this.rulesPanel();
      case 'conduct':
        return this.conductPanel();
      case 'neighbors':
        return this.neighborsPanel();
      case 'help':
        return this.helpPanel();
      case 'house':
        return this.housePanel();
      case 'cabinVisit':
        return this.cabinVisitPanel();
      default:
        return [];
    }
  }

  /**
   * La conversation, à la manière des jeux de rôle (fiche 0038) : le visage du villageois, ce qu'il dit, écrit lettre
   * à lettre, et les questions qu'on peut lui poser ; puis les gestes possibles (sanctionner) et le départ.
   */
  private talkPanel(): Node[] {
    const talk = this.talking === null ? null : this.session.talk(this.talking);
    if (!talk) return [el('p', {}, tr('life.talk.gone'))];
    const portrait = el('canvas', { class: 'life-portrait', 'aria-hidden': 'true' });
    drawPortrait(portrait, talk.face);
    const asked = talk.questions.find((q) => q.id === this.talkAsked) ?? null;
    const said = (asked ? asked.answer : talk.greeting).map(line);
    const speech = el('div', { class: 'life-say', tabindex: '-1' });
    speech.addEventListener('click', () => this.finishTyping?.());
    const head = el('h3', {}, talk.relation ? line(talk.relation) : talk.name);
    const dialog = el(
      'div',
      { class: 'life-dialog' },
      el('div', { class: 'life-portrait-frame' }, portrait),
      el('div', { class: 'life-dialog-body' }, head, asked ? el('p', { class: 'life-asked' }, line(asked.label)) : null, speech),
    );
    // Le focus va à la première question pas encore posée, sinon au départ.
    const next = talk.questions.find((q) => !this.talkSeen.has(q.id));
    const questions = talk.questions.map((q, i) => {
      const b = el('button', { type: 'button', class: this.talkSeen.has(q.id) ? 'life-question asked' : 'life-question', ...(q === next ? { 'data-focus': '' } : {}) }, `${i + 1}. ${line(q.label)}`);
      b.addEventListener('click', () => this.ask(q.id));
      return b;
    });
    const actions: Node[] = talk.actions.map((a) => {
      const b = this.button('life.close', () => {
        a.run();
        this.renderPanel();
      });
      b.textContent = line(a.label);
      return el('div', { class: 'life-action' }, b, a.help ? el('small', {}, line(a.help)) : '');
    });
    if (this.session.wantsToSanction.has(talk.id)) actions.push(el('p', { class: 'help' }, tr('life.talk.sanctionWanted')));
    const done = this.button('life.talk.bye', () => this.close(), next ? {} : { 'data-focus': '' });
    this.typeOut(speech, portrait, talk.face, said, `${talk.id}|${this.talkAsked ?? ''}|${said.join('|')}`);
    return [
      dialog,
      ...(talk.note ? [el('p', { class: 'help' }, line(talk.note))] : []),
      ...(talk.fact && !asked ? [el('p', { class: 'help' }, tr('life.talk.noted'))] : []),
      el('div', { class: 'life-questions' }, ...questions),
      ...actions,
      el('div', { class: 'life-row' }, done),
      ...(isTouch() ? [] : [el('p', { class: 'help life-keys' }, tr('life.speech.keys'))]),
    ];
  }

  /**
   * Écrit le texte lettre à lettre, la bouche du portrait s'ouvrant et se fermant ; Espace, E ou un clic l'affichent
   * d'un coup. Un texte déjà écrit, ou le réglage « réduire les animations », s'affiche tout de suite.
   */
  private typeOut(box: HTMLElement, portrait: HTMLCanvasElement, face: Face, texts: string[], key: string): void {
    this.stopTyping();
    const paragraphs = texts.map(() => el('p', {}));
    box.replaceChildren(...paragraphs);
    const full = () => texts.forEach((t, i) => (paragraphs[i]!.textContent = t));
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (key === this.typedKey || reduced) {
      full();
      this.typedKey = key;
      return;
    }
    let para = 0;
    let char = 0;
    const end = () => {
      window.clearInterval(this.typingTimer);
      this.typingTimer = 0;
      this.finishTyping = null;
      full();
      drawPortrait(portrait, face);
      this.typedKey = key;
      this.panelBox.querySelector<HTMLElement>('[data-focus]')?.focus();
    };
    this.finishTyping = end;
    this.typingTimer = window.setInterval(() => {
      const t = texts[para];
      if (t === undefined) return end();
      char++;
      paragraphs[para]!.textContent = t.slice(0, char);
      drawPortrait(portrait, face, char % 6 < 3 && /\p{L}/u.test(t[char - 1] ?? ''));
      if (char >= t.length) {
        para++;
        char = 0;
      }
    }, 14);
    // Pendant l'écriture, Espace et E vont au texte, pas à un bouton.
    queueMicrotask(() => box.focus());
  }

  private stopTyping(): void {
    window.clearInterval(this.typingTimer);
    this.typingTimer = 0;
    this.finishTyping = null;
  }

  /**
   * L'intérieur du grenier (fiche 0041) : son niveau, ce que la dernière saison y a fait, ce que les voisins y ont déjà
   * porté ; et, pour un adulte qui pêche, ce qu'il y porte.
   */
  private granaryPanel(): Node[] {
    const s = this.session;
    const fish = Math.round(s.granaryShown(s.progress));
    const need = villageNeed(s.sim);
    const level = granaryLevel(fish, need);
    const out: Node[] = [
      el('h3', {}, tr('life.inside.heading')),
      el('p', { class: `life-level life-level-${level}` }, tr('life.inside.state', { n: fish, level: tr(`life.inside.level.${level}`), seasons: formatNumber(need > 0 ? fish / need : 0), need: Math.round(need) })),
    ];
    const f = s.flows;
    if (f) {
      out.push(
        el('h4', {}, tr('life.inside.lastSeason')),
        el(
          'ul',
          { class: 'life-flows' },
          el('li', {}, tr('life.inside.flow.in', { n: formatNumber(f.deposited) })),
          el('li', {}, tr('life.inside.flow.chief', { n: formatNumber(f.chiefTake) })),
          el('li', {}, f.missing >= 0.05 ? tr('life.inside.flow.reliefShort', { n: formatNumber(f.relief), missing: formatNumber(f.missing) }) : tr('life.inside.flow.relief', { n: formatNumber(f.relief) })),
          el('li', {}, tr('life.inside.flow.spoiled', { n: formatNumber(f.spoiled), pct: pct(s.p.spoilage) })),
        ),
      );
    }
    out.push(el('p', { class: 'life-granary-seen' }, this.granarySeenText()));
    if (s.canGive()) {
      const surplus = s.surplusFish;
      const max = s.carryMax;
      const count = el('output', { class: 'life-count' }, `${this.pending} / ${max}`);
      const minus = this.button('life.granary.less', () => this.adjust(-1, max));
      const plus = this.button('life.granary.more', () => this.adjust(1, max));
      const ok = this.button('life.granary.give', () => this.confirmGive(), { class: 'primary', 'data-focus': '' });
      ok.textContent = tr('life.granary.give', { n: this.pending });
      out.push(
        el('h4', {}, tr('life.granary.title')),
        el('p', {}, tr('life.granary.catch', { caught: Math.round(s.expectedCatch), need: s.need, surplus, wealth: Math.round(s.player?.wealth ?? 0) })),
        el('p', {}, s.due > 0 ? tr('life.granary.due', { due: s.due }) : tr('life.granary.noDue')),
        el('p', {}, s.due > 0 && s.payableDue < s.due ? tr('life.granary.cannotPay', { payable: s.payableDue, due: s.due }) : tr('life.granary.max', { max, gift: s.giftMax })),
        el('p', {}, tr('life.granary.question')),
        el('div', { class: 'life-row life-stepper' }, minus, count, plus),
      );
      if (!this.firstGranaryShown) {
        this.firstGranaryShown = true;
        out.push(el('p', { class: 'help' }, tr('life.granary.first')));
      }
      out.push(el('div', { class: 'life-row' }, ok, this.button('life.inside.leave', () => this.close())));
      if (!isTouch()) out.push(el('p', { class: 'help' }, tr('life.granary.keys')));
    } else {
      const why = !s.playerAdult ? 'life.inside.young' : s.playerIsChief ? 'life.inside.chief' : s.given !== null ? 'life.inside.done' : s.casts === null ? 'life.inside.notFished' : 'life.inside.nothing';
      out.push(el('p', { class: 'help' }, tr(why)), el('div', { class: 'life-row' }, this.button('life.inside.leave', () => this.close(), { class: 'primary', 'data-focus': '' })));
    }
    out.push(el('p', { class: 'help' }, tr('life.inside.levels', { high: GRANARY_HIGH })));
    return out;
  }

  /** La cabane du chef : il pêche ce que le grenier et sa réserve ne couvrent pas de ses repas (fiche 0042). */
  private chiefCabinPanel(): Node[] {
    const s = this.session;
    const n = Math.ceil(s.chiefTarget - 1e-9);
    const go = this.button('life.chiefCabin.fish', () => {
      s.fish(0);
      this.hooks.cast(Math.min(6, Math.max(1, Math.round(n / 2))));
      this.close();
    }, { class: 'primary', 'data-focus': '' });
    return [
      el('h3', {}, tr('life.chiefCabin.title')),
      el('p', {}, tr('life.chiefCabin.text', { granary: Math.round(s.granaryFish), wealth: Math.round(s.player?.wealth ?? 0), need: s.need, n })),
      el('p', { class: 'help' }, tr('life.chiefCabin.rule')),
      el('div', { class: 'life-row' }, go, this.button('life.close', () => this.close())),
    ];
  }

  /** L'enterrement (fiche 0041) : qui est mort, de quoi, ce qu'il y avait au grenier, qui est là. Rien n'y est conclu. */
  private funeralPanel(): Node[] {
    const s = this.session;
    const f = s.funeral;
    if (!f) return [];
    const faces = f.attendees.slice(0, 8).flatMap((id) => {
      const face = s.faceOf(id);
      if (!face) return [];
      const c = el('canvas', { class: 'life-mourner', title: villagerName(id) });
      drawPortrait(c, face);
      return [el('figure', {}, c, el('figcaption', {}, villagerName(id)))];
    });
    const done = this.button('life.funeral.done', () => this.close(), { class: 'primary', 'data-focus': '' });
    return [
      el('h3', {}, line(f.title)),
      faces.length > 0 ? el('div', { class: 'life-mourners' }, ...faces) : el('span'),
      ...f.lines.map((l) => el('p', {}, line(l))),
      el('p', { class: 'help' }, tr('life.funeral.talk')),
      el('div', { class: 'life-row' }, done),
    ];
  }

  /** Ce que les voisins ont déjà porté : le temps passe au grenier, la ligne se met à jour quand ils arrivent. */
  private granarySeenText(): string {
    const seen = this.neighborGifts();
    const text = seen.length > 0 ? tr('life.granary.neighbors', { list: seen.join(', ') }) : tr('life.granary.nobodyYet');
    this.granarySeen = text;
    return text;
  }

  private neighborGifts(): string[] {
    const s = this.session;
    const around = [...s.observed()];
    const parent = s.byId(s.parentId);
    if (parent && isAdult(parent, s.p) && !around.some((v) => v.id === parent.id)) around.unshift(parent);
    return around
      .map((v) => {
        const f = s.forecastOf(v.id);
        // Seulement ceux qui sont déjà passés : le joueur voit ce qu'ils ont porté, pas ce qu'ils vont porter.
        if (!f?.actor || !hasGiven(s.map, v.home, s.progress)) return null;
        const rel = s.relation(v);
        return tr('life.granary.neighbor', { name: rel ? line(rel) : villagerName(v.id), given: formatNumber(f.deposited), due: f.owed });
      })
      .filter((x): x is string => x !== null);
  }

  private adjust(delta: number, max: number): void {
    this.pending = Math.max(0, Math.min(max, this.pending + delta));
    this.renderPanel();
  }

  private confirmGive(): void {
    const n = this.pending;
    this.session.give(n);
    this.hooks.give(n);
    this.close();
    this.tellConduct();
  }

  /** Ce que le joueur a fait de ses mains devient sa façon de faire : on le lui dit (fiche 0044). */
  private tellConduct(): void {
    const s = this.session;
    if (s.playerIsChief || !s.playerAdult) return;
    this.showToast([tr('life.conduct.learned'), ...s.conductLines().map(line)]);
  }

  private castOnce(): void {
    if (this.pending >= LIFE_PACING.maxCasts) return;
    this.pending += 1;
    const s = this.session;
    // Les poissons que ce lancer ajoute à la prise, à l'écran : aucun, quand le lac est trop bas pour qu'il en rapporte un.
    this.hooks.cast(Math.round(s.catchFor(this.pending) - s.catchFor(this.pending - 1)));
    this.renderPanel();
  }

  private stopFishing(): void {
    this.session.fish(this.pending);
    this.close();
    this.tellConduct();
  }

  /** Pêcher comme d'habitude, d'un coup : les lancers de sa ligne de conduite (fiche 0044). */
  private fishAsUsual(): void {
    const s = this.session;
    const n = s.usualCasts;
    this.hooks.cast(Math.max(1, Math.round((s.catchFor(n) - s.catchFor(0)) / 2) + 1));
    s.fish(n);
    this.close();
    this.tellConduct();
  }

  private cabinPanel(): Node[] {
    const s = this.session;
    const max = LIFE_PACING.maxCasts;
    const cast = this.button('life.cabin.cast', () => this.castOnce());
    if (this.pending >= max) cast.disabled = true;
    // Entrée arrête (bouton actif), E lance (clavier).
    const stop = this.button('life.cabin.stop', () => this.stopFishing(), { class: 'primary', 'data-focus': '' });
    stop.textContent = tr('life.cabin.stop', { n: this.pending });
    const out: Node[] = [
      el('h3', {}, tr('life.cabin.title')),
      el('p', {}, tr('life.cabin.state', { lake: pct(s.lakeShown(s.progress)) })),
      el('p', {}, tr('life.cabin.need', { need: s.need, due: s.due, gap: formatNumber(s.reserveGap), step: formatNumber((s.p.excessShare * s.need) / max) })),
      this.netFigure(),
      el('div', { class: 'life-row life-stepper' }, el('output', { class: 'life-count' }, `${this.pending} / ${max}`)),
      el('p', {}, tr('life.cabin.catch', { caught: formatNumber(s.catchFor(this.pending)), n: this.pending })),
      el('p', { class: 'help' }, tr('life.cabin.rule', { max, restraint: formatNumber(1 - this.pending / max, 2), winter: pct(s.p.winterSeverity) })),
    ];
    if (!this.firstCabinShown) {
      this.firstCabinShown = true;
      out.push(el('p', { class: 'help' }, tr('life.cabin.first')));
    }
    out.push(el('div', { class: 'life-row' }, cast, stop));
    // D'un coup, sans compter les lancers : ce que ferait sa ligne de conduite (fiche 0044).
    const usual = this.button('life.cabin.usual', () => this.fishAsUsual());
    usual.textContent = tr('life.cabin.usual', { n: this.session.usualCasts });
    out.push(el('div', { class: 'life-row' }, usual));
    if (!isTouch()) out.push(el('p', { class: 'help' }, tr('life.cabin.keys')));
    return out;
  }

  /** Le filet d'un lancer : ce qu'il rapporte, et les mailles vides de ce qu'il rapporterait le lac plein. */
  private netFigure(): Node {
    const s = this.session;
    const y = s.castYield(this.pending);
    const canvas = el('canvas', { class: 'life-net', 'aria-hidden': 'true' });
    drawNet(canvas, y.now, y.full);
    const vars = { now: formatNumber(y.now), full: formatNumber(y.full), hauls: y.hauls, max: HAULS, caught: formatNumber(s.catchFor(this.pending)) };
    return el('figure', { class: 'life-net-box' }, canvas, el('figcaption', {}, tr(y.hauls > HAULS ? 'life.cabin.netShort' : 'life.cabin.net', vars)));
  }

  /** Les règles en vigueur ; le joueur chef peut changer le dû et les sanctions pendant son mandat (fiche 0031). */
  private rulesPanel(): Node[] {
    const s = this.session;
    const p = s.p;
    const chief = s.sim.state.chief;
    const out: Node[] = [el('h3', {}, tr('life.rulesPanel.title'))];
    if (s.playerIsChief && chief && !Number.isFinite(chief.until)) {
      out.push(el('p', {}, tr('life.rulesPanel.youLineage', { age: p.chiefHandoverAge })));
    } else if (s.playerIsChief && chief) {
      const until = Math.floor((s.player!.ageSeasons + chief.until - s.sim.state.season) / p.seasonsPerYear);
      out.push(el('p', {}, tr('life.rulesPanel.you', { age: until })));
    } else if (chief) out.push(el('p', {}, tr('life.rulesPanel.chief', { name: villagerName(chief.id) })));
    else out.push(el('p', {}, tr('life.rulesPanel.noChief')));
    const rules = p.sanctionsEnabled && p.lakeSanctionsEnabled ? 'both' : p.sanctionsEnabled ? 'granary' : p.lakeSanctionsEnabled ? 'lake' : 'none';
    out.push(el('p', {}, tr('life.rules.due', { due: s.due })), el('p', {}, tr(`life.rules.${rules}`)));
    if (s.playerIsChief) {
      const dues = dueChoices(p.dueAmountMax).map((due) => {
        const label = due > 0 ? tr('life.card.dueValue', { due }) : tr('life.card.dueNone');
        const b = el('button', { type: 'button', 'aria-pressed': Math.abs(due - s.due) < 1e-9 ? 'true' : 'false' }, label);
        b.addEventListener('click', () => {
          s.setRules(p.sanctionsEnabled, p.lakeSanctionsEnabled, due);
          this.renderPanel();
        });
        return b;
      });
      const choices = (['none', 'granary', 'lake', 'both'] as const).map((k) => {
        const b = el('button', { type: 'button', 'aria-pressed': k === rules ? 'true' : 'false' }, tr(`life.rules.choice.${k}`));
        b.addEventListener('click', () => {
          s.setRules(k === 'granary' || k === 'both', k === 'lake' || k === 'both', s.due);
          this.renderPanel();
        });
        return b;
      });
      out.push(
        el('fieldset', {}, el('legend', {}, tr('life.rulesPanel.due')), el('div', { class: 'life-choices' }, ...dues), el('p', { class: 'help' }, tr('life.card.chiefDue', { due: s.due, max: p.dueAmountMax, need: p.consumption }))),
        el('fieldset', {}, el('legend', {}, tr('life.rulesPanel.sanctions')), el('div', { class: 'life-choices' }, ...choices), el('p', { class: 'help' }, tr('life.card.chiefRules', { cost: p.sanctionCost, fine: p.sanctionFine }))),
      );
    }
    out.push(...this.notebookPart());
    out.push(el('div', { class: 'life-row' }, this.button('life.close', () => this.close(), { 'data-focus': '' })));
    return out;
  }

  /** Le carnet (fiche 0046) : les règles du village entendues, avec qui les a dites et quand. */
  private notebookPart(): Node[] {
    const notebook = this.session.notebook();
    return [
      el('h4', {}, tr('life.notebook.title')),
      el('p', { class: 'help' }, tr('life.notebook.intro')),
      notebook.length > 0
        ? el(
            'ul',
            { class: 'life-notebook' },
            ...notebook.map((h) => el('li', {}, line(this.session.factLine(h.fact)), el('small', {}, `— ${tr('life.notebook.by', { name: villagerName(h.by), age: h.ageYears })}`))),
          )
        : el('p', {}, tr('life.notebook.empty')),
    ];
  }

  private conductPanel(): Node[] {
    const s = this.session;
    const c = s.conduct;
    if (!c) return [el('p', {}, tr('life.talk.gone'))];
    const choose = (change: Partial<PlayerConduct>) => {
      s.setConduct(change);
      this.renderPanel();
    };
    // Au grenier, chaque choix fixe la part du dû et le don (fiche 0035).
    const granary = () => {
      const same = (x: (typeof SHARE_STANCES)[number]) => x.share === c.share && (x.share === 'neighbors' || Math.abs(x.gift - c.gift) < 1e-9);
      const buttons = SHARE_STANCES.map((x) => {
        const b = el('button', { type: 'button', 'aria-pressed': same(x) ? 'true' : 'false' }, tr(x.key));
        b.addEventListener('click', () => choose({ share: x.share, gift: x.gift }));
        return b;
      });
      if (!SHARE_STANCES.some(same) && typeof c.share === 'number')
        buttons.push(el('button', { type: 'button', 'aria-pressed': 'true' }, tr('life.conduct.gesture', { value: tr('life.conduct.pctGift', { n: pct(c.share), gift: pct(c.gift) }) })));
      return el('fieldset', {}, el('legend', {}, tr('life.conduct.share')), el('div', { class: 'life-choices' }, ...buttons));
    };
    const group = (title: TextKey, stances: typeof RESTRAINT_STANCES, current: number | 'neighbors', set: (v: number | 'neighbors') => void, show: (v: number) => string) => {
      const known = stances.some((x) => x.value === current);
      const buttons = stances.map((x) => {
        const label = x.value === 'neighbors' ? tr(x.key) : `${tr(x.key)} (${show(x.value)})`;
        const b = el('button', { type: 'button', 'aria-pressed': x.value === current ? 'true' : 'false' }, label);
        b.addEventListener('click', () => set(x.value));
        return b;
      });
      if (!known && typeof current === 'number') buttons.push(el('button', { type: 'button', 'aria-pressed': 'true' }, tr('life.conduct.gesture', { value: show(current) })));
      return el('fieldset', {}, el('legend', {}, tr(title)), el('div', { class: 'life-choices' }, ...buttons));
    };
    const casts = (v: number) => tr('life.conduct.casts', { n: formatNumber((1 - v) * LIFE_PACING.maxCasts), max: LIFE_PACING.maxCasts });
    const kids = el(
      'fieldset',
      {},
      el('legend', {}, tr('life.conduct.children')),
      el(
        'div',
        { class: 'life-choices' },
        ...([true, false] as const).map((yes) => {
          const b = el('button', { type: 'button', 'aria-pressed': c.children === yes ? 'true' : 'false' }, tr(yes ? 'life.conduct.childrenYesBtn' : 'life.conduct.childrenNoBtn'));
          b.addEventListener('click', () => choose({ children: yes }));
          return b;
        }),
      ),
    );
    // Le chef ne porte rien au grenier et ne pêche que ce qui lui manque : de sa ligne de conduite, seuls les enfants comptent.
    const chief = s.playerIsChief;
    return [
      el('h3', {}, tr('life.conduct.title')),
      el('p', { class: 'help' }, tr(chief ? 'life.conduct.helpChief' : 'life.conduct.help')),
      ...(chief ? [] : [granary(), group('life.conduct.fish', RESTRAINT_STANCES, c.restraint, (v) => choose({ restraint: v }), casts)]),
      kids,
      el('div', { class: 'life-row' }, this.button('life.close', () => this.close(), { 'data-focus': '' })),
    ];
  }

  private neighborsPanel(): Node[] {
    const s = this.session;
    const k = s.p.observedNeighbors;
    const name = (id: number) => {
      const v = s.byId(id);
      const rel = v ? s.relation(v) : null;
      return rel ? line(rel) : villagerName(id);
    };
    const share = (id: number) => {
      const v = s.byId(id);
      return v && v.last.actor
        ? tr('life.neighbors.share', { given: formatNumber(v.last.deposited), due: v.last.owed })
        : tr('life.neighbors.noShare');
    };
    if (k <= 0) return [el('h3', {}, tr('life.neighbors.title')), el('p', {}, tr('life.neighbors.all'))];
    const observed = s.observed();
    const observers = s.observers();
    return [
      el('h3', {}, tr('life.neighbors.title')),
      el('p', { class: 'help' }, tr('life.neighbors.rule', { k })),
      el('h4', {}, tr('life.neighbors.youSee')),
      el('ul', {}, ...observed.map((v) => el('li', {}, `${name(v.id)} : ${share(v.id)}`))),
      el('h4', {}, tr('life.neighbors.seeYou')),
      observers.length > 0 ? el('ul', {}, ...observers.map((v) => el('li', {}, name(v.id)))) : el('p', {}, tr(s.playerAdult ? 'life.neighbors.nobody' : 'life.neighbors.young')),
      el('div', { class: 'life-row' }, this.button('life.close', () => this.close(), { 'data-focus': '' })),
    ];
  }

  private helpPanel(): Node[] {
    const P = LIFE_PACING;
    return [
      el('h3', {}, tr('life.help.title')),
      el('p', {}, tr('life.help.move')),
      el('p', {}, tr('life.help.act')),
      el('h4', {}, tr('life.help.pacingTitle')),
      el(
        'ul',
        {},
        el('li', {}, tr('life.help.season', { s: Math.round(P.walkDayMs / 1000) })),
        el('li', {}, tr('life.help.speed', { s: formatNumber(P.passingSeasonMs / 1000) })),
        el(
          'li',
          {},
          tr('life.help.pace', {
            days: P.childDays.join(', '),
            winter: P.winterChildDay,
            every: P.adultDayYears,
            walks: P.firstAdultWalks,
            rdv: P.rendezvousYears,
            age: this.session.p.adultAge,
            funeral: P.funeralFromAge,
            cooldown: P.funeralCooldown,
          }),
        ),
        el('li', {}, tr('life.help.casts', { max: P.maxCasts })),
        el('li', {}, tr('life.help.fish')),
        el('li', {}, tr('life.help.birds', { birds: LAKE_BIRDS, fish: LAKE_FISH })),
        el('li', {}, tr('life.help.cooldown', { n: P.cooldown })),
      ),
      el('p', { class: 'help' }, tr('life.help.engine')),
      el('h4', {}, tr('life.help.speechTitle')),
      el('p', {}, tr('life.help.speechIntro')),
      el(
        'ul',
        {},
        ...SCALES.map((sc) => el('li', {}, tr(sc.what), el('ul', { class: 'life-words' }, ...sc.words.map((w) => el('li', {}, tr(w)))))),
        el('li', {}, tr('life.help.speechPaid')),
      ),
      el('p', {}, tr('life.help.speechWatch')),
      el('p', {}, tr('life.help.speechFace')),
      el('div', { class: 'life-row' }, this.button('life.close', () => this.close(), { 'data-focus': '' })),
    ];
  }

  /**
   * Une maison (fiches 0041 et 0044). Chez soi : la réserve du foyer et ce qu'il mange, qui vit là, la ligne de conduite
   * des saisons qui passent, et dormir (le lit, ou le bouton) ; avant le soir, on demande d'abord. Chez un autre : sa
   * réserve, qui vit là et qui est rentré. Une maison vide : pourquoi elle l'est.
   */
  private housePanel(): Node[] {
    const s = this.session;
    const v = s.player;
    const home = this.roomHome;
    if (!v || home === null) return [];
    const leave = this.button('life.inside.leave', () => this.close());
    const people = s.sim.state.villagers.filter((o) => o.home === home && o.id !== s.playerId);
    const named = (ids: number[]) =>
      ids.map((id) => {
        const o = s.byId(id);
        const rel = o ? s.relation(o) : null;
        return rel ? line(rel) : villagerName(id);
      });
    if (home !== s.homeOf(s.playerId)) {
      const head = this.houseHead(home);
      if (head === null) return [el('h3', {}, tr('room.house.empty')), el('p', {}, tr('room.house.emptyText')), el('div', { class: 'life-row' }, this.button('life.inside.leave', () => this.close(), { class: 'primary', 'data-focus': '' }))];
      const wealth = people.reduce((a, o) => a + o.wealth, 0);
      return [
        el('h3', {}, tr('room.house.heading', { name: villagerName(head) })),
        el('p', { class: 'life-level' }, tr('room.house.reserve', { wealth: Math.round(wealth) })),
        el('p', {}, tr('room.house.lives', { names: named(people.map((o) => o.id)).join(', ') })),
        el('p', { class: 'help' }, tr('room.house.talk')),
        el('div', { class: 'life-row' }, this.button('life.inside.leave', () => this.close(), { class: 'primary', 'data-focus': '' })),
      ];
    }
    // Un enfant vit sur la réserve de son parent : c'est celle du foyer qu'on montre.
    const parent = !s.playerAdult ? s.byId(s.parentId) : undefined;
    const wealth = Math.round(parent ? parent.wealth : v.wealth);
    const need = parent ? s.sim.need(parent) : s.need;
    const family = named(people.map((o) => o.id));
    const out: Node[] = [
      el('h3', {}, tr('life.house.heading')),
      el(
        'p',
        { class: 'life-level' },
        parent
          ? tr('life.house.reserveParent', { parent: villagerName(parent.id), wealth, need, seasons: formatNumber(need > 0 ? parent.wealth / need : 0) })
          : tr('life.house.reserve', { wealth, need, seasons: formatNumber(need > 0 ? v.wealth / need : 0) }),
      ),
      el('p', {}, family.length > 0 ? tr('life.house.family', { names: family.join(', ') }) : tr('life.house.alone')),
    ];
    if (!s.walking) return [...out, el('div', { class: 'life-row' }, leave)];
    if (this.confirmSleep) {
      // Dormir avant le soir, ou sans avoir pêché quand il le fallait : la saison se termine, on demande (fiche 0042).
      const hungry = s.sleepWithoutFishing;
      const yes = this.button('life.sleep.go', () => this.goToSleep(), hungry ? {} : { class: 'primary', 'data-focus': '' });
      if (hungry) yes.textContent = tr('life.sleep.anyway');
      const no = this.button('life.sleep.stay', () => {
        this.confirmSleep = false;
        this.renderPanel();
      }, hungry ? { class: 'primary', 'data-focus': '' } : {});
      const why: Node[] = [];
      if (hungry) why.push(el('p', { class: 'life-warn' }, tr(s.playerIsChief ? 'life.sleep.noFishChief' : 'life.sleep.noFish', { need, wealth })));
      else if (!s.dayOver) why.push(el('p', {}, tr(this.hasTodo() ? 'life.sleep.early.todo' : 'life.sleep.early')));
      return [...out, ...why, ...s.conductLines().map((l) => el('p', { class: 'help' }, line(l))), el('div', { class: 'life-row' }, yes, no)];
    }
    const sleep = this.button('life.sleep.go', () => this.askSleep(), s.dayOver ? { class: 'primary', 'data-focus': '' } : {});
    out.push(el('p', {}, tr(s.dayOver ? 'life.sleep.text' : 'life.house.day')), el('p', { class: 'help' }, tr('room.house.bedHelp')));
    const row: Node[] = [sleep];
    if (!s.dayOver) {
      const wait = this.button('life.house.wait', () => {
        s.waitForEvening();
        this.renderPanel();
      }, { 'data-focus': '' });
      row.push(wait);
    }
    row.push(leave);
    out.push(el('div', { class: 'life-row' }, ...row));
    return out;
  }

  /** La cabane d'une autre maison, ou la sienne quand on n'y pêche pas : qui y est, ce qu'on y voit. */
  private cabinVisitPanel(): Node[] {
    const s = this.session;
    const home = this.roomHome;
    if (home === null) return [];
    const own = home === s.homeOf(s.playerId);
    const head = this.houseHead(home);
    const t = s.progress;
    const fishers = s.sim.state.villagers.filter((v) => v.home === home && v.id !== s.playerId && isAdult(v, s.p) && s.forecastOf(v.id)?.actor && t >= 0.12 && !hasFishedAt(v.id, t));
    const out: Node[] = [el('h3', {}, own ? tr('room.cabin.own') : tr('room.cabin.other', { name: head === null ? '—' : villagerName(head) }))];
    if (fishers.length > 0) out.push(el('p', {}, tr('room.cabin.fishing', { names: fishers.map((v) => villagerName(v.id)).join(', ') })));
    else out.push(el('p', {}, tr('room.cabin.nobody')));
    if (own) {
      const why = !s.playerAdult ? 'life.prompt.cabinYoung' : s.playerIsChief ? 'life.prompt.cabinChief' : s.casts !== null ? 'room.cabin.done' : 'room.cabin.notNow';
      out.push(el('p', { class: 'help' }, tr(why, { caught: Math.round(s.expectedCatch) })));
    }
    out.push(el('p', { class: 'help' }, tr('room.cabin.lake', { lake: pct(s.lakeShown(t)) })));
    out.push(el('div', { class: 'life-row' }, this.button('life.inside.leave', () => this.close(), { class: 'primary', 'data-focus': '' })));
    return out;
  }

  // --- Cartes ---

  private renderCard(): void {
    const card = this.session.cards[0] ?? null;
    if (card === this.cardShown && !this.cardBox.hidden === !!card) return;
    this.cardShown = card;
    if (!card) {
      this.cardBox.hidden = true;
      this.cardBox.replaceChildren();
      return;
    }
    const speaker = card.speaker === undefined ? null : this.session.byId(card.speaker);
    // Une vraie question (un enfant, une règle, changer de conduite) n'a pas de réponse mise en avant :
    // seul « continuer » est un bouton principal.
    const CONTINUE = ['go', 'epilogue', 'replay'];
    const choices = card.choices.map((c) => {
      const b = el('button', { type: 'button', class: CONTINUE.includes(c.id) ? 'primary' : '' }, line(c.label));
      b.addEventListener('click', () => this.choose(c));
      return b;
    });
    const face = speaker ? this.session.faceOf(speaker.id) : null;
    const portrait = face ? el('canvas', { class: 'life-card-portrait', 'aria-hidden': 'true' }) : null;
    if (portrait && face) drawPortrait(portrait, face);
    const box = el(
      'div',
      { class: `life-card life-card-${card.id}`, role: 'dialog', 'aria-modal': 'true' },
      el('div', { class: 'life-card-head' }, ...(portrait ? [portrait] : []), el('div', {}, el('h2', {}, line(card.title)), speaker ? el('p', { class: 'life-speaker' }, villagerName(speaker.id)) : '')),
      ...card.lines.map((l) => el('p', {}, line(l))),
      el('div', { class: 'life-row life-card-choices' }, ...choices),
    );
    this.cardBox.replaceChildren(box);
    this.cardBox.hidden = false;
    const main = card.choices.findIndex((c) => CONTINUE.includes(c.id));
    if (main >= 0) choices[main]?.focus();
    else {
      box.setAttribute('tabindex', '-1');
      box.focus();
    }
  }

  private choose(c: CardChoice): void {
    const s = this.session;
    if (c.id === 'replay') return this.hooks.replay();
    if (c.id === 'new') return this.hooks.newLife();
    if (c.id === 'timeline') return this.openTimeline();
    s.resolve(c);
    this.hooks.persist();
    this.cardShown = null;
    if (c.id === 'conduct') this.open('conduct');
    else if (c.id === 'rules') this.open('rules');
    this.refresh();
  }

  // --- La frise de la fin ---

  private openTimeline(): void {
    const s = this.session;
    const close = el('button', { type: 'button', class: 'primary' }, tr('life.timeline.close'));
    close.addEventListener('click', () => {
      this.timelineBox.hidden = true;
      this.timelineBox.replaceChildren();
      this.cardShown = null;
      this.refresh();
    });
    const box = el(
      'div',
      { class: 'life-card life-timeline', role: 'dialog', 'aria-modal': 'true' },
      el('h2', {}, tr('life.timeline.title')),
      el('p', { class: 'help' }, tr('life.timeline.help')),
      this.timelineList(s.timeline()),
      ...this.livesTable(),
      el('div', { class: 'life-row life-card-choices' }, this.shareButton(), close),
    );
    this.timelineBox.replaceChildren(box);
    this.timelineBox.hidden = false;
    close.focus();
  }

  /** Les choix de la vie, par âge ; chacun avec « Revenir ici ». La fin des saisons et « continuer » n'y sont pas. */
  private timelineList(marks: readonly TimelineMark[]): Node {
    const shown = marks.filter((m) => m.text.length > 0);
    if (shown.length === 0) return el('p', {}, tr('life.timeline.none'));
    const byAge = new Map<number, TimelineMark[]>();
    for (const m of shown) byAge.set(m.ageYears, [...(byAge.get(m.ageYears) ?? []), m]);
    const spy = this.session.p.seasonsPerYear;
    return el(
      'ol',
      { class: 'life-timeline-ages' },
      ...[...byAge].map(([age, ms]) =>
        el(
          'li',
          {},
          el('h3', {}, tr('life.timeline.age', { age })),
          el(
            'ul',
            {},
            ...ms.map((m) => {
              const back = el('button', { type: 'button' }, tr('life.timeline.goBack'));
              back.addEventListener('click', () => this.hooks.rewind(m.index));
              const season = tr(`life.season.${m.season % spy}` as TextKey);
              return el('li', {}, el('span', {}, el('small', {}, season), ' ', m.text.map(line).join(' : ')), back);
            }),
          ),
        ),
      ),
    );
  }

  /** Les vies de ce village, côte à côte et sans classement. */
  private livesTable(): Node[] {
    const lives = this.book.lives;
    const first = lives[0];
    if (!first) return [];
    const head = el(
      'tr',
      {},
      el('th', {}),
      ...lives.map((l, i) =>
        el('th', { scope: 'col' }, tr('life.timeline.life', { n: i + 1 }), el('br'), el('small', {}, l.resumedAt === null ? tr('life.timeline.fromBirth') : tr('life.timeline.fromAge', { age: l.resumedAt }))),
      ),
    );
    const rows = first.facts.map((f, j) =>
      el('tr', {}, el('th', { scope: 'row' }, tr(f.label)), ...lives.map((l) => el('td', {}, l.facts[j] ? line(l.facts[j]!.value) : '—'))),
    );
    return [
      el('h3', {}, tr('life.timeline.lives')),
      el('div', { class: 'life-lives' }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...rows))),
      el('p', { class: 'help' }, tr('life.timeline.note')),
    ];
  }

  // --- Bilan ---

  /** Le bandeau du bas : il se ferme seul au bout de 9 secondes, ou d'un clic seulement s'il faut le lire (un lien). */
  private showToast(lines: string[], sticky = false): void {
    const [title, ...rest] = lines;
    const close = el('button', { type: 'button', class: 'life-close', 'aria-label': tr('life.close') }, '×');
    close.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideToast();
    });
    this.toast.replaceChildren(...(sticky ? [close] : []), el('strong', {}, title ?? ''), ...rest.map((t) => el('p', {}, t)));
    this.toast.hidden = false;
    this.toast.classList.toggle('sticky', sticky);
    window.clearTimeout(this.toastTimer);
    if (!sticky) this.toastTimer = window.setTimeout(() => this.hideToast(), 9000);
  }

  /** Le bandeau se ferme (au bout de 9 secondes, ou d'un clic) : le récit suivant prend sa place. */
  private hideToast(): void {
    this.toast.hidden = true;
    this.nextStory();
  }

  /** Les récits de l'enfance passent l'un après l'autre, sans arrêter le temps. */
  private nextStory(): void {
    const story = this.storyQueue.shift();
    if (story) this.showToast(story);
  }

  // --- Clavier ---

  private key(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    // P : pause, quand aucune carte ni aucun panneau n'est ouvert.
    if ((e.key === 'p' || e.key === 'P') && !this.busy()) {
      e.preventDefault();
      this.togglePause();
      return;
    }
    // Les flèches passent d'un bouton à l'autre dans une carte ou un panneau ; Entrée valide (fiche 0041).
    const box = !this.timelineBox.hidden ? this.timelineBox : !this.cardBox.hidden ? this.cardBox : this.panel !== null ? this.panelBox : null;
    // Au cimetière, les flèches font marcher parmi les proches ; au grenier, ← et → règlent le compteur.
    const arrows = this.panel === 'funeral' ? [] : this.panel === 'granary' ? ['ArrowUp', 'ArrowDown'] : ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (box && arrows.includes(e.key)) {
      e.preventDefault();
      this.finishTyping?.();
      moveFocus(box, e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (this.panel === null) return;
    if (this.panel === 'talk') {
      // Espace ou E : afficher d'un coup le texte qui s'écrit ; 1 à 9 : poser une question.
      if (this.finishTyping && (e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'Enter')) {
        e.preventDefault();
        this.finishTyping();
        return;
      }
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= 9) {
        const talk = this.talking === null ? null : this.session.talk(this.talking);
        const q = talk?.questions[n - 1];
        if (q) {
          e.preventDefault();
          this.ask(q.id);
          return;
        }
      }
    }
    // Entrée ou Espace sur un bouton : le bouton s'en charge déjà.
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
    const surplus = this.session.carryMax;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    } else if (this.panel === 'granary') {
      // Les lettres déplacent le joueur dans la pièce : le compteur se règle aux flèches, à + et à −.
      if (e.key === 'ArrowLeft' || e.key === '-') this.adjust(-1, surplus);
      else if (e.key === 'ArrowRight' || e.key === '+') this.adjust(1, surplus);
      else if (e.key === 'Enter') {
        e.preventDefault();
        this.confirmGive();
      }
    } else if (this.panel === 'cabin') {
      if (e.key === 'e' || e.key === ' ') {
        e.preventDefault();
        this.castOnce();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.stopFishing();
      }
    }
  }
}
