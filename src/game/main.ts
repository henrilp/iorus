/**
 * Le jeu. Un accueil propose deux façons d'entrer au village de pêcheurs (fiche 0031) :
 * - vivre une vie, à pied (fiche 0030) ;
 * - régler un village et le regarder : réglage en HTML, puis le village dans un canevas Phaser, avec le bandeau
 *   du temps et la fiche d'un villageois en HTML par-dessus (fiche 0019).
 */
import * as Phaser from 'phaser';
import { getLang, onLangChange, setLang, tr } from '../i18n';
import { canonicalJson } from '../sim';
import { SKIP_YEARS } from './core/display';
import { LifeBook } from './core/lifeBook';
import { GameSession } from './core/session';
import { WalkSession, traceKey, type LifeSettings, type LifeTrace } from './core/walk';
import { LifeStore, newLifeId, playable, type SavedLife } from './core/lifeStore';
import { lifeCode, readLifeCode } from './core/lifeCode';
import { VillageScene, type VillageBridge } from './scenes/VillageScene';
import { WalkScene } from './scenes/WalkScene';
import { GranaryScene } from './scenes/GranaryScene';
import { HouseScene } from './scenes/HouseScene';
import { CabinScene } from './scenes/CabinScene';
import type { RoomWorld } from './scenes/RoomScene';
import { defaultLife, renderHome, type LifeChoice } from './ui/home';
import { LifeUI } from './ui/life';
import { el } from './ui/dom';
import { renderHud, type Hud } from './ui/hud';
import { defaultSetup, renderSetup, toConfig, type SetupState } from './ui/setup';
import { renderSheet } from './ui/sheet';

const topbar = document.querySelector<HTMLElement>('#topbar')!;
const homeRoot = document.querySelector<HTMLElement>('#home')!;
const lifeRoot = document.querySelector<HTMLElement>('#life')!;
const lifeCanvas = document.querySelector<HTMLElement>('#life-canvas')!;
const lifeUiRoot = document.querySelector<HTMLElement>('#life-ui')!;
const setupRoot = document.querySelector<HTMLElement>('#setup')!;
const villageRoot = document.querySelector<HTMLElement>('#village')!;
const hudRoot = document.querySelector<HTMLElement>('#hud')!;
const canvasRoot = document.querySelector<HTMLElement>('#canvas')!;
const sheetRoot = document.querySelector<HTMLElement>('#sheet')!;

const setup: SetupState = defaultSetup();
const life: LifeChoice = defaultLife();
/** Les vies jouées sur le village choisi, pour les comparer à la fin (fiche 0034). */
const book = new LifeBook();
/** Les vies gardées dans ce navigateur (fiche 0043). */
const store = LifeStore.browser();
/** Un mot à montrer à l'accueil (une vie reçue par un lien, un code illisible). */
let homeNotice: string | null = null;
let game: Phaser.Game | null = null;
let lifeUi: LifeUI | null = null;
let walk: WalkSession | null = null;
let scene: VillageScene | null = null;
let bridge: VillageBridge | null = null;
let hud: Hud | null = null;

function renderTopbar(): void {
  const lang = el('button', { type: 'button', class: 'link', lang: getLang() === 'fr' ? 'en' : 'fr' }, tr('lang.switch'));
  lang.addEventListener('click', () => setLang(getLang() === 'fr' ? 'en' : 'fr'));
  topbar.replaceChildren(el('h1', {}, tr('title')), el('nav', {}, el('a', { href: '../' }, tr('lab.link')), lang));
  document.documentElement.lang = getLang();
}

function stopGame(): void {
  lifeUi?.persist();
  // L'en-tête ne revient qu'hors d'une vie : pendant une vie, le village prend tout l'écran.
  topbar.hidden = false;
  game?.destroy(true);
  lifeUi?.destroy();
  game = scene = bridge = hud = null;
  lifeUi = null;
  walk = null;
  villageRoot.hidden = true;
  lifeRoot.hidden = true;
  setupRoot.hidden = true;
  homeRoot.hidden = true;
}

function showHome(): void {
  stopGame();
  homeRoot.hidden = false;
  renderHomePage();
}

function renderHomePage(): void {
  renderHome(homeRoot, life, (c) => startLife(c.settings(), { guided: c.guided }), showSetup, {
    list: () => store.list(),
    notice: homeNotice,
    // Une vie finie se revoit sous son nom ; une vie partagée en cours se continue comme une vie à soi, à côté d'elle.
    resume: (l) =>
      startLife(l.trace.settings, {
        from: { trace: l.trace, upTo: l.trace.inputs.length },
        guided: l.guided,
        ...(l.over || !l.shared ? { id: l.id, shared: l.shared } : {}),
      }),
    remove: (l) => {
      store.remove(l.id);
      renderHomePage();
    },
    share: (l) => shareLink(l.trace),
    importCode: async (text) => {
      homeNotice = await importLife(text);
      renderHomePage();
    },
  });
  homeNotice = null;
}

