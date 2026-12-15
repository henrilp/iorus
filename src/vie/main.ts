/**
 * Page du prototype « une vie », en texte. Toute la logique est dans life.ts ; ici, seulement l'affichage.
 */
import { DEFAULT_PARAMS, LIFE_PARAMS, LIFE_SIZE, PARAM_SPECS, type Composition, type SimParams } from '../sim';
import type { PlayerConduct } from '../sim/types';
import { LifeSession, PACING, RESTRAINT_STANCES, SHARE_STANCES, dueChoices, type LifeRecord, type LifeSettings, type Stance } from './life';

const setupEl = document.querySelector<HTMLElement>('#setup')!;
const lifeEl = document.querySelector<HTMLElement>('#life')!;
const sideEl = document.querySelector<HTMLElement>('#side')!;
const logEl = document.querySelector<HTMLElement>('#log')!;
const momentEl = document.querySelector<HTMLElement>('#moment')!;
const controlsEl = document.querySelector<HTMLElement>('#controls')!;

const num = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

const COMPOSITIONS: Record<string, { label: string; composition: Composition }> = {
  mix: {
    label: 'Village mélangé',
    composition: { mode: 'mix', mean: { disposition: 0.5, influence: 0.7 }, spread: { disposition: 0.2, influence: 0.15 } },
  },
  free: {
    label: 'Avec 15 % de profiteurs',
    composition: {
      mode: 'twoGroups',
      shareA: 0.15,
      groupA: { disposition: 0, influence: 0 },
      groupB: { disposition: 0.6, influence: 0.7 },
    },
  },
};

// --- Réglages ---

let settings: LifeSettings | null = null;
let session: LifeSession | null = null;
/** Les vies déjà jouées sur ces réglages et cette graine, pour comparer leurs faits de fin (fiche 0032). */
let lives: LifeRecord[] = [];
let livesKey = '';

function presetSelect(
  key: 'lakeCapacityPerVillager' | 'observedNeighbors' | 'leanYearProbability' | 'arrivalProbability',
  value: number,
): HTMLSelectElement {
  const select = el('select', { name: key });
  for (const p of PARAM_SPECS[key].presets ?? []) {
    const option = el('option', { value: String(p.value) }, p.label.fr);
    if (p.value === value) option.selected = true;
    select.append(option);
  }
  return select;
}

/** Une case cochée selon la configuration de la vie jouée (fiche 0032). */
function lifeBox(name: 'chiefEnabled' | 'hereditaryChief'): HTMLInputElement {
  const box = el('input', { type: 'checkbox', name });
  box.checked = LIFE_PARAMS[name] ?? false;
  return box;
}

