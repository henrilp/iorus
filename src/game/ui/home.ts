/**
 * L'accueil du jeu : une première vie guidée (fiche 0041), vivre une vie à pied (fiche 0030), ou régler un village et le
 * regarder (fiche 0019).
 */
import { tr } from '../../i18n';
import { LIFE_PARAMS, LIFE_SIZE, type Composition } from '../../sim';
import type { LifeSettings } from '../core/walk';
import { el } from './dom';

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

export function renderHome(root: HTMLElement, life: LifeChoice, onLife: (c: LifeChoice) => void, onWatch: () => void): void {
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
