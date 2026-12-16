export { Simulation, isAdult, replay } from './engine';
export { DEFAULT_PARAMS, type SimParams } from './params';
export { GAME_PARAMS, GAME_CHECK_PARAMS, LIFE_PARAMS, LIFE_CHECK_PARAMS, LIFE_SIZE } from './gameConfig';
export { PARAM_SPECS, GROUPS, STATUS_LABELS, type ParamSpec, type ParamStatus, type ParamGroup, type Text } from './paramSpec';
export { RULES, PHASES, type Rule, type RulePhase } from './rules';
export { conditionalChoice, fishingTarget, giftCap, reserveGap } from './behavior';
export { gini, mean } from './metrics';
export { ENGINE_VERSION, canonicalJson, hashText, stateFingerprint } from './version';
export type * from './types';