function renderSetup(): void {
  const form = el('form');
  const compo = el('select', { name: 'composition' });
  for (const [k, c] of Object.entries(COMPOSITIONS)) compo.append(el('option', { value: k }, c.label));
  form.append(
    el(
      'fieldset',
      {},
      el('legend', {}, 'Le village'),
      el('label', {}, 'Graine du hasard ', el('input', { type: 'number', name: 'seed', value: String(settings?.seed ?? 42) })),
      el('label', {}, 'Villageois au départ ', el('input', { type: 'number', name: 'size', min: '5', max: '120', value: String(settings?.size ?? LIFE_SIZE) })),
      el('label', {}, 'Population ', compo),
      el('label', {}, `${PARAM_SPECS.lakeCapacityPerVillager.label.fr} `, presetSelect('lakeCapacityPerVillager', DEFAULT_PARAMS.lakeCapacityPerVillager)),
      el('p', { class: 'help' }, PARAM_SPECS.lakeCapacityPerVillager.help.fr),
      el('details', { class: 'help' }, el('summary', {}, 'Ce que change la taille du lac'), el('p', {}, PARAM_SPECS.lakeCapacityPerVillager.note?.fr ?? '')),
      el('label', {}, `${PARAM_SPECS.leanYearProbability.label.fr} `, presetSelect('leanYearProbability', LIFE_PARAMS.leanYearProbability ?? 0)),
      el('p', { class: 'help' }, `${PARAM_SPECS.leanYearProbability.help.fr} Une mauvaise année dure ${DEFAULT_PARAMS.leanYearSeasons} saisons ; on y prend ${Math.round(DEFAULT_PARAMS.leanYearSeverity * 100)} % de poisson en moins. La fréquence proposée est un choix du prototype, pas une fréquence observée.`),
      el('label', {}, `${PARAM_SPECS.arrivalProbability.label.fr} `, presetSelect('arrivalProbability', LIFE_PARAMS.arrivalProbability ?? 0)),
      el('p', { class: 'help' }, `À chaque arrivée, ${DEFAULT_PARAMS.arrivalSize} personnes venues d’ailleurs s’installent. Elles sont tirées comme les villageois de départ : le moteur ne leur prête aucun trait particulier.`),
    ),
    el(
      'fieldset',
      {},
      el('legend', {}, 'Règles du village'),
      el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'sanctionsEnabled' }), ` ${PARAM_SPECS.sanctionsEnabled.label.fr}`),
      el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'lakeSanctionsEnabled' }), ` ${PARAM_SPECS.lakeSanctionsEnabled.label.fr}`),
      el('label', { class: 'check' }, lifeBox('chiefEnabled'), ` ${PARAM_SPECS.chiefEnabled.label.fr}`),
      el('p', { class: 'help' }, `${PARAM_SPECS.chiefEnabled.help.fr} Mandat : ${DEFAULT_PARAMS.chiefTermYears} ans.`),
      el('label', { class: 'check' }, lifeBox('hereditaryChief'), ` ${PARAM_SPECS.hereditaryChief.label.fr}`),
      el('p', { class: 'help' }, `${PARAM_SPECS.hereditaryChief.help.fr} Passation à ${DEFAULT_PARAMS.chiefHandoverAge} ans.`),
      el('p', { class: 'help' }, `${PARAM_SPECS.dueAmount.label.fr} sans chef : ${DEFAULT_PARAMS.dueAmount} poisson(s) par foyer et par saison. ${PARAM_SPECS.dueAmount.help.fr}`),
      el('p', { class: 'help' }, `${PARAM_SPECS.giftShare.label.fr} : au plus ${Math.round(DEFAULT_PARAMS.giftShare * 100)} % de ce qui reste de la pêche une fois le dû payé. ${PARAM_SPECS.giftShare.help.fr}`),
    ),
    el(
      'fieldset',
      {},
      el('legend', {}, 'Ce que chacun voit'),
      el('label', {}, `${PARAM_SPECS.observedNeighbors.label.fr} `, presetSelect('observedNeighbors', LIFE_PARAMS.observedNeighbors ?? 0)),
      el('p', { class: 'help' }, PARAM_SPECS.observedNeighbors.help.fr),
    ),
    el('button', { type: 'submit', class: 'primary' }, 'Commencer une vie'),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    // La vie jouée de la fiche 0032 (le joueur né enfant du chef, des enfants au départ), puis les réglages du formulaire.
    const params: Partial<SimParams> = {
      ...LIFE_PARAMS,
      lakeCapacityPerVillager: Number(f.get('lakeCapacityPerVillager')),
      observedNeighbors: Number(f.get('observedNeighbors')),
      leanYearProbability: Number(f.get('leanYearProbability')),
      arrivalProbability: Number(f.get('arrivalProbability')),
      chiefEnabled: f.get('chiefEnabled') === 'on',
      hereditaryChief: f.get('hereditaryChief') === 'on',
      sanctionsEnabled: f.get('sanctionsEnabled') === 'on',
      lakeSanctionsEnabled: f.get('lakeSanctionsEnabled') === 'on',
    };
    settings = {
      seed: Number(f.get('seed')),
      size: Number(f.get('size')),
      composition: COMPOSITIONS[String(f.get('composition'))]!.composition,
      params,
    };
    start();
  });
  setupEl.replaceChildren(el('h2', {}, 'Le village où tu vas vivre'), form);
}

function start(): void {
  if (!settings) return;
  // D'autres réglages ou une autre graine : les vies précédentes ne se comparent plus.
  const key = JSON.stringify(settings);
  if (key !== livesKey) {
    lives = [];
    livesKey = key;
  }
  session = new LifeSession(settings);
  setupEl.hidden = true;
  lifeEl.hidden = false;
  render();
}

/** Rejouer la chefferie : la même vie jusqu'à la passation, puis le joueur décide de nouveau. */
function resumeChiefdom(): void {
  const checkpoint = session?.checkpoint;
  if (!settings || !checkpoint) return;
  session = new LifeSession(settings, checkpoint);
  render();
}

