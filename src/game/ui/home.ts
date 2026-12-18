/**
 * L'accueil du jeu : une première vie guidée (fiche 0041), vivre une vie à pied (fiche 0030), ou régler un village et le
 * regarder (fiche 0019).
 */
import { getLang, tr } from '../../i18n';
import { LIFE_PARAMS, LIFE_SIZE, canonicalJson, type Composition } from '../../sim';
import { playable, type SavedLife } from '../core/lifeStore';
import type { LifeSettings } from '../core/walk';
import { el } from './dom';
import { line } from './life';

/** Les vies gardées dans le navigateur, et ce qu'on peut en faire depuis l'accueil (fiche 0043). */
export interface LivesView {
  list(): SavedLife[];
  /** Un mot à montrer en haut de la liste (une vie reçue, un code illisible). */
  notice: string | null;
  /** Reprendre une vie en cours, ou revoir une vie finie (sa frise, les vies de la graine). */
  resume(life: SavedLife): void;
  remove(life: SavedLife): void;
  /** Le lien de la vie. */
  share(life: SavedLife): Promise<string>;
  importCode(text: string): Promise<void>;
}

type Village = 'mix' | 'free';

/** Les deux villages proposés, les mêmes que dans le prototype en texte. */
const VILLAGES: Record<Village, Composition> = {
  mix: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  free: { mode: 'twoGroups', shareA: 0.15, groupA: { disposition: 0, influence: 0 }, groupB: { disposition: 0.6, influence: 0.7 } },
};

/**
 * La graine de la première vie guidée (fiche 0041), dans le village mélangé : avant les 15 ans du joueur, un voisin meurt
 * de vieillesse, puis une enfant de la maison d'à côté meurt de faim, le grenier vide. Un test vérifie qu'elle le reste.
 */
export const GUIDED_SEED = 579;

export interface LifeChoice {
  seed: number;
  village: Village;
  /** Le guide d'une première vie : il n'ajoute ni geste ni saison, la vie se compare aux autres de la graine. */
  guided: boolean;
  settings(): LifeSettings;
}

export function defaultLife(): LifeChoice {
  return {
    seed: Math.floor(Math.random() * 1_000_000),
    village: 'mix',
    guided: false,
    settings() {
      // La vie jouée de la fiche 0032 : un petit village, le joueur né enfant du chef.
      return { seed: this.seed, size: LIFE_SIZE, composition: VILLAGES[this.village], params: { ...LIFE_PARAMS } };
    },
  };
}

/** Le nom du village d'une vie gardée : l'un des deux proposés, ou un autre (une vie reçue d'un autre réglage). */
function villageName(settings: LifeSettings): string {
  const key = canonicalJson(settings.composition);
  for (const [k, c] of Object.entries(VILLAGES)) if (canonicalJson(c) === key) return tr(`home.village.${k as Village}`);
  return tr('lives.village.other');
}

/** Une vie gardée, en une ligne : quand, quelle graine, où elle en est ; et ses gestes. */
function lifeItem(l: SavedLife, view: LivesView): HTMLElement {
  const ok = playable(l);
  const date = new Date(l.savedAt).toLocaleDateString(getLang() === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
  const fact = l.facts?.[0];
  const state = !ok
    ? tr('lives.oldVersion', { engine: l.trace.engine, walk: l.trace.walk })
    : l.over && fact
      ? tr('lives.over', { life: line(fact.value) })
      : tr('lives.alive', { age: l.ageYears });
  const buttons: HTMLElement[] = [];
  if (ok) {
    const go = el('button', { type: 'button', class: 'primary' }, tr(l.over ? 'lives.review' : l.shared ? 'lives.continueShared' : 'lives.resume'));
    go.addEventListener('click', () => view.resume(l));
    buttons.push(go);
  }
  const share = el('button', { type: 'button' }, tr('lives.share'));
  const out = el('div', { class: 'lives-share', hidden: true });
  share.addEventListener('click', async () => {
    const url = await view.share(l);
    const field = el('input', { type: 'text', readonly: true, value: url, 'aria-label': tr('lives.link') });
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // Le presse-papiers est refusé : le lien reste dans le champ.
    }
    out.replaceChildren(el('small', {}, tr(copied ? 'lives.copied' : 'lives.copyThis')), field);
    out.hidden = false;
    field.select();
  });
  buttons.push(share);
  const del = el('button', { type: 'button', class: 'link' }, tr('lives.remove'));
  del.addEventListener('click', () => {
    if (confirm(tr('lives.removeConfirm'))) view.remove(l);
  });
  buttons.push(del);
  return el(
    'li',
    { class: ok ? '' : 'old' },
    el(
      'div',
      { class: 'lives-what' },
      el('strong', {}, tr('lives.seed', { seed: l.trace.settings.seed })),
      ` · ${villageName(l.trace.settings)}${l.guided ? ` · ${tr('lives.guided')}` : ''}${l.shared ? ` · ${tr('lives.shared')}` : ''}`,
      el('br'),
      el('small', {}, `${date} · ${state}`),
    ),
    el('div', { class: 'lives-buttons' }, ...buttons),
    out,
  );
}