/** Le lien d'une vie : la page du jeu, et le code de la vie après `#vie=`. */
async function shareLink(trace: LifeTrace): Promise<string> {
  const url = new URL(location.href);
  url.hash = `vie=${await lifeCode(trace)}`;
  return url.toString();
}

/**
 * Une vie reçue (un lien ou un code) rejoint les vies gardées, marquée « partagée ». Si elle est de cette version du
 * jeu, on la refait pour en connaître l'âge et les faits. Renvoie le mot à montrer à l'accueil.
 */
async function importLife(text: string): Promise<string> {
  const code = text.includes('#vie=') ? text.slice(text.indexOf('#vie=') + 5) : text.trim();
  try {
    const trace = await readLifeCode(code);
    // La même vie, déjà gardée (reçue deux fois, ou la sienne) : on ne la garde pas deux fois.
    const same = canonicalJson({ key: traceKey(trace), inputs: trace.inputs });
    if (store.list().some((l) => canonicalJson({ key: traceKey(l.trace), inputs: l.trace.inputs }) === same)) return tr('lives.already');
    const entry: SavedLife = { id: newLifeId(), savedAt: Date.now(), trace, guided: false, ageYears: 0, over: false, facts: null, resumedAt: null, shared: true };
    if (playable(entry)) {
      const s = WalkSession.fromTrace(trace);
      Object.assign(entry, { ageYears: s.ageYears, over: s.phase === 'over', facts: s.facts });
    }
    store.save(entry);
    return tr('lives.imported', { seed: trace.settings.seed });
  } catch {
    return tr('lives.unreadable');
  }
}

function showSetup(): void {
  stopGame();
  setupRoot.hidden = false;
  renderSetupPage();
}

/** Le réglage du village regardé, avec un retour à l'accueil. */
function renderSetupPage(): void {
  renderSetup(setupRoot, setup, startVillage);
  const back = el('button', { type: 'button', class: 'link back' }, tr('home.back'));
  back.addEventListener('click', showHome);
  setupRoot.prepend(back);
}

/**
 * Vivre une vie à pied. Avec `from`, la vie refait les gestes d'une vie précédente jusqu'au geste `upTo` exclu, et
 * reprend là (fiche 0034) ; avec `id`, elle continue une vie gardée au lieu d'en commencer une nouvelle (fiche 0043).
 */
function startLife(settings: LifeSettings, opts: { from?: { trace: LifeTrace; upTo: number }; id?: string; shared?: boolean; guided: boolean }): void {
  stopGame();
  lifeRoot.hidden = false;
  topbar.hidden = true;
  const { from, guided } = opts;
  const session = from ? WalkSession.fromTrace(from.trace, from.upTo) : new WalkSession(settings);
  walk = session;
  // La vie est gardée dans le navigateur à chaque saison, et les vies finies de la même graine se comparent (fiche 0043).
  const id = opts.id ?? newLifeId();
  const key = traceKey(session.trace());
  book.seed(
    key,
    store
      .list()
      .filter((l) => l.over && l.facts && l.id !== id && traceKey(l.trace) === key)
      .reverse()
      .map((l) => ({ resumedAt: l.resumedAt, facts: l.facts!, trace: l.trace })),
  );
  const persist = () => {
    // Une vie à peine commencée (la carte de naissance) n'est pas gardée.
    if (walk !== session || session.trace().inputs.length < 2) return;
    store.save({
      id,
      savedAt: Date.now(),
      trace: session.trace(),
      guided,
      ageYears: session.ageYears,
      over: session.phase === 'over',
      facts: session.facts,
      resumedAt: session.resumedAt,
      shared: opts.shared ?? false,
    });
  };
  // En développement seulement : pour inspecter la partie depuis la console.
  if (import.meta.env.DEV) Object.assign(globalThis, { iorusWalk: session });
  let walkScene: WalkScene | null = null;
  // Les pièces où l'on entre (fiche 0044) : elles lisent la session et passent les gestes à l'interface.
  const world: RoomWorld = {
    session,
    hooks: {
      leave: () => ui.leaveRoom(),
      talk: (id) => ui.talkInside(id),
      use: (what) => ui.useInRoom(what),
      locked: () => ui.roomLocked(),
      release: () => ui.releaseRoomForClick(),
    },
  };
  const granaryScene = new GranaryScene(world);
  const houseScene = new HouseScene(world);
  const cabinScene = new CabinScene(world);
  /** Entrer dans une pièce : la scène repart de zéro, pour cette maison-là. */
  const enter = (key: string, data?: object) => {
    if (!game) return;
    if (game.scene.isActive(key)) game.scene.stop(key);
    game.scene.start(key, data);
  };
  const leave = (key: string) => {
    if (game?.scene.isActive(key)) game.scene.stop(key);
  };
  const ui: LifeUI = new LifeUI(lifeUiRoot, session, {
    give: (n) => walkScene?.animateGive(n),
    cast: (fish) => {
      walkScene?.animateCast(fish);
      if (game?.scene.isActive('cabin')) cabinScene.cast(fish ?? 1);
    },
    walkTo: (id) => walkScene?.walkTo(id),
    distanceTo: (id) => walkScene?.distanceTo(id) ?? Infinity,
    replay: () => startLife(settings, { guided }),
    rewind: (index) => startLife(settings, { from: { trace: session.trace(), upTo: index }, guided }),
    newLife: () => {
      life.seed = Math.floor(Math.random() * 1_000_000);
      life.guided = false;
      showHome();
    },
    persist,
    share: () => shareLink(session.trace()),
    home: showHome,
    goToGoal: () => walkScene?.goToGoal(),
    enterGranary: () => enter('granary'),
    leaveGranary: () => leave('granary'),
    enterHouse: (home) => enter('house', { home }),
    leaveHouse: () => leave('house'),
    enterCabin: (home) => enter('cabin', { home }),
    leaveCabin: () => leave('cabin'),
  }, book, { guided });
  lifeUi = ui;
  walkScene = new WalkScene({
    session,
    busy: () => ui.busy(),
    release: () => ui.releaseForClick(),
    frozen: () => ui.frozen(),
    speed: () => ui.speed(),
    onContext: (ctx) => ui.setContext(ctx),
    onInteract: () => ui.interact(),
    onSeason: () => ui.seasonEnded(),
    onPick: (id) => ui.pick(id),
    onFrame: () => ui.tickBar(),
    guide: () => ui.guideInfo(),
    onArrive: () => ui.arrive(),
  });
  if (import.meta.env.DEV) Object.assign(globalThis, { iorusScene: walkScene, iorusUi: ui });
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: lifeCanvas,
    backgroundColor: '#1d2a1a',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: lifeCanvas.clientWidth || 960, height: lifeCanvas.clientHeight || 600 },
    scene: [walkScene, granaryScene, houseScene, cabinScene],
    banner: false,
  });
}