/** Les faits de fin de chaque vie jouée sur cette graine, côte à côte, dans l'ordre où elles ont été jouées. */
function renderComparison(): HTMLElement {
  const head = el('tr', {}, el('th', {}, ''));
  lives.forEach((life, i) => head.append(el('th', {}, `Vie ${i + 1}`, el('br'), life.start === 'birth' ? 'depuis la naissance' : 'reprise à la passation')));
  const body = el('tbody');
  for (const [row, { label }] of (lives[0]?.facts ?? []).entries()) {
    const tr = el('tr', {}, el('th', { scope: 'row' }, label));
    for (const life of lives) tr.append(el('td', {}, life.facts[row]?.value ?? '—'));
    body.append(tr);
  }
  return el(
    'section',
    { class: 'facts' },
    el('h2', {}, lives.length > 1 ? `Tes ${lives.length} vies sur cette graine` : 'Ta vie sur cette graine'),
    el('table', {}, el('thead', {}, head), body),
    el(
      'p',
      { class: 'help' },
      'Ces faits sont tirés du moteur, sans classement. Ce qu’ils montrent vaut pour ce village et cette graine, pas pour les humains : ils dépendent de valeurs posées comme hypothèses, la natalité d’abord.',
    ),
  );
}

// --- La vie ---

/** Les postures au grenier : la part du dû payée et le don (fiche 0035). */
function granaryRadios(current: PlayerConduct, onPick: (share: number | 'neighbors', gift: number) => void): HTMLElement {
  const box = el('div', { class: 'stances' });
  SHARE_STANCES.forEach((st, i) => {
    const input = el('input', { type: 'radio', name: 'share', value: String(i) });
    input.checked = st.share === current.share && (st.share === 'neighbors' || st.gift === current.gift);
    input.disabled = !session?.player;
    input.addEventListener('change', () => {
      onPick(st.share, st.gift);
      render();
    });
    const value = st.share === 'neighbors' ? 'ce que tu crois qu’ils font' : `${num.format(st.share * 100)} % du dû${st.gift > 0 ? ', don le plus haut' : ''}`;
    box.append(el('label', {}, input, ` ${st.label}`, el('span', { class: 'value' }, value)));
  });
  return box;
}

function stanceRadios(name: string, stances: Stance<number | 'neighbors'>[], current: number | 'neighbors', unit: string, onPick: (v: number | 'neighbors') => void): HTMLElement {
  const box = el('div', { class: 'stances' });
  stances.forEach((st, i) => {
    const input = el('input', { type: 'radio', name, value: String(i) });
    input.checked = st.value === current;
    input.disabled = !session?.player;
    input.addEventListener('change', () => {
      onPick(st.value);
      render();
    });
    const value = st.value === 'neighbors' ? 'ce que tu crois qu’ils font' : `${num.format(st.value * 100)} % ${unit}`;
    box.append(el('label', {}, input, ` ${st.label}`, el('span', { class: 'value' }, value)));
  });
  return box;
}

function modifiedParams(): string {
  if (!settings) return '';
  const keys = Object.keys(settings.params) as (keyof SimParams)[];
  const changed = keys.filter((k) => settings!.params[k] !== DEFAULT_PARAMS[k]);
  if (changed.length === 0) return 'Aucun paramètre modifié par rapport aux valeurs par défaut.';
  const show = (v: unknown) => (typeof v === 'boolean' ? (v ? 'oui' : 'non') : num.format(Number(v)));
  return `Paramètres modifiés : ${changed.map((k) => `${PARAM_SPECS[k].label.fr} ${show(DEFAULT_PARAMS[k])} → ${show(settings!.params[k])}`).join(' ; ')}.`;
}