/** « Tes vies » : les vies gardées dans ce navigateur, et un champ pour ajouter une vie reçue. */
function livesCard(view: LivesView): HTMLElement {
  const lives = view.list();
  const field = el('input', { type: 'text', name: 'code', placeholder: tr('lives.importPlaceholder'), 'aria-label': tr('lives.importPlaceholder') });
  const add = el('button', { type: 'button' }, tr('lives.import'));
  add.addEventListener('click', () => {
    if (field.value.trim() !== '') void view.importCode(field.value);
  });
  return el(
    'article',
    { class: 'home-card lives' },
    el('h3', {}, tr('lives.title')),
    view.notice ? el('p', { class: 'lives-notice', role: 'status' }, view.notice) : '',
    lives.length > 0 ? el('ul', { class: 'lives-list' }, ...lives.map((l) => lifeItem(l, view))) : el('p', { class: 'help' }, tr('lives.none')),
    el('p', { class: 'help' }, tr('lives.where')),
    el('div', { class: 'lives-import' }, field, add),
  );
}

export function renderHome(root: HTMLElement, life: LifeChoice, onLife: (c: LifeChoice) => void, onWatch: () => void, lives: LivesView): void {
  const village = el(
    'select',
    { name: 'village' },
    el('option', { value: 'mix', selected: life.village === 'mix' }, tr('home.village.mix')),
    el('option', { value: 'free', selected: life.village === 'free' }, tr('home.village.free')),
  );
  village.addEventListener('change', () => (life.village = village.value as Village));
  const seed = el('input', { type: 'number', name: 'seed', min: 0, step: 1, value: life.seed });
  seed.addEventListener('change', () => (life.seed = Math.max(0, Math.floor(Number(seed.value) || 0))));
  const guide = el('input', { type: 'checkbox', name: 'guided', checked: life.guided });
  guide.addEventListener('change', () => (life.guided = guide.checked));
  const start = el('button', { type: 'button' }, tr('home.life.start'));
  start.addEventListener('click', () => onLife(life));
  const first = el('button', { type: 'button', class: 'primary' }, tr('home.first.start'));
  first.addEventListener('click', () => {
    life.seed = GUIDED_SEED;
    life.village = 'mix';
    life.guided = true;
    onLife(life);
  });
  const watch = el('button', { type: 'button' }, tr('home.watch.start'));
  watch.addEventListener('click', onWatch);

  root.replaceChildren(
    el(
      'div',
      { class: 'home' },
      el('h2', {}, tr('home.heading')),
      el('p', { class: 'lead' }, tr('home.lead')),
      el('article', { class: 'home-card main' }, el('h3', {}, tr('home.first.title')), el('p', {}, tr('home.first.text', { seed: GUIDED_SEED })), first),
      // Les vies gardées, avant d'en commencer une autre.
      livesCard(lives),
      el(
        'article',
        { class: 'home-card' },
        el('h3', {}, tr('home.life.title')),
        el('p', {}, tr('home.life.text')),
        el('div', { class: 'field' }, el('label', {}, tr('home.village')), village),
        el('div', { class: 'field' }, el('label', {}, tr('home.seed')), seed),
        el('label', { class: 'field check' }, guide, tr('home.guided')),
        start,
      ),
      el('article', { class: 'home-card' }, el('h3', {}, tr('home.watch.title')), el('p', {}, tr('home.watch.text')), watch),
    ),
  );
}
