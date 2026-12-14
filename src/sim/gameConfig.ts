/**
 * La configuration du jeu : les réglages que le jeu applique par-dessus les valeurs par défaut du moteur (fiche 0029).
 *
 * Le moteur garde ses valeurs par défaut, celles des faits stylisés de toujours ; le jeu active en plus les options
 * construites pour une vie jouée. L'outil de robustesse revérifie tous les faits avec cette configuration.
 */
import type { SimParams } from './params';

export const GAME_PARAMS: Partial<SimParams> = {
  /** Chacun observe ses deux voisins (fiche 0023). */
  observedNeighbors: 2,
  /** Environ deux mauvaises années dans une vie de 45 ans (fiches 0024 et 0031). */
  leanYearProbability: 0.04,
  /** Une ou deux arrivées de nouveaux venus dans une vie (fiche 0025). */
  arrivalProbability: 0.03,
  /** Un chef fixe le dû et décide des sanctions (fiches 0026, 0027 et 0031). */
  chiefEnabled: true,
};

/**
 * Ce que les vérifications imposent pour éprouver la configuration du jeu : tout, sauf le chef.
 * Les faits sur les sanctions comparent un village avec et sans sanctions fixées d'avance ; un chef qui les change
 * en cours de partie rendrait la comparaison vide.
 */
export const GAME_CHECK_PARAMS: Partial<SimParams> = { ...GAME_PARAMS, chiefEnabled: false };

/**
 * La vie jouée de la fiche 0032 : le joueur naît enfant du chef, dans un village d'une douzaine d'adultes, avec des
 * enfants au départ et sans nouveaux venus. Le jeu à pied et la vie en texte la prennent ; ils gardent leurs chapitres à
 * 15, 25, 35, 45 et 55 ans, et l'enfance passe d'un trait jusqu'au premier (le temps continu viendra ensuite).
 */
export const LIFE_SIZE = 12;

export const LIFE_PARAMS: Partial<SimParams> = {
  ...GAME_PARAMS,
  /** Le lac ne grandit pas quand des gens arrivent : la vie jouée n'en a pas (fiche 0032). */
  arrivalProbability: 0,
  /** Le joueur naît… */
  playerStartAge: 0,
  /** … d'un parent qui l'a eu avant 25 ans, et qui est le chef du village. */
  playerParentAgeMax: 25,
  hereditaryChief: true,
  /** Des enfants au départ, pour que le joueur ait des gens de son âge. */
  initialChildren: 8,
};

/** Ce que les vérifications imposent pour éprouver la configuration de la vie jouée : tout, sauf le chef. */
export const LIFE_CHECK_PARAMS: Partial<SimParams> = { ...LIFE_PARAMS, chiefEnabled: false };