function renderSide(s: LifeSession): void {
  const v = s.player;
  const conduct = s.conduct;
  const children = s.sim.state.villagers.filter((c) => c.parentId === s.playerId).length;
  const status = el(
    'dl',
    { class: 'status' },
    el('dt', {}, 'Âge'),
    el('dd', {}, v ? `${Math.floor(s.ageYears)} ans` : `mort à ${Math.floor(s.ageYears)} ans`),
    el('dt', {}, 'Réserve'),
    el('dd', {}, v ? num.format(v.wealth) : '—'),
    el('dt', {}, 'Enfants en vie'),
    el('dd', {}, String(children)),
    el('dt', {}, 'Village'),
    el('dd', {}, `${s.sim.state.villagers.length} habitants`),
    el('dt', {}, 'Lac'),
    el('dd', {}, `${Math.round((s.sim.state.lakeStock / s.sim.state.lakeCapacity) * 100)} %`),
    el('dt', {}, 'Grenier'),
    el('dd', {}, `${num.format(Math.round(s.sim.state.granary))} poissons`),
    el('dt', {}, 'Le dû'),
    el('dd', {}, `${s.sim.state.due} poisson(s) par foyer et par saison`),
  );
  const sections: HTMLElement[] = [el('section', {}, el('h2', {}, s.chapter < 0 ? 'Enfance' : `Chapitre ${s.chapter + 1} sur ${PACING.chapterAges.length}`), status)];

  if (conduct) {
    const kids = el('div', { class: 'stances' });
    for (const [label, value] of [['oui', true], ['non', false]] as const) {
      const input = el('input', { type: 'radio', name: 'children', value: label });
      input.checked = conduct.children === value;
      input.disabled = !v;
      input.addEventListener('change', () => {
        s.setConduct({ children: value });
        render();
      });
      kids.append(el('label', {}, input, ` ${label}`, el('span', { class: 'value' }, '')));
    }
    sections.push(
      el(
        'section',
        {},
        el('h2', {}, 'Ta ligne de conduite'),
        el('p', { class: 'help' }, 'Elle s’applique chaque saison, jusqu’à ce que tu la changes. Les valeurs à droite sont ce que reçoit le moteur : un choix du prototype, pas une donnée observée.'),
        ...(s.chief?.isPlayer && v ? [el('p', { class: 'help' }, 'Tu es chef : tu ne pêches pas et tu ne portes rien au grenier. Ta ligne de conduite reprendra quand tu ne seras plus chef.')] : []),
        el('strong', {}, 'Au grenier, porter'),
        el('p', { class: 'help' }, 'Le dû, un nombre de poissons, se paie sur ce qui reste une fois ton foyer nourri, puis sur ta réserve. Le don se prend sur ce qui reste de ta pêche.'),
        granaryRadios(conduct, (share, gift) => s.setConduct({ share, gift })),
        el('strong', {}, 'Au lac, pêcher'),
        el('p', { class: 'help' }, 'Tu pêches toujours d’abord ce que mange ton foyer ; la modération porte sur l’effort au-delà.'),
        stanceRadios('restraint', RESTRAINT_STANCES, conduct.restraint, 'de modération', (value) => s.setConduct({ restraint: value })),
        el('strong', {}, 'Avoir des enfants'),
        kids,
      ),
    );
  }

  sections.push(renderRules(s));

  const c = PACING.cooldown;
  sections.push(
    el(
      'section',
      {},
      el('h2', {}, 'Le rythme'),
      el(
        'p',
        { class: 'help' },
        `Ces réglages du prototype ne touchent pas le moteur, mais ils décident quand on te demande ton avis. Chapitres à ${PACING.chapterAges.join(', ')} ans, d’un an chacun (le premier va jusqu’à la fin de ta première année adulte). Si tu nais enfant, ton enfance passe d’un trait jusqu’au premier chapitre. ` +
          `Un même moment ne revient pas avant : faim et sanction ${c.hunger / 4} ans, enfant ${c.childOffer / 4} ans, voisin qui verse peu ou qui a faim ${c.cheater / 4} an. ` +
          `Un voisin est signalé après ${PACING.cheaterStreak} saisons de suite à porter au grenier nettement moins que le dû, ou à pêcher nettement plus que les autres.`,
      ),
      el('p', { class: 'help' }, `Graine ${settings?.seed}. ${modifiedParams()}`),
    ),
  );
  sideEl.replaceChildren(...sections);
}

