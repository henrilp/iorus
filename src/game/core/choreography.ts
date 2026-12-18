/**
 * Le déroulé d'une saison à l'écran (fiche 0031) : chacun pêche depuis sa cabane, puis va en barque au grenier, sur
 * l'îlot, à son tour dans l'ordre de la rive, et rentre. Le chef passe au grenier au moment des repas ; il ne va pêcher
 * que si le grenier ne le nourrit pas (fiche 0042).
 *
 * La saison est déjà calculée (ou prévue) par le moteur quand on la joue : l'animation ne fait que raconter, dans
 * l'ordre des règles, la pêche, les dépôts, les sanctions, puis les repas et le secours. Rien ici ne dépend d'une durée
 * réelle : la règle reste « on voit ses voisins », pas « on voit ceux qui passent avant soi ».
 */

/** Vitesse du joueur, à pied, en barque ou sur la glace, en pixels du monde par seconde. */
export const PLAYER_SPEED = 120;

/**
 * Vitesse la plus haute d'un villageois à l'écran, pendant une journée vécue (fiche 0039) : un peu moins que le joueur,
 * pour qu'il puisse toujours les rattraper. Un villageois que sa journée presse prend du retard, puis le rattrape.
 */
export const VILLAGER_MAX_SPEED = 0.8 * PLAYER_SPEED;

/** Bornes des étapes, en fraction de la saison. */
export const PHASES = {
  /** On quitte sa porte pour sa cabane. */
  cabinLeave: 0.04,
  /** On pêche, de l'arrivée à la cabane jusqu'au départ en barque. */
  fishStart: 0.12,
  fishEnd: 0.4,
  /** Le premier de la rive part au grenier à `granaryFirst` ; le dernier, `granarySpread` plus tard. */
  granaryFirst: 0.42,
  granarySpread: 0.24,
  /** Durée de la traversée, puis du passage au grenier. */
  crossing: 0.07,
  atGranary: 0.05,
  /** Retour chez soi, au plus tard. */
  homeArrive: 0.95,
  /** Le chef passe au grenier au moment des repas. */
  chiefGranary: 0.8,
  chiefLeave: 0.88,
} as const;

/** Le lac baisse pendant la pêche. */
export const LAKE_WINDOW = [PHASES.fishStart, PHASES.fishEnd] as const;
/** Le grenier se remplit pendant les dépôts, à mesure que chacun passe. */
export const GRANARY_WINDOW = [PHASES.granaryFirst + PHASES.crossing, PHASES.granaryFirst + PHASES.granarySpread + PHASES.crossing + PHASES.atGranary] as const;
/** Les sanctions se montrent une fois tous les dépôts faits. */
export const SANCTION_WINDOW = [GRANARY_WINDOW[1], GRANARY_WINDOW[1] + 0.06] as const;
/** Les repas et le secours : le grenier nourrit le chef, puis ceux à qui il manque de quoi manger. */
export const MEAL_WINDOW = [PHASES.chiefGranary, PHASES.homeArrive] as const;

const smooth = (u: number) => u * u * (3 - 2 * u);

/** Interpolation entre l'ancienne et la nouvelle valeur d'un niveau, pendant sa fenêtre. */
export function levelAt(from: number, to: number, t: number, [start, end]: readonly [number, number]): number {
  if (t <= start) return from;
  if (t >= end) return to;
  return from + (to - from) * smooth((t - start) / (end - start));
}