function refreshSheet(): void {
  if (!bridge) return;
  renderSheet(sheetRoot, bridge.session, bridge.selected, () => {
    if (bridge) bridge.selected = null;
    refreshSheet();
  });
}

function mountHud(session: GameSession): void {
  hud = renderHud(hudRoot, session, {
    setSpeed: (speed) => {
      session.speed = speed;
      hud?.refresh();
    },
    skip: () => scene?.skip(SKIP_YEARS),
    newSetup: showHome,
  });
}

function startVillage(s: SetupState): void {
  setupRoot.hidden = true;
  villageRoot.hidden = false;
  const session = new GameSession(toConfig(s), s.duration);
  bridge = {
    session,
    selected: null,
    onSeasons: () => {
      hud?.refresh();
      if (bridge?.selected !== null) refreshSheet();
    },
    onSelect: (id) => {
      if (!bridge) return;
      bridge.selected = id;
      refreshSheet();
    },
  };
  scene = new VillageScene(bridge);
  // En développement seulement : pour inspecter la partie depuis la console.
  if (import.meta.env.DEV) Object.assign(globalThis, { iorusGame: session, iorusVillage: scene });
  mountHud(session);
  refreshSheet();
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: canvasRoot,
    backgroundColor: '#1d2a1a',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: canvasRoot.clientWidth || 960, height: canvasRoot.clientHeight || 600 },
    scene: [scene],
    banner: false,
  });
}

onLangChange(() => {
  renderTopbar();
  if (bridge) {
    // Le village continue : on ne retraduit que l'interface HTML.
    mountHud(bridge.session);
    refreshSheet();
  } else if (walk) {
    lifeUi?.refresh();
  } else if (!setupRoot.hidden) {
    renderSetupPage();
  } else {
    renderHomePage();
  }
});

// En quittant la page, la vie en cours est gardée.
window.addEventListener('pagehide', () => lifeUi?.persist());

renderTopbar();

/** Un lien de vie partagée (`#vie=…`) : la vie rejoint les vies gardées, puis l'accueil s'affiche. */
function openSharedLink(): boolean {
  if (!location.hash.startsWith('#vie=')) return false;
  const text = location.hash;
  history.replaceState(null, '', location.pathname + location.search);
  void importLife(text).then((notice) => {
    homeNotice = notice;
    showHome();
  });
  return true;
}
// Un lien collé dans la barre d'adresse, page déjà ouverte : seul le `#` change.
window.addEventListener('hashchange', () => void openSharedLink());
if (!openSharedLink()) showHome();
