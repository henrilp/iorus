/**
 * Les villages des vérifications : mêmes compositions pour les faits stylisés, les hypothèses de calibrage,
 * l'outil de robustesse et le prototype du village de pêcheurs (fiche 0031).
 */
import type { Composition } from '../sim/types';

/** Influençabilité par défaut : la majorité des gens observés sont des coopérateurs conditionnels (à sourcer). */
export const INFLUENCE = 0.7;
/** Taille du village de départ des vérifications. */
export const SIZE = 30;

/** 15 % de profiteurs purs (rien pour le groupe, insensibles aux autres) parmi des coopérateurs conditionnels. */
export const FREE_RIDERS = {
  mode: 'twoGroups',
  shareA: 0.15,
  groupA: { disposition: 0, influence: 0 },
  groupB: { disposition: 0.6, influence: INFLUENCE },
} as const;
export const EGOISTS = { mode: 'uniform', disposition: 0.05, influence: INFLUENCE } as const;
export const GENEROUS = { mode: 'uniform', disposition: 0.9, influence: INFLUENCE } as const;
/** Un village mélangé, tiré autour d'une disposition moyenne de 0,5 : celui du calibrage de la fiche 0031. */
export const MIXED: Composition = { mode: 'mix', mean: { disposition: 0.5, influence: INFLUENCE }, spread: { disposition: 0.2, influence: 0.15 } };