/** Les règles du village et le chef ; le joueur chef peut les changer ici. */
function renderRules(s: LifeSession): HTMLElement {
  const p = s.sim.state.params;
  const chief = s.chief;
  const box = el('section', {}, el('h2', {}, 'Les règles du village'));
  if (p.chiefEnabled) {
    const who = !chief ? 'pas encore de chef' : chief.isPlayer ? 'toi' : chief.name;
    const until = chief && chief.untilAge !== null ? ` (mandat jusqu’à tes ${chief.untilAge} ans)` : '';
    box.append(el('p', { class: 'help' }, `Chef : ${who}${until}.`));
  }
  const canChange = !!chief?.isPlayer && !!s.player;
  const due = el('select', { name: 'due' });
  for (const value of dueChoices(p.dueAmountMax)) {
    const option = el('option', { value: String(value) }, value > 0 ? `${value} poisson(s) par foyer` : 'pas de dû');
    if (Math.abs(value - s.sim.state.due) < 1e-9) option.selected = true;
    due.append(option);
  }
  due.disabled = !canChange;
  due.addEventListener('change', () => {
    s.setRules(p.sanctionsEnabled, p.lakeSanctionsEnabled, Number(due.value));
    render();
  });
  box.append(el('label', {}, 'Le dû ', due));
  for (const [key, label] of [
    ['sanctionsEnabled', 'Sanctions au grenier'],
    ['lakeSanctionsEnabled', 'Sanctions contre la surpêche'],
  ] as const) {
    const input = el('input', { type: 'checkbox' });
    input.checked = p[key];
    input.disabled = !canChange;
    input.addEventListener('change', () => {
      const granary = key === 'sanctionsEnabled' ? input.checked : p.sanctionsEnabled;
      const lake = key === 'lakeSanctionsEnabled' ? input.checked : p.lakeSanctionsEnabled;
      s.setRules(granary, lake, s.sim.state.due);
      render();
    });
    box.append(el('label', { class: 'check' }, input, ` ${label}`));
  }
  if (!canChange) box.append(el('p', { class: 'help' }, 'Seul le chef peut les changer.'));
  return box;
}

function renderLog(s: LifeSession): void {
  logEl.replaceChildren(...s.log.map((e) => el('p', { class: e.kind }, e.text)));
  logEl.scrollTop = logEl.scrollHeight;
}

function renderMoment(s: LifeSession): void {
  const m = s.moments[0];
  momentEl.hidden = !m;
  if (!m) return;
  const choices = el('div', { class: 'choices' });
  const options = m.choices.length > 0 ? m.choices : [{ label: 'Continuer', run: () => undefined }];
  options.forEach((choice, i) => {
    const button = el('button', { type: 'button', class: i === 0 && m.choices.length === 0 ? 'primary' : '' }, choice.label);
    button.addEventListener('click', () => {
      s.resolve(m.choices.length > 0 ? choice : undefined);
      render();
    });
    choices.append(button);
  });
  momentEl.replaceChildren(
    el('h2', {}, m.title),
    ...(m.speaker ? [el('p', { class: 'speaker' }, m.speaker)] : []),
    ...m.lines.map((line) => el('p', {}, line)),
    choices,
  );
}

function button(label: string, action: () => void, primary = true): HTMLButtonElement {
  const b = el('button', { type: 'button', class: primary ? 'primary' : '' }, label);
  b.disabled = (session?.moments.length ?? 0) > 0;
  b.addEventListener('click', () => {
    action();
    render();
  });
  return b;
}

function renderControls(s: LifeSession): void {
  const buttons: HTMLButtonElement[] = [];
  if (s.phase === 'chapter') buttons.push(button('Saison suivante', () => s.nextSeason()));
  if (s.phase === 'between') {
    buttons.push(
      s.isLastChapter
        ? button('Laisser passer le temps', () => s.fastForwardToEnd())
        : button(`Passer à tes ${PACING.chapterAges[s.chapter + 1]} ans`, () => s.fastForward()),
    );
  }
  if (s.phase === 'dead') buttons.push(button('Voir ce qui reste', () => s.epilogue()));
  if (s.phase === 'over') {
    if (s.checkpoint) buttons.push(button(`Reprendre à ${s.checkpoint.ageYears} ans, quand la place de chef te revient`, resumeChiefdom));
    buttons.push(button('Revivre depuis la naissance', start, !s.checkpoint));
    buttons.push(
      button(
        'Changer de village',
        () => {
          lifeEl.hidden = true;
          setupEl.hidden = false;
          renderSetup();
        },
        false,
      ),
    );
  }
  if (s.phase === 'over' && s.record && !lives.includes(s.record)) lives.push(s.record);
  controlsEl.replaceChildren(...(s.phase === 'over' && lives.length > 0 ? [renderComparison()] : []), ...buttons);
}

function render(): void {
  const s = session;
  if (!s) return;
  renderSide(s);
  renderLog(s);
  renderMoment(s);
  renderControls(s);
}

renderSetup();
