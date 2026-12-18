/**
 * Le jeu. Un accueil propose deux façons d'entrer au village de pêcheurs (fiche 0031) :
 * - vivre une vie, à pied (fiche 0030) ;
 * - régler un village et le regarder : réglage en HTML, puis le village dans un canevas Phaser, avec le bandeau
 *   du temps et la fiche d'un villageois en HTML par-dessus (fiche 0019).
 */
import * as Phaser from 'phaser';
import { getLang, onLangChange, setLang, tr } from '../i18n';
import { SKIP_YEARS } from './core/display';
import { LifeBook } from './core/lifeBook';
import { GameSession } from './core/session';
import { WalkSession, type LifeTrace } from './core/walk';
import { VillageScene, type VillageBridge } from './scenes/VillageScene';
import { WalkScene } from './scenes/WalkScene';
import { GranaryScene } from './scenes/GranaryScene';
import { villageNeed } from './core/mapState';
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
  renderHome(homeRoot, life, startLife, showSetup);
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
 * Vivre une vie à pied, dans le village choisi sur l'accueil. Avec `from`, la vie refait les gestes d'une vie
 * précédente jusqu'au geste `upTo` exclu, et reprend là (fiche 0034).
 */
function startLife(choice: LifeChoice, from?: { trace: LifeTrace; upTo: number }): void {
  stopGame();
  lifeRoot.hidden = false;
  const session = from ? WalkSession.fromTrace(from.trace, from.upTo) : new WalkSession(choice.settings());
  walk = session;
  // En développement seulement : pour inspecter la partie depuis la console.
  if (import.meta.env.DEV) Object.assign(globalThis, { iorusWalk: session });
  let walkScene: WalkScene | null = null;
  const granaryScene = new GranaryScene({
    fish: () => session.granaryShown(session.progress),
    villageNeed: () => villageNeed(session.sim),
    playerId: () => session.playerId,
  });
  const ui = new LifeUI(lifeUiRoot, session, {
    give: (n) => walkScene?.animateGive(n),
    cast: (fish) => walkScene?.animateCast(fish),
    walkTo: (id) => walkScene?.walkTo(id),
    distanceTo: (id) => walkScene?.distanceTo(id) ?? Infinity,
    replay: () => startLife(choice),
    rewind: (index) => startLife(choice, { trace: session.trace(), upTo: index }),
    newLife: () => {
      choice.seed = Math.floor(Math.random() * 1_000_000);
      choice.guided = false;
      showHome();
    },
    goToGoal: () => walkScene?.goToGoal(),
    enterGranary: () => {
      if (game && !game.scene.isActive('granary')) game.scene.run('granary');
    },
    leaveGranary: () => {
      if (game?.scene.isActive('granary')) game.scene.stop('granary');
    },
  }, book, { guided: choice.guided });
  lifeUi = ui;
  walkScene = new WalkScene({
    session,
    busy: () => ui.busy(),
    speed: () => ui.speed(),
    onContext: (ctx) => ui.setContext(ctx),
    onInteract: () => ui.interact(),
    onSeason: () => ui.seasonEnded(),
    onPick: (id) => ui.pick(id),
    onFrame: () => ui.tickBar(),
    guide: () => ui.guideInfo(),
  });
  if (import.meta.env.DEV) Object.assign(globalThis, { iorusScene: walkScene, iorusUi: ui });
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: lifeCanvas,
    backgroundColor: '#1d2a1a',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: lifeCanvas.clientWidth || 960, height: lifeCanvas.clientHeight || 600 },
    scene: [walkScene, granaryScene],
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
    renderHome(homeRoot, life, startLife, showSetup);
  }
});

renderTopbar();
showHome();
